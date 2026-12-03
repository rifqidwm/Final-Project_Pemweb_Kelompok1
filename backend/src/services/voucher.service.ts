import { prisma } from '../lib/prisma.js';
import { fail } from '../lib/errors.js';
import type { AuthUser } from '../middleware/auth.js';
import { kodeVoucher } from '../lib/kode.js';
import { tambahHari } from '../lib/time.js';
import { catatLog } from './log.service.js';
import { MASA_BERLAKU_KODE_HARI } from '../config/rules.js';

export const tukarVoucher = (userId: number, voucherId: number) => prisma.$transaction(async (tx) => {
  const now = new Date();
  const voucher = await tx.voucher.findUnique({ where: { id: voucherId }, include: { tenant: true } });
  if (!voucher) return fail(404, 'Voucher tidak ditemukan');
  if (!voucher.aktif || !voucher.tenant.aktif) fail(422, 'Voucher sedang tidak aktif');
  if (now < voucher.berlakuMulai || now > voucher.berlakuSampai) fail(422, 'Voucher di luar masa berlaku');
  const punya = await tx.kodeVoucher.findFirst({ where: { userId, voucherId, status: 'AKTIF' } });
  if (punya) fail(409, `Kamu masih punya kode aktif untuk voucher ini (${punya.kode})`);
  const kuota = await tx.voucher.updateMany({ where: { id: voucherId, kuota: { gt: 0 } }, data: { kuota: { decrement: 1 } } });
  if (kuota.count === 0) fail(409, 'Kuota voucher sudah habis');
  const saldo = await tx.user.updateMany({ where: { id: userId, saldoPoin: { gte: voucher.biayaPoin } }, data: { saldoPoin: { decrement: voucher.biayaPoin } } });
  if (saldo.count === 0) fail(422, `Poin tidak cukup, butuh ${voucher.biayaPoin} poin`);
  let kode = kodeVoucher();
  for (let i = 0; i < 5 && (await tx.kodeVoucher.findUnique({ where: { kode } })); i += 1) kode = kodeVoucher();
  const kedaluwarsaPada = new Date(Math.min(tambahHari(now, MASA_BERLAKU_KODE_HARI).getTime(), voucher.berlakuSampai.getTime()));
  const kv = await tx.kodeVoucher.create({ data: { voucherId, userId, kode, kedaluwarsaPada } });
  const user = await tx.user.findUniqueOrThrow({ where: { id: userId } });
  await tx.mutasiPoin.create({
    data: { userId, tipe: 'KELUAR', jumlah: voucher.biayaPoin, saldoSetelah: user.saldoPoin, keterangan: `Tukar ${voucher.nama} · ${voucher.tenant.nama}`, kodeVoucherId: kv.id },
  });
  await catatLog(tx, { entitas: 'KodeVoucher', entitasId: kv.id, ke: 'AKTIF', catatan: `Ditukar ${voucher.biayaPoin} poin`, olehUserId: userId });
  return { kode: { ...kv, voucher }, saldo: user.saldoPoin };
}, { isolationLevel: 'Serializable' });

export const pakaiKode = (tenantUser: AuthUser, kode: string) => prisma.$transaction(async (tx) => {
  const kv = await tx.kodeVoucher.findUnique({ where: { kode }, include: { voucher: { include: { tenant: true } }, user: { select: { id: true, nama: true } } } });
  if (!kv) return fail(404, 'Kode voucher tidak ditemukan');
  if (kv.voucher.tenantId !== tenantUser.tenantId) fail(403, `Kode ini hanya berlaku di ${kv.voucher.tenant.nama}`);
  if (kv.status === 'DIPAKAI') fail(409, `Kode sudah dipakai pada ${kv.dipakaiPada?.toLocaleString('id-ID', { timeZone: 'Asia/Jakarta' })}`);
  if (kv.status === 'KEDALUWARSA' || kv.kedaluwarsaPada < new Date()) fail(409, 'Kode sudah kedaluwarsa');
  const dipakaiPada = new Date();
  const klaim = await tx.kodeVoucher.updateMany({
    where: { id: kv.id, status: 'AKTIF', kedaluwarsaPada: { gte: dipakaiPada } },
    data: { status: 'DIPAKAI', dipakaiPada },
  });
  if (klaim.count === 0) fail(409, 'Kode baru saja dipakai di kasir lain');
  await catatLog(tx, { entitas: 'KodeVoucher', entitasId: kv.id, dari: 'AKTIF', ke: 'DIPAKAI', catatan: `Dipakai di ${kv.voucher.tenant.nama}`, olehUserId: tenantUser.id });
  return { ...kv, status: 'DIPAKAI' as const, dipakaiPada };
});

export const sapuKodeKedaluwarsa = async (): Promise<number> => {
  const lewat = await prisma.kodeVoucher.findMany({ where: { status: 'AKTIF', kedaluwarsaPada: { lt: new Date() } }, select: { id: true, voucherId: true } });
  for (const k of lewat) {
    await prisma.$transaction(async (tx) => {
      const r = await tx.kodeVoucher.updateMany({ where: { id: k.id, status: 'AKTIF' }, data: { status: 'KEDALUWARSA' } });
      if (r.count === 0) return;
      await tx.voucher.update({ where: { id: k.voucherId }, data: { kuota: { increment: 1 } } });
      await catatLog(tx, { entitas: 'KodeVoucher', entitasId: k.id, dari: 'AKTIF', ke: 'KEDALUWARSA', catatan: 'Kuota dikembalikan, poin tidak dikembalikan' });
    });
  }
  return lewat.length;
};
