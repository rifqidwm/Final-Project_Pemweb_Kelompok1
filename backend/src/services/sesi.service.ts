import type { JenisSampah, ItemTerdeteksi, Mesin, SesiSetor, StatusSesi } from '@prisma/client';
import { prisma, type Tx } from '../lib/prisma.js';
import { fail } from '../lib/errors.js';
import { kodeSesi, hashApiKey } from '../lib/kode.js';
import { awalHari } from '../lib/time.js';
import { catatLog } from './log.service.js';
import { evaluasiBadge, type BadgeBaru } from './badge.service.js';
import { TRANSISI_SESI, BATAS_HARIAN_ITEM, BATAS_HARIAN_POIN, SESI_TIMEOUT_MS } from '../config/rules.js';

type ItemDenganJenis = ItemTerdeteksi & { jenisSampah: JenisSampah };
export type HasilKredit = { saldo: number | null; badgeBaru: BadgeBaru[] };
export type ItemMasuk = { jenisKode: string; beratGram: number; confidence: number };

const pastikanTransisi = (dari: StatusSesi, ke: StatusSesi): void => {
  if (!TRANSISI_SESI[dari].includes(ke)) fail(409, `Sesi berstatus ${dari} tidak bisa diubah menjadi ${ke}`);
};

const lolos = (i: ItemDenganJenis): boolean => i.confidence >= i.jenisSampah.minConfidence;
const poinValid = (items: ItemDenganJenis[]): number => items.filter(lolos).reduce((a, i) => a + i.poinSaatItu, 0);

export const bukaSesi = (userId: number, kodeMesin: string): Promise<SesiSetor> => prisma.$transaction(async (tx) => {
  const mesin = await tx.mesin.findUnique({ where: { kode: kodeMesin } });
  if (!mesin) return fail(404, 'Mesin tidak ditemukan');
  if (mesin.status === 'NONAKTIF') fail(422, 'Mesin sedang nonaktif');
  const milikUser = await tx.sesiSetor.findFirst({ where: { userId, status: 'DIBUKA' } });
  if (milikUser) fail(409, `Kamu masih punya sesi terbuka (${milikUser.kode})`, { sesiId: String(milikUser.id) });
  const dipakai = await tx.sesiSetor.findFirst({ where: { mesinId: mesin.id, status: 'DIBUKA' } });
  if (dipakai) fail(409, 'Mesin sedang dipakai nasabah lain, coba beberapa saat lagi');
  const draft = await tx.sesiSetor.create({ data: { kode: `TMP-${Date.now()}-${userId}`, userId, mesinId: mesin.id } });
  const sesi = await tx.sesiSetor.update({ where: { id: draft.id }, data: { kode: kodeSesi(draft.id) } });
  await catatLog(tx, { entitas: 'SesiSetor', entitasId: sesi.id, ke: 'DIBUKA', catatan: `Dibuka via QR ${mesin.kode}`, olehUserId: userId });
  return sesi;
}, { isolationLevel: 'Serializable' });

export const autentikasiMesin = async (kodeMesin: string, apiKey?: string): Promise<Mesin> => {
  const mesin = await prisma.mesin.findUnique({ where: { kode: kodeMesin } });
  if (!mesin || !apiKey || hashApiKey(apiKey) !== mesin.apiKeyHash) return fail(401, 'API key mesin tidak valid');
  return mesin;
};

export const terimaItem = (mesin: Mesin, { jenisKode, beratGram, confidence }: ItemMasuk) => prisma.$transaction(async (tx) => {
  const sesi = await tx.sesiSetor.findFirst({ where: { mesinId: mesin.id, status: 'DIBUKA' } });
  if (!sesi) return fail(409, 'Tidak ada sesi DIBUKA di mesin ini');
  const jenis = await tx.jenisSampah.findUnique({ where: { kode: jenisKode } });
  if (!jenis || !jenis.aktif) return fail(422, 'Jenis sampah tidak dikenali');
  const wadah = await tx.wadah.findUnique({ where: { mesinId_jenisSampahId: { mesinId: mesin.id, jenisSampahId: jenis.id } } });
  if (!wadah) return fail(422, `Mesin ini tidak punya wadah ${jenis.nama}`);
  const isi = await tx.wadah.updateMany({
    where: { id: wadah.id, terisiGram: { lte: wadah.kapasitasGram - beratGram } },
    data: { terisiGram: { increment: beratGram } },
  });
  if (isi.count === 0) {
    await tx.mesin.update({ where: { id: mesin.id }, data: { status: 'PENUH' } });
    fail(422, `Wadah ${jenis.nama} penuh, item dikembalikan`);
  }
  const item = await tx.itemTerdeteksi.create({
    data: { sesiId: sesi.id, jenisSampahId: jenis.id, beratGram, confidence, poinSaatItu: jenis.poinPerItem },
  });
  const items = await tx.itemTerdeteksi.findMany({ where: { sesiId: sesi.id }, include: { jenisSampah: true } });
  await tx.sesiSetor.update({
    where: { id: sesi.id },
    data: { totalItem: items.length, totalGram: items.reduce((a, i) => a + i.beratGram, 0), totalPoin: poinValid(items), itemTerakhir: new Date() },
  });
  return {
    diterima: true,
    sesiKode: sesi.kode,
    item: { id: item.id, jenis: jenis.nama, beratGram, confidence, poin: confidence >= jenis.minConfidence ? jenis.poinPerItem : 0 },
  };
});

const kreditPoin = async (tx: Tx, sesi: SesiSetor, jumlah: number, olehUserId: number | null): Promise<HasilKredit> => {
  const user = await tx.user.update({ where: { id: sesi.userId }, data: { saldoPoin: { increment: jumlah } } });
  await tx.mutasiPoin.create({
    data: { userId: sesi.userId, tipe: 'MASUK', jumlah, saldoSetelah: user.saldoPoin, keterangan: `Setoran ${sesi.kode}`, sesiId: sesi.id },
  });
  const badgeBaru = await evaluasiBadge(tx, sesi.userId);
  for (const b of badgeBaru) {
    await catatLog(tx, { entitas: 'UserBadge', entitasId: b.id, ke: 'DIRAIH', catatan: `${b.nama} untuk user ${sesi.userId}`, olehUserId });
  }
  return { saldo: user.saldoPoin, badgeBaru };
};

type OpsiTutup = { olehUserId?: number | null; sistem?: boolean };

export const tutupSesi = (sesiId: number, { olehUserId = null, sistem = false }: OpsiTutup = {}) => prisma.$transaction(async (tx) => {
  const sesi = await tx.sesiSetor.findUnique({ where: { id: sesiId }, include: { items: { include: { jenisSampah: true } } } });
  if (!sesi) return fail(404, 'Sesi tidak ditemukan');
  let target: StatusSesi = 'DIVERIFIKASI';
  const alasan: string[] = [];
  if (sesi.items.length === 0) {
    target = 'KEDALUWARSA';
  } else {
    for (const i of sesi.items.filter((x) => !lolos(x))) {
      alasan.push(`BR-03: ${i.jenisSampah.nama} ${i.beratGram} g terdeteksi dengan keyakinan ${Math.round(i.confidence * 100)}%, di bawah ambang ${Math.round(i.jenisSampah.minConfidence * 100)}%`);
    }
    const hariIni = await tx.sesiSetor.aggregate({
      where: { userId: sesi.userId, status: 'DIVERIFIKASI', dibukaPada: { gte: awalHari() } },
      _sum: { totalItem: true, totalPoin: true },
    });
    const totalItem = (hariIni._sum.totalItem ?? 0) + sesi.items.length;
    const totalPoin = (hariIni._sum.totalPoin ?? 0) + poinValid(sesi.items);
    if (totalItem > BATAS_HARIAN_ITEM) alasan.push(`BR-04: total ${totalItem} item hari ini melebihi batas ${BATAS_HARIAN_ITEM} item`);
    else if (totalPoin > BATAS_HARIAN_POIN) alasan.push(`BR-04: total ${totalPoin} poin hari ini melebihi batas ${BATAS_HARIAN_POIN} poin`);
    if (alasan.length) target = 'DITINJAU';
  }
  pastikanTransisi(sesi.status, target);
  const total = poinValid(sesi.items);
  const klaim = await tx.sesiSetor.updateMany({
    where: { id: sesi.id, status: 'DIBUKA' },
    data: { status: target, ditutupPada: new Date(), totalPoin: total, alasanTinjauan: alasan.length ? alasan.join('\n') : null },
  });
  if (klaim.count === 0) fail(409, 'Sesi sudah ditutup oleh proses lain');
  const ringkas = alasan.length ? ` · ${alasan.join(' · ')}` : '';
  await catatLog(tx, {
    entitas: 'SesiSetor', entitasId: sesi.id, dari: 'DIBUKA', ke: target,
    catatan: sistem ? `Ditutup otomatis oleh sistem${ringkas}` : `Ditutup nasabah${ringkas}`,
    olehUserId: sistem ? null : olehUserId,
  });
  const { items, ...dataSesi } = sesi;
  const hasil: HasilKredit = target === 'DIVERIFIKASI' ? await kreditPoin(tx, dataSesi, total, olehUserId) : { saldo: null, badgeBaru: [] };
  const updated = await tx.sesiSetor.findUniqueOrThrow({ where: { id: sesi.id } });
  return { sesi: updated, ...hasil };
});

export const setujuiSesi = (sesiId: number, adminId: number) => prisma.$transaction(async (tx) => {
  const sesi = await tx.sesiSetor.findUnique({ where: { id: sesiId }, include: { items: true } });
  if (!sesi) return fail(404, 'Sesi tidak ditemukan');
  pastikanTransisi(sesi.status, 'DIVERIFIKASI');
  const totalPoin = sesi.items.reduce((a, i) => a + i.poinSaatItu, 0);
  const klaim = await tx.sesiSetor.updateMany({ where: { id: sesi.id, status: 'DITINJAU' }, data: { status: 'DIVERIFIKASI', totalPoin } });
  if (klaim.count === 0) fail(409, 'Sesi sudah diputuskan admin lain');
  await catatLog(tx, { entitas: 'SesiSetor', entitasId: sesi.id, dari: 'DITINJAU', ke: 'DIVERIFIKASI', catatan: `Disetujui admin · ${totalPoin} poin`, olehUserId: adminId });
  const { items, ...data } = sesi;
  const hasil = await kreditPoin(tx, data, totalPoin, adminId);
  return { sesi: { ...data, status: 'DIVERIFIKASI' as const, totalPoin }, ...hasil };
});

export const tolakSesi = (sesiId: number, adminId: number, alasan: string) => prisma.$transaction(async (tx) => {
  const sesi = await tx.sesiSetor.findUnique({ where: { id: sesiId } });
  if (!sesi) return fail(404, 'Sesi tidak ditemukan');
  pastikanTransisi(sesi.status, 'DITOLAK');
  const klaim = await tx.sesiSetor.updateMany({ where: { id: sesi.id, status: 'DITINJAU' }, data: { status: 'DITOLAK', alasanTolak: alasan } });
  if (klaim.count === 0) fail(409, 'Sesi sudah diputuskan admin lain');
  await catatLog(tx, { entitas: 'SesiSetor', entitasId: sesi.id, dari: 'DITINJAU', ke: 'DITOLAK', catatan: alasan, olehUserId: adminId });
  return { sesi: { ...sesi, status: 'DITOLAK' as const, alasanTolak: alasan } };
});

export const sapuSesiKedaluwarsa = async (): Promise<number> => {
  const batas = new Date(Date.now() - SESI_TIMEOUT_MS);
  const lama = await prisma.sesiSetor.findMany({ where: { status: 'DIBUKA', itemTerakhir: { lt: batas } }, select: { id: true } });
  let ditutup = 0;
  for (const s of lama) {
    try {
      await tutupSesi(s.id, { sistem: true });
      ditutup += 1;
    } catch {
      continue;
    }
  }
  return ditutup;
};
