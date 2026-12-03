import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { parse } from '../lib/validate.js';
import { fail } from '../lib/errors.js';
import { toId } from '../lib/crud.js';
import type { Prisma, StatusKlaim, StatusKode, TipeMutasi } from '@prisma/client';
import { paginasi, meta, tanggal, query, angkaId } from '../lib/query.js';
import { auth } from '../middleware/auth.js';
import { tukarVoucher, pakaiKode } from '../services/voucher.service.js';
import { ajukanKlaim, ubahStatusKlaim } from '../services/merch.service.js';
import { progresBadge } from '../services/badge.service.js';
import { awalHari, tambahHari } from '../lib/time.js';

const r = Router();
const nasabah = auth('NASABAH');

r.get('/me/ringkasan', nasabah, async (req, res) => {
  const userId = req.user.id;
  const awalMinggu = tambahHari(awalHari(), -6);
  const [setor, minggu, perJenis, aktif, kodeAktif, badges, terbaru] = await Promise.all([
    prisma.sesiSetor.aggregate({ where: { userId, status: 'DIVERIFIKASI' }, _sum: { totalItem: true, totalGram: true, totalPoin: true }, _count: true }),
    prisma.sesiSetor.findMany({ where: { userId, status: 'DIVERIFIKASI', dibukaPada: { gte: awalMinggu } }, select: { dibukaPada: true, totalPoin: true, totalItem: true } }),
    prisma.itemTerdeteksi.groupBy({ by: ['jenisSampahId'], where: { sesi: { userId, status: 'DIVERIFIKASI' } }, _count: true, _sum: { beratGram: true } }),
    prisma.sesiSetor.findFirst({ where: { userId, status: 'DIBUKA' }, include: { mesin: { select: { kode: true, lokasi: true } } } }),
    prisma.kodeVoucher.count({ where: { userId, status: 'AKTIF' } }),
    prisma.userBadge.count({ where: { userId } }),
    prisma.sesiSetor.findMany({ where: { userId }, orderBy: { dibukaPada: 'desc' }, take: 4, include: { mesin: { select: { kode: true, lokasi: true } } } }),
  ]);
  const jenis = await prisma.jenisSampah.findMany();
  const hari = Array.from({ length: 7 }, (_, i) => {
    const mulai = tambahHari(awalMinggu, i);
    const akhir = tambahHari(mulai, 1);
    const isi = minggu.filter((s) => s.dibukaPada >= mulai && s.dibukaPada < akhir);
    return { tanggal: mulai, poin: isi.reduce((a, s) => a + s.totalPoin, 0), item: isi.reduce((a, s) => a + s.totalItem, 0) };
  });
  res.json({
    data: {
      saldoPoin: req.user.saldoPoin,
      totalSesi: setor._count,
      totalItem: setor._sum.totalItem || 0,
      totalGram: setor._sum.totalGram || 0,
      totalPoin: setor._sum.totalPoin || 0,
      co2Kg: Math.round(((setor._sum.totalGram || 0) / 1000) * 1.5 * 10) / 10,
      perJenis: jenis.map((j) => {
        const g = perJenis.find((p) => p.jenisSampahId === j.id);
        return { id: j.id, kode: j.kode, nama: j.nama, item: g?._count || 0, gram: g?._sum.beratGram || 0 };
      }),
      mingguan: hari,
      sesiAktif: aktif,
      kodeAktif,
      jumlahBadge: badges,
      terbaru,
    },
  });
});

r.get('/poin/mutasi', nasabah, async (req, res) => {
  const q = query(req);
  const p = paginasi(q, { sortable: ['dibuatPada', 'jumlah'] as const, defaultSort: 'dibuatPada' });
  const where: Prisma.MutasiPoinWhereInput = { userId: req.user.id };
  if (q.tipe === 'MASUK' || q.tipe === 'KELUAR') where.tipe = q.tipe as TipeMutasi;
  const [data, total, masuk, keluar] = await Promise.all([
    prisma.mutasiPoin.findMany({ where, orderBy: [p.orderBy, { id: 'desc' }], skip: p.skip, take: p.limit, include: { sesi: { select: { id: true, kode: true } } } }),
    prisma.mutasiPoin.count({ where }),
    prisma.mutasiPoin.aggregate({ where: { userId: req.user.id, tipe: 'MASUK' }, _sum: { jumlah: true } }),
    prisma.mutasiPoin.aggregate({ where: { userId: req.user.id, tipe: 'KELUAR' }, _sum: { jumlah: true } }),
  ]);
  res.json({ data, meta: meta(p.page, p.limit, total), ringkasan: { masuk: masuk._sum.jumlah || 0, keluar: keluar._sum.jumlah || 0, saldo: req.user.saldoPoin } });
});

r.get('/voucher', auth(), async (req, res) => {
  const now = new Date();
  const q = query(req);
  const p = paginasi(q, { sortable: ['biayaPoin', 'berlakuSampai', 'kuota', 'id'] as const, defaultSort: 'biayaPoin', defaultOrder: 'asc', maxLimit: 50 });
  const where: Prisma.VoucherWhereInput = { aktif: true, tenant: { aktif: true }, berlakuMulai: { lte: now }, berlakuSampai: { gte: now } };
  const tenantId = angkaId(q.tenantId);
  if (tenantId) where.tenantId = tenantId;
  if (q.q) where.OR = [{ nama: { contains: q.q, mode: 'insensitive' } }, { tenant: { nama: { contains: q.q, mode: 'insensitive' } } }];
  if (q.terjangkau === 'true' && req.user.role === 'NASABAH') where.biayaPoin = { lte: req.user.saldoPoin };
  const [data, total, punya] = await Promise.all([
    prisma.voucher.findMany({ where, include: { tenant: true }, orderBy: p.orderBy, skip: p.skip, take: p.limit }),
    prisma.voucher.count({ where }),
    prisma.kodeVoucher.findMany({ where: { userId: req.user.id, status: 'AKTIF' }, select: { voucherId: true } }),
  ]);
  const aktif = new Set(punya.map((k) => k.voucherId));
  res.json({ data: data.map((v) => ({ ...v, punyaKodeAktif: aktif.has(v.id), cukupPoin: req.user.saldoPoin >= v.biayaPoin })), meta: meta(p.page, p.limit, total) });
});

r.post('/voucher/:id/tukar', nasabah, async (req, res) => {
  const hasil = await tukarVoucher(req.user.id, toId(req.params.id));
  res.status(201).json({ data: hasil, message: `Berhasil! Kode ${hasil.kode.kode} siap dipakai` });
});

r.get('/kode-voucher/saya', nasabah, async (req, res) => {
  const q = query(req);
  const where: Prisma.KodeVoucherWhereInput = { userId: req.user.id };
  if (['AKTIF', 'DIPAKAI', 'KEDALUWARSA'].includes(q.status ?? '')) where.status = q.status as StatusKode;
  const data = await prisma.kodeVoucher.findMany({ where, orderBy: [{ status: 'asc' }, { dibuatPada: 'desc' }], include: { voucher: { include: { tenant: true } } } });
  res.json({ data });
});

r.post('/kode-voucher/pakai', auth('TENANT'), async (req, res) => {
  const { kode } = parse(z.object({ kode: z.string().trim().min(4, 'Masukkan kode voucher').transform((s) => s.toUpperCase()) }), req.body);
  const hasil = await pakaiKode(req.user, kode);
  res.json({ data: hasil, message: `Kode valid, berikan diskon ${hasil.voucher.nilaiDiskon}` });
});

r.get('/kode-voucher/cek/:kode', auth('TENANT'), async (req, res) => {
  const kv = await prisma.kodeVoucher.findUnique({ where: { kode: String(req.params.kode).toUpperCase() }, include: { voucher: { include: { tenant: true } }, user: { select: { nama: true, nrpNip: true } } } });
  if (!kv) return fail(404, 'Kode voucher tidak ditemukan');
  if (kv.voucher.tenantId !== req.user.tenantId) fail(403, `Kode ini hanya berlaku di ${kv.voucher.tenant.nama}`);
  res.json({ data: kv });
});

r.get('/tenant/riwayat', auth('TENANT'), async (req, res) => {
  const q = query(req);
  const p = paginasi(q, { sortable: ['dipakaiPada'] as const, defaultSort: 'dipakaiPada' });
  const where: Prisma.KodeVoucherWhereInput = { status: 'DIPAKAI', voucher: { tenantId: req.user.tenantId ?? -1 } };
  const dari = tanggal(q.dari);
  if (dari) where.dipakaiPada = { gte: dari };
  const [data, total, hariIni] = await Promise.all([
    prisma.kodeVoucher.findMany({ where, orderBy: p.orderBy, skip: p.skip, take: p.limit, include: { voucher: true, user: { select: { nama: true, nrpNip: true } } } }),
    prisma.kodeVoucher.count({ where }),
    prisma.kodeVoucher.count({ where: { ...where, dipakaiPada: { gte: awalHari() } } }),
  ]);
  res.json({ data, meta: meta(p.page, p.limit, total), ringkasan: { hariIni, total } });
});

r.get('/badge/progres', nasabah, async (req, res) => {
  const [progres, klaim] = await Promise.all([
    progresBadge(prisma, req.user.id),
    prisma.klaimMerch.findMany({ where: { userId: req.user.id } }),
  ]);
  const status = new Map(klaim.map((k) => [k.merchandiseId, k]));
  res.json({ data: progres.map((b) => ({ ...b, merchandise: b.merchandise.map((m) => ({ ...m, klaim: status.get(m.id) || null })) })) });
});

r.get('/merch', auth(), async (req, res) => {
  const data = await prisma.merchandise.findMany({ orderBy: { id: 'asc' }, include: { badge: true } });
  res.json({ data });
});

r.post('/merch/:id/klaim', nasabah, async (req, res) => {
  const klaim = await ajukanKlaim(req.user.id, toId(req.params.id));
  res.status(201).json({ data: klaim, message: 'Klaim diajukan, tunggu konfirmasi admin' });
});

r.get('/klaim-merch', auth('ADMIN'), async (req, res) => {
  const q = query(req);
  const p = paginasi(q, { sortable: ['dibuatPada'] as const, defaultSort: 'dibuatPada' });
  const where: Prisma.KlaimMerchWhereInput = {};
  if (['DIAJUKAN', 'SIAP_DIAMBIL', 'DIAMBIL', 'DITOLAK'].includes(q.status ?? '')) where.status = q.status as StatusKlaim;
  if (q.q) where.OR = [{ user: { nama: { contains: q.q, mode: 'insensitive' } } }, { merchandise: { nama: { contains: q.q, mode: 'insensitive' } } }];
  const [data, total] = await Promise.all([
    prisma.klaimMerch.findMany({ where, orderBy: p.orderBy, skip: p.skip, take: p.limit, include: { merchandise: { include: { badge: true } }, user: { select: { id: true, nama: true, nrpNip: true, email: true } } } }),
    prisma.klaimMerch.count({ where }),
  ]);
  res.json({ data, meta: meta(p.page, p.limit, total) });
});

r.patch('/klaim-merch/:id', auth('ADMIN'), async (req, res) => {
  const { status, catatan } = parse(z.object({
    status: z.enum(['SIAP_DIAMBIL', 'DIAMBIL', 'DITOLAK'], { error: 'Status tidak valid' }),
    catatan: z.string().trim().optional(),
  }), req.body);
  const data = await ubahStatusKlaim(toId(req.params.id), status, catatan, req.user.id);
  res.json({ data, message: 'Status klaim diperbarui' });
});

r.get('/log', auth('ADMIN'), async (req, res) => {
  const q = query(req);
  const p = paginasi(q, { sortable: ['dibuatPada'] as const, defaultSort: 'dibuatPada', maxLimit: 100 });
  const where: Prisma.LogStatusWhereInput = {};
  if (q.entitas) where.entitas = q.entitas;
  const entitasId = angkaId(q.entitasId);
  if (entitasId) where.entitasId = entitasId;
  const [data, total] = await Promise.all([
    prisma.logStatus.findMany({ where, orderBy: p.orderBy, skip: p.skip, take: p.limit, include: { oleh: { select: { nama: true, role: true } } } }),
    prisma.logStatus.count({ where }),
  ]);
  res.json({ data, meta: meta(p.page, p.limit, total) });
});

export default r;
