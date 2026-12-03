import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { auth } from '../middleware/auth.js';
import type { StatusSesi } from '@prisma/client';
import { filterSesi } from './sesi.routes.js';
import { query } from '../lib/query.js';
import { awalHari, tambahHari } from '../lib/time.js';

const r = Router();

r.get('/ringkasan', auth('ADMIN'), async (req, res) => {
  const where = filterSesi(query(req), req.user);
  const hariIni = awalHari();
  const [perStatus, total, perJenis, perMesin, mesin, kodeStatus, klaimStatus, hari, tinjauan, nasabah] = await Promise.all([
    prisma.sesiSetor.groupBy({ by: ['status'], where, _count: true, _sum: { totalPoin: true, totalItem: true, totalGram: true } }),
    prisma.sesiSetor.aggregate({ where, _count: true }),
    prisma.itemTerdeteksi.groupBy({ by: ['jenisSampahId'], where: { sesi: { ...where, status: 'DIVERIFIKASI' } }, _count: true, _sum: { beratGram: true, poinSaatItu: true } }),
    prisma.sesiSetor.groupBy({ by: ['mesinId'], where, _count: true, _sum: { totalGram: true } }),
    prisma.mesin.findMany({ include: { wadah: { include: { jenisSampah: true } } }, orderBy: { kode: 'asc' } }),
    prisma.kodeVoucher.groupBy({ by: ['status'], _count: true }),
    prisma.klaimMerch.groupBy({ by: ['status'], _count: true }),
    prisma.sesiSetor.findMany({ where: { ...where, dibukaPada: { gte: tambahHari(hariIni, -13) } }, select: { dibukaPada: true, status: true, totalGram: true } }),
    prisma.sesiSetor.findMany({ where: { ...where, status: 'DITINJAU' }, orderBy: { dibukaPada: 'asc' }, take: 5, include: { user: { select: { nama: true } }, mesin: { select: { kode: true } } } }),
    prisma.user.count({ where: { role: 'NASABAH' } }),
  ]);
  const [tenantList, kodeDipakai, perUser, departemen, ditukar] = await Promise.all([
    prisma.tenant.findMany({ orderBy: { nama: 'asc' } }),
    prisma.kodeVoucher.findMany({ where: { status: 'DIPAKAI' }, select: { voucher: { select: { tenantId: true } } } }),
    prisma.sesiSetor.groupBy({ by: ['userId'], where: { ...where, status: 'DIVERIFIKASI' }, _sum: { totalGram: true } }),
    prisma.user.findMany({ where: { role: 'NASABAH' }, select: { id: true, departemen: { select: { nama: true } } } }),
    prisma.mutasiPoin.aggregate({ where: { tipe: 'KELUAR' }, _sum: { jumlah: true } }),
  ]);
  const deptUser = new Map(departemen.map((u) => [u.id, u.departemen?.nama || 'Lainnya']));
  const perDept: Record<string, number> = {};
  for (const g of perUser) {
    const d = deptUser.get(g.userId) || 'Lainnya';
    perDept[d] = (perDept[d] || 0) + (g._sum.totalGram || 0);
  }
  const jenis = await prisma.jenisSampah.findMany({ orderBy: { id: 'asc' } });
  const daftarStatus: StatusSesi[] = ['DIBUKA', 'DITINJAU', 'DIVERIFIKASI', 'DITOLAK', 'KEDALUWARSA'];
  const status = daftarStatus.map((s) => {
    const g = perStatus.find((p) => p.status === s);
    return { status: s, jumlah: g?._count || 0, poin: g?._sum.totalPoin || 0, item: g?._sum.totalItem || 0, gram: g?._sum.totalGram || 0 };
  });
  const ambil = (s: StatusSesi) => status.find((x) => x.status === s) ?? { status: s, jumlah: 0, poin: 0, item: 0, gram: 0 };
  const verif = ambil('DIVERIFIKASI');
  res.json({
    data: {
      diperbarui: new Date(),
      kartu: {
        totalSesi: total._count,
        sesiHariIni: hari.filter((h) => h.dibukaPada >= hariIni).length,
        menungguTinjauan: ambil('DITINJAU').jumlah,
        poinBeredar: verif.poin,
        poinDitukar: ditukar._sum.jumlah || 0,
        totalGramTerverifikasi: verif.gram,
        nasabah,
        mesinPenuh: mesin.filter((m) => m.status === 'PENUH' || m.wadah.some((w) => w.terisiGram / w.kapasitasGram >= 0.9)).length,
      },
      perStatus: status,
      perJenis: jenis.map((j) => {
        const g = perJenis.find((p) => p.jenisSampahId === j.id);
        return { id: j.id, kode: j.kode, nama: j.nama, item: g?._count || 0, gram: g?._sum.beratGram || 0, poin: g?._sum.poinSaatItu || 0 };
      }),
      perMesin: mesin.map((m) => {
        const g = perMesin.find((p) => p.mesinId === m.id);
        return {
          id: m.id, kode: m.kode, lokasi: m.lokasi, status: m.status, sesi: g?._count || 0, gram: g?._sum.totalGram || 0,
          wadah: m.wadah.map((w) => ({ id: w.id, jenis: w.jenisSampah.nama, kode: w.jenisSampah.kode, persen: Math.round((w.terisiGram / w.kapasitasGram) * 100), terisiGram: w.terisiGram, kapasitasGram: w.kapasitasGram })),
        };
      }),
      harian: Array.from({ length: 14 }, (_, i) => {
        const mulai = tambahHari(hariIni, i - 13);
        const akhir = tambahHari(mulai, 1);
        const isi = hari.filter((h) => h.dibukaPada >= mulai && h.dibukaPada < akhir);
        return { tanggal: mulai, sesi: isi.length, gram: isi.filter((h) => h.status === 'DIVERIFIKASI').reduce((a, h) => a + h.totalGram, 0) };
      }),
      kodeVoucher: Object.fromEntries(kodeStatus.map((k) => [k.status, k._count])),
      klaimMerch: Object.fromEntries(klaimStatus.map((k) => [k.status, k._count])),
      antreanTinjauan: tinjauan,
      voucherPerTenant: tenantList.map((t) => ({ id: t.id, nama: t.nama, dipakai: kodeDipakai.filter((k) => k.voucher.tenantId === t.id).length })).sort((a, b) => b.dipakai - a.dipakai),
      leaderboard: Object.entries(perDept).map(([nama, gram]) => ({ nama, gram })).sort((a, b) => b.gram - a.gram).slice(0, 5),
    },
  });
});

export default r;
