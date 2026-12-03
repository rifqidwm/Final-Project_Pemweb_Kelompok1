import { Router } from 'express';
import { prisma } from '../lib/prisma.js';

const r = Router();

const label = {
  StatusSesi: { DIBUKA: 'Dibuka', DITINJAU: 'Ditinjau', DIVERIFIKASI: 'Diverifikasi', DITOLAK: 'Ditolak', KEDALUWARSA: 'Kedaluwarsa' },
  StatusMesin: { AKTIF: 'Aktif', PENUH: 'Penuh', NONAKTIF: 'Nonaktif' },
  StatusKode: { AKTIF: 'Aktif', DIPAKAI: 'Dipakai', KEDALUWARSA: 'Kedaluwarsa' },
  StatusKlaim: { DIAJUKAN: 'Diajukan', SIAP_DIAMBIL: 'Siap diambil', DIAMBIL: 'Diambil', DITOLAK: 'Ditolak' },
  TipeSyarat: { TOTAL_ITEM_JENIS: 'Jumlah item per jenis', TOTAL_GRAM_JENIS: 'Berat (gram) per jenis', TOTAL_ITEM: 'Jumlah semua item', MINGGU_AKTIF: 'Minggu aktif (4 minggu terakhir)', HARI_BERTURUT: 'Hari berturut-turut' },
  KategoriSampah: { Plastik: 'Plastik', Kertas: 'Kertas', Logam: 'Logam', Kaca: 'Kaca' },
};

const keOpsi = (obj: Record<string, string>) => Object.entries(obj).map(([value, text]) => ({ value, label: text }));

r.get('/', async (req, res) => {
  const [departemen, jenis, mesin, tenant, badge] = await Promise.all([
    prisma.departemen.findMany({ orderBy: { nama: 'asc' } }),
    prisma.jenisSampah.findMany({ orderBy: { id: 'asc' } }),
    prisma.mesin.findMany({ orderBy: { kode: 'asc' }, select: { id: true, kode: true, lokasi: true, status: true } }),
    prisma.tenant.findMany({ orderBy: { nama: 'asc' } }),
    prisma.badge.findMany({ orderBy: { id: 'asc' }, select: { id: true, nama: true, kode: true } }),
  ]);
  res.json({
    departemen: departemen.map((d) => ({ value: d.id, label: d.nama, fakultas: d.fakultas })),
    jenisSampah: jenis.map((j) => ({ value: j.id, label: j.nama, kode: j.kode, aktif: j.aktif })),
    mesin: mesin.map((m) => ({ value: m.id, label: `${m.kode} · ${m.lokasi}`, kode: m.kode, status: m.status })),
    tenant: tenant.map((t) => ({ value: t.id, label: t.nama, aktif: t.aktif })),
    badge: badge.map((b) => ({ value: b.id, label: b.nama })),
    statusSesi: keOpsi(label.StatusSesi),
    statusMesin: keOpsi(label.StatusMesin),
    statusKode: keOpsi(label.StatusKode),
    statusKlaim: keOpsi(label.StatusKlaim),
    tipeSyarat: keOpsi(label.TipeSyarat),
    kategoriSampah: keOpsi(label.KategoriSampah),
    sortSesi: [
      { value: 'dibukaPada', label: 'Waktu dibuka' },
      { value: 'totalPoin', label: 'Total poin' },
      { value: 'totalItem', label: 'Jumlah item' },
      { value: 'totalGram', label: 'Berat' },
    ],
  });
});

r.get('/statistik', async (req, res) => {
  const [gram, mesin, nasabah, mitra, voucher] = await Promise.all([
    prisma.sesiSetor.aggregate({ where: { status: 'DIVERIFIKASI' }, _sum: { totalGram: true } }),
    prisma.mesin.findMany({ orderBy: { kode: 'asc' }, select: { kode: true, lokasi: true, status: true } }),
    prisma.user.count({ where: { role: 'NASABAH' } }),
    prisma.tenant.findMany({ where: { aktif: true }, orderBy: { nama: 'asc' }, select: { nama: true, lokasi: true } }),
    prisma.voucher.findMany({ where: { aktif: true, kuota: { gt: 0 }, berlakuSampai: { gte: new Date() } }, orderBy: { biayaPoin: 'asc' }, take: 3, include: { tenant: { select: { nama: true } } } }),
  ]);
  res.json({ data: { totalGram: gram._sum.totalGram || 0, mesin, mesinAktif: mesin.filter((m) => m.status !== 'NONAKTIF').length, nasabah, mitra, voucher } });
});

export default r;
