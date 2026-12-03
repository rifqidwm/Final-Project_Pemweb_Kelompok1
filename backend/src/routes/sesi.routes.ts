import { Router } from 'express';
import { z } from 'zod';
import type { Prisma, StatusSesi } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { parse } from '../lib/validate.js';
import { fail } from '../lib/errors.js';
import { toId } from '../lib/crud.js';
import { paginasi, meta, tanggal, query, angkaId, type Query } from '../lib/query.js';
import { auth, type AuthUser } from '../middleware/auth.js';
import { bukaSesi, tutupSesi, setujuiSesi, tolakSesi, terimaItem } from '../services/sesi.service.js';
import { SESI_TIMEOUT_MS } from '../config/rules.js';

const r = Router();
const STATUS: StatusSesi[] = ['DIBUKA', 'DITINJAU', 'DIVERIFIKASI', 'DITOLAK', 'KEDALUWARSA'];
const SORTABLE = ['dibukaPada', 'totalPoin', 'totalItem', 'totalGram', 'kode'] as const;

export const filterSesi = (q: Query, user?: AuthUser): Prisma.SesiSetorWhereInput => {
  const where: Prisma.SesiSetorWhereInput = {};
  if (user?.role === 'NASABAH') where.userId = user.id;
  if (q.status) {
    const list = q.status.split(',').filter((s): s is StatusSesi => STATUS.includes(s as StatusSesi));
    if (list.length) where.status = { in: list };
  }
  const mesinId = angkaId(q.mesinId);
  if (mesinId) where.mesinId = mesinId;
  const userId = angkaId(q.userId);
  if (userId && user?.role === 'ADMIN') where.userId = userId;
  const jenisId = angkaId(q.jenisId);
  if (jenisId) where.items = { some: { jenisSampahId: jenisId } };
  const dari = tanggal(q.dari);
  const sampai = tanggal(q.sampai, true);
  if (dari || sampai) where.dibukaPada = { ...(dari && { gte: dari }), ...(sampai && { lte: sampai }) };
  if (q.q) {
    const cari = { contains: q.q, mode: 'insensitive' as const };
    where.OR = [
      { kode: cari },
      { user: { nama: cari } },
      { user: { nrpNip: cari } },
      { mesin: { kode: cari } },
      { mesin: { lokasi: cari } },
    ];
  }
  return where;
};

r.get('/', auth('NASABAH', 'ADMIN'), async (req, res) => {
  const q = query(req);
  const p = paginasi(q, { sortable: SORTABLE, defaultSort: 'dibukaPada', maxLimit: 100 });
  const where = filterSesi(q, req.user);
  const [data, total] = await Promise.all([
    prisma.sesiSetor.findMany({
      where,
      orderBy: [p.orderBy, { id: 'desc' }],
      skip: p.skip,
      take: p.limit,
      include: {
        user: { select: { id: true, nama: true, nrpNip: true, departemen: { select: { nama: true } } } },
        mesin: { select: { id: true, kode: true, lokasi: true } },
        items: { select: { jenisSampah: { select: { id: true, nama: true, kode: true } } } },
      },
    }),
    prisma.sesiSetor.count({ where }),
  ]);
  res.json({
    data: data.map(({ items, ...s }) => ({ ...s, jenis: [...new Map(items.map((i) => [i.jenisSampah.id, i.jenisSampah])).values()] })),
    meta: meta(p.page, p.limit, total),
  });
});

r.get('/aktif', auth('NASABAH'), async (req, res) => {
  const sesi = await prisma.sesiSetor.findFirst({ where: { userId: req.user.id, status: 'DIBUKA' }, include: { mesin: true } });
  res.json({ data: sesi });
});

r.post('/', auth('NASABAH'), async (req, res) => {
  const { mesin } = parse(z.object({ mesin: z.string().trim().min(3, 'Kode mesin wajib diisi') }), req.body);
  const sesi = await bukaSesi(req.user.id, mesin.toUpperCase());
  res.status(201).json({ data: sesi, message: 'Sesi setor dibuka, silakan masukkan sampah ke mesin' });
});

type RingkasJenis = { jenis: string; kode: string; jumlah: number; gram: number; poin: number };

r.get('/:id', auth('NASABAH', 'ADMIN'), async (req, res) => {
  const id = toId(req.params.id);
  const sesi = await prisma.sesiSetor.findUnique({
    where: { id },
    include: {
      user: { select: { id: true, nama: true, email: true, nrpNip: true, saldoPoin: true, departemen: true } },
      mesin: { select: { id: true, kode: true, lokasi: true, status: true } },
      items: { include: { jenisSampah: true }, orderBy: { dibuatPada: 'asc' } },
      mutasi: true,
    },
  });
  if (!sesi) return fail(404, 'Sesi tidak ditemukan');
  if (req.user.role === 'NASABAH' && sesi.userId !== req.user.id) fail(403, 'Ini bukan sesi milikmu');
  const log = await prisma.logStatus.findMany({
    where: { entitas: 'SesiSetor', entitasId: id },
    orderBy: { dibuatPada: 'asc' },
    include: { oleh: { select: { nama: true, role: true } } },
  });
  const sisaDetik = sesi.status === 'DIBUKA' ? Math.max(0, Math.round((sesi.itemTerakhir.getTime() + SESI_TIMEOUT_MS - Date.now()) / 1000)) : 0;
  const ringkas = new Map<number, RingkasJenis>();
  for (const i of sesi.items) {
    const acc = ringkas.get(i.jenisSampahId) ?? { jenis: i.jenisSampah.nama, kode: i.jenisSampah.kode, jumlah: 0, gram: 0, poin: 0 };
    acc.jumlah += 1;
    acc.gram += i.beratGram;
    if (i.confidence >= i.jenisSampah.minConfidence) acc.poin += i.poinSaatItu;
    ringkas.set(i.jenisSampahId, acc);
  }
  res.json({ data: { ...sesi, log, sisaDetik, ringkasJenis: [...ringkas.values()] } });
});

const PESAN_TUTUP: Partial<Record<StatusSesi, string>> = {
  DITINJAU: 'Setoran masuk antrean tinjauan admin',
  KEDALUWARSA: 'Sesi ditutup tanpa item',
};

r.post('/:id/tutup', auth('NASABAH', 'ADMIN'), async (req, res) => {
  const id = toId(req.params.id);
  const sesi = await prisma.sesiSetor.findUnique({ where: { id } });
  if (!sesi) return fail(404, 'Sesi tidak ditemukan');
  if (req.user.role === 'NASABAH' && sesi.userId !== req.user.id) fail(403, 'Ini bukan sesi milikmu');
  if (sesi.status !== 'DIBUKA') fail(409, `Sesi sudah berstatus ${sesi.status}`);
  const hasil = await tutupSesi(id, { olehUserId: req.user.id });
  const message = hasil.sesi.status === 'DIVERIFIKASI' ? `Setoran terverifikasi, +${hasil.sesi.totalPoin} poin` : PESAN_TUTUP[hasil.sesi.status];
  res.json({ data: hasil, message });
});

// Simulasi IoT: mesin fisik tidak dibuat, jadi nasabah bisa "memasukkan" item dari web.
// Alurnya sama persis dengan POST /api/mesin/:kode/item (terimaItem), hanya autentikasinya
// memakai JWT pemilik sesi, bukan API key mesin.
r.post('/:id/simulasi-item', auth('NASABAH', 'ADMIN'), async (req, res) => {
  const id = toId(req.params.id);
  const sesi = await prisma.sesiSetor.findUnique({ where: { id }, include: { mesin: true } });
  if (!sesi) return fail(404, 'Sesi tidak ditemukan');
  if (req.user.role === 'NASABAH' && sesi.userId !== req.user.id) fail(403, 'Ini bukan sesi milikmu');
  if (sesi.status !== 'DIBUKA') fail(409, `Sesi sudah berstatus ${sesi.status}`);
  if (sesi.mesin.status === 'NONAKTIF') fail(422, 'Mesin nonaktif');
  const body = parse(z.object({
    jenisKode: z.string({ error: 'Pilih jenis sampah' }).trim().min(1, 'Pilih jenis sampah').transform((s) => s.toUpperCase()),
    beratGram: z.coerce.number().int().min(1, 'beratGram minimal 1').max(5000, 'beratGram maksimal 5000'),
    confidence: z.coerce.number().min(0, 'confidence 0 sampai 1').max(1, 'confidence 0 sampai 1'),
  }), req.body ?? {});
  const hasil = await terimaItem(sesi.mesin, body);
  res.status(201).json({ data: hasil, message: `${hasil.item.jenis} terdeteksi${hasil.item.poin ? `, +${hasil.item.poin} poin` : ', perlu tinjauan'}` });
});

r.post('/:id/setujui', auth('ADMIN'), async (req, res) => {
  const hasil = await setujuiSesi(toId(req.params.id), req.user.id);
  res.json({ data: hasil, message: `Sesi disetujui, ${hasil.sesi.totalPoin} poin dikreditkan` });
});

r.post('/:id/tolak', auth('ADMIN'), async (req, res) => {
  const { alasan } = parse(z.object({
    alasan: z.string({ error: 'Alasan penolakan wajib diisi' }).trim().min(5, 'Alasan penolakan wajib diisi (min. 5 karakter)'),
  }), req.body ?? {});
  const hasil = await tolakSesi(toId(req.params.id), req.user.id, alasan);
  res.json({ data: hasil, message: 'Sesi ditolak' });
});

export default r;
