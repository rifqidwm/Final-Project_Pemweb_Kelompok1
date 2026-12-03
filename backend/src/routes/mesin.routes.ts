import { Router } from 'express';
import { z } from 'zod';
import type { Mesin, Prisma, StatusMesin, Wadah } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { parse } from '../lib/validate.js';
import { fail } from '../lib/errors.js';
import { toId } from '../lib/crud.js';
import { paginasi, meta, query } from '../lib/query.js';
import { auth } from '../middleware/auth.js';
import { buatApiKey, hashApiKey } from '../lib/kode.js';
import { autentikasiMesin, terimaItem } from '../services/sesi.service.js';
import { catatLog } from '../services/log.service.js';
import { SESI_TIMEOUT_MS } from '../config/rules.js';

const r = Router();

const wadahSchema = z.object({
  jenisSampahId: z.coerce.number().int().positive('Pilih jenis sampah'),
  kapasitasGram: z.coerce.number().int().min(1000, 'Kapasitas minimal 1.000 gram').max(200000, 'Kapasitas maksimal 200.000 gram'),
});

const mesinSchema = z.object({
  kode: z.string().trim().regex(/^MSN-[A-Z]{3}-\d{2}$/, 'Format kode: MSN-XXX-00'),
  lokasi: z.string().trim().min(3, 'Lokasi minimal 3 karakter'),
  status: z.enum(['AKTIF', 'PENUH', 'NONAKTIF'], { error: 'Status tidak valid' }).default('AKTIF'),
  wadah: z.array(wadahSchema).min(1, 'Minimal satu wadah').refine((w) => new Set(w.map((x) => x.jenisSampahId)).size === w.length, 'Jenis sampah wadah tidak boleh dobel'),
});

const sertakan = { wadah: { include: { jenisSampah: true }, orderBy: { jenisSampahId: 'asc' } } } satisfies Prisma.MesinInclude;
const STATUS: StatusMesin[] = ['AKTIF', 'PENUH', 'NONAKTIF'];

const bentuk = <W extends Wadah>(m: Mesin & { wadah: W[] }) => {
  const { apiKeyHash, ...rest } = m;
  return { ...rest, wadah: m.wadah.map((w) => ({ ...w, persen: Math.round((w.terisiGram / w.kapasitasGram) * 100) })) };
};

r.post('/:kode/item', async (req, res) => {
  const mesin = await autentikasiMesin(String(req.params.kode), req.get('X-API-Key'));
  if (mesin.status === 'NONAKTIF') fail(422, 'Mesin nonaktif');
  const body = parse(z.object({
    jenisKode: z.string().trim().min(1, 'jenisKode wajib diisi').transform((s) => s.toUpperCase()),
    beratGram: z.coerce.number().int().min(1, 'beratGram minimal 1').max(5000, 'beratGram maksimal 5000'),
    confidence: z.coerce.number().min(0, 'confidence 0 sampai 1').max(1, 'confidence 0 sampai 1'),
  }), req.body);
  res.status(201).json(await terimaItem(mesin, body));
});

r.get('/:kode/sesi-aktif', async (req, res) => {
  const mesin = await autentikasiMesin(String(req.params.kode), req.get('X-API-Key'));
  const sesi = await prisma.sesiSetor.findFirst({ where: { mesinId: mesin.id, status: 'DIBUKA' }, include: { user: { select: { nama: true } } } });
  res.json({ data: sesi && { kode: sesi.kode, nasabah: sesi.user.nama, totalItem: sesi.totalItem, sisaDetik: Math.max(0, Math.round((sesi.itemTerakhir.getTime() + SESI_TIMEOUT_MS - Date.now()) / 1000)) } });
});

r.get('/publik/:kode', auth(), async (req, res) => {
  const mesin = await prisma.mesin.findUnique({ where: { kode: String(req.params.kode).toUpperCase() }, include: sertakan });
  if (!mesin) return fail(404, 'Mesin tidak ditemukan');
  const dipakai = await prisma.sesiSetor.findFirst({ where: { mesinId: mesin.id, status: 'DIBUKA' }, select: { userId: true } });
  res.json({ data: { ...bentuk(mesin), sedangDipakai: Boolean(dipakai), dipakaiOlehSaya: dipakai?.userId === req.user.id } });
});

r.get('/', auth('ADMIN'), async (req, res) => {
  const q = query(req);
  const p = paginasi(q, { sortable: ['kode', 'lokasi', 'status', 'createdAt'] as const, defaultSort: 'kode', defaultOrder: 'asc', maxLimit: 100 });
  const where: Prisma.MesinWhereInput = {};
  if (q.q) where.OR = [{ kode: { contains: q.q, mode: 'insensitive' } }, { lokasi: { contains: q.q, mode: 'insensitive' } }];
  if (STATUS.includes(q.status as StatusMesin)) where.status = q.status as StatusMesin;
  const [data, total] = await Promise.all([
    prisma.mesin.findMany({ where, include: { ...sertakan, _count: { select: { sesi: true } } }, orderBy: p.orderBy, skip: p.skip, take: p.limit }),
    prisma.mesin.count({ where }),
  ]);
  res.json({ data: data.map(bentuk), meta: meta(p.page, p.limit, total) });
});

r.get('/:id', auth('ADMIN'), async (req, res) => {
  const mesin = await prisma.mesin.findUnique({ where: { id: toId(req.params.id) }, include: sertakan });
  if (!mesin) return fail(404, 'Mesin tidak ditemukan');
  res.json({ data: bentuk(mesin) });
});

r.post('/', auth('ADMIN'), async (req, res) => {
  const data = parse(mesinSchema, req.body);
  const apiKey = buatApiKey(data.kode);
  const mesin = await prisma.$transaction(async (tx) => {
    const m = await tx.mesin.create({
      data: { kode: data.kode, lokasi: data.lokasi, status: data.status, apiKeyHash: hashApiKey(apiKey), wadah: { create: data.wadah } },
      include: sertakan,
    });
    await catatLog(tx, { entitas: 'Mesin', entitasId: m.id, ke: m.status, catatan: 'Mesin didaftarkan', olehUserId: req.user.id });
    return m;
  });
  res.status(201).json({ data: { ...bentuk(mesin), apiKey }, message: 'Mesin berhasil ditambahkan. Simpan API key, hanya tampil sekali.' });
});

r.put('/:id', auth('ADMIN'), async (req, res) => {
  const id = toId(req.params.id);
  const data = parse(mesinSchema, req.body);
  const lama = await prisma.mesin.findUnique({ where: { id }, include: { wadah: true } });
  if (!lama) return fail(404, 'Mesin tidak ditemukan');
  const mesin = await prisma.$transaction(async (tx) => {
    const dipertahankan = data.wadah.map((w) => w.jenisSampahId);
    const dihapus = lama.wadah.filter((w) => !dipertahankan.includes(w.jenisSampahId));
    if (dihapus.some((w) => w.terisiGram > 0)) fail(409, 'Kosongkan wadah dulu sebelum menghapusnya dari mesin');
    await tx.wadah.deleteMany({ where: { id: { in: dihapus.map((w) => w.id) } } });
    for (const w of data.wadah) {
      await tx.wadah.upsert({
        where: { mesinId_jenisSampahId: { mesinId: id, jenisSampahId: w.jenisSampahId } },
        update: { kapasitasGram: w.kapasitasGram },
        create: { mesinId: id, ...w },
      });
    }
    const m = await tx.mesin.update({ where: { id }, data: { kode: data.kode, lokasi: data.lokasi, status: data.status }, include: sertakan });
    if (lama.status !== m.status) await catatLog(tx, { entitas: 'Mesin', entitasId: id, dari: lama.status, ke: m.status, olehUserId: req.user.id });
    return m;
  });
  res.json({ data: bentuk(mesin), message: 'Mesin berhasil diperbarui' });
});

r.post('/:id/kosongkan', auth('ADMIN'), async (req, res) => {
  const id = toId(req.params.id);
  const { wadahId } = parse(z.object({ wadahId: z.coerce.number().int().positive().optional() }), req.body || {});
  const mesin = await prisma.$transaction(async (tx) => {
    const m = await tx.mesin.findUnique({ where: { id } });
    if (!m) return fail(404, 'Mesin tidak ditemukan');
    await tx.wadah.updateMany({ where: { mesinId: id, ...(wadahId && { id: wadahId }) }, data: { terisiGram: 0 } });
    if (m.status === 'PENUH') {
      await tx.mesin.update({ where: { id }, data: { status: 'AKTIF' } });
      await catatLog(tx, { entitas: 'Mesin', entitasId: id, dari: 'PENUH', ke: 'AKTIF', catatan: 'Wadah dikosongkan', olehUserId: req.user.id });
    }
    return tx.mesin.findUniqueOrThrow({ where: { id }, include: sertakan });
  });
  res.json({ data: bentuk(mesin), message: wadahId ? 'Wadah dikosongkan' : 'Semua wadah dikosongkan' });
});

r.post('/:id/api-key', auth('ADMIN'), async (req, res) => {
  const id = toId(req.params.id);
  const m = await prisma.mesin.findUnique({ where: { id } });
  if (!m) return fail(404, 'Mesin tidak ditemukan');
  const apiKey = buatApiKey(m.kode);
  await prisma.mesin.update({ where: { id }, data: { apiKeyHash: hashApiKey(apiKey) } });
  res.json({ data: { apiKey }, message: 'API key baru dibuat, key lama tidak berlaku' });
});

r.delete('/:id', auth('ADMIN'), async (req, res) => {
  const id = toId(req.params.id);
  const n = await prisma.sesiSetor.count({ where: { mesinId: id } });
  if (n > 0) fail(409, `Mesin punya ${n} riwayat sesi, ubah status ke NONAKTIF saja`);
  await prisma.mesin.delete({ where: { id } });
  res.json({ message: 'Mesin berhasil dihapus' });
});

export default r;
