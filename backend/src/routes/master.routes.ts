import { Router } from 'express';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { fail } from '../lib/errors.js';
import { crudRouter } from '../lib/crud.js';
import { auth } from '../middleware/auth.js';

const admin = auth('ADMIN');
const login = auth();
const bool = z.preprocess((v) => (v === 'true' ? true : v === 'false' ? false : v), z.boolean());
const filterBool = (key: string) => (v: string) => ({ [key]: v === 'true' });

export const jenisRouter = crudRouter({
  model: 'jenisSampah', label: 'Jenis sampah', guard: { read: login, write: admin },
  schema: z.object({
    kode: z.string().trim().regex(/^[A-Z]{3,10}$/, 'Kode 3-10 huruf kapital'),
    nama: z.string().trim().min(3, 'Nama minimal 3 karakter'),
    kategori: z.string().trim().min(3, 'Kategori wajib diisi'),
    poinPerItem: z.coerce.number().int().min(1, 'Poin minimal 1').max(100, 'Poin maksimal 100'),
    minConfidence: z.coerce.number().min(0.3, 'Ambang minimal 0.3').max(0.99, 'Ambang maksimal 0.99'),
    aktif: bool.default(true),
  }),
  searchFields: ['kode', 'nama', 'kategori'], sortable: ['id', 'nama', 'poinPerItem'], defaultSort: 'id',
  filters: { aktif: filterBool('aktif'), kategori: (v: string) => ({ kategori: v }) },
  beforeDelete: async (id) => {
    const n = await prisma.itemTerdeteksi.count({ where: { jenisSampahId: id } });
    if (n) fail(409, `Jenis ini sudah dipakai ${n} item setoran, nonaktifkan saja`);
  },
});

export const tenantRouter = crudRouter({
  model: 'tenant', label: 'Kantin', guard: { read: login, write: admin },
  schema: z.object({
    nama: z.string().trim().min(3, 'Nama minimal 3 karakter'),
    lokasi: z.string().trim().min(3, 'Lokasi minimal 3 karakter'),
    aktif: bool.default(true),
  }),
  include: { _count: { select: { vouchers: true } }, user: { select: { id: true, nama: true, email: true } } },
  searchFields: ['nama', 'lokasi'], sortable: ['id', 'nama'], defaultSort: 'nama',
  filters: { aktif: filterBool('aktif') },
  beforeDelete: async (id) => {
    const n = await prisma.voucher.count({ where: { tenantId: id } });
    if (n) fail(409, `Kantin punya ${n} voucher, nonaktifkan saja`);
  },
});

const voucherSchema = z.object({
  tenantId: z.coerce.number().int().positive('Pilih kantin'),
  nama: z.string().trim().min(3, 'Nama minimal 3 karakter'),
  nilaiDiskon: z.string().trim().min(2, 'Nilai diskon wajib diisi'),
  biayaPoin: z.coerce.number().int().min(10, 'Biaya minimal 10 poin').max(5000, 'Biaya maksimal 5.000 poin'),
  kuota: z.coerce.number().int().min(0, 'Kuota tidak boleh negatif'),
  berlakuMulai: z.coerce.date({ error: 'Tanggal mulai tidak valid' }),
  berlakuSampai: z.coerce.date({ error: 'Tanggal selesai tidak valid' }),
  aktif: bool.default(true),
});

export const voucherAdminRouter = crudRouter({
  model: 'voucher', label: 'Voucher', guard: admin,
  schema: voucherSchema,
  check: async (data, lama) => {
    const mulai = data.berlakuMulai ?? (lama?.berlakuMulai as Date | undefined);
    const sampai = data.berlakuSampai ?? (lama?.berlakuSampai as Date | undefined);
    if (mulai && sampai && sampai <= mulai) fail(400, 'Data yang dikirim belum valid', { berlakuSampai: 'Tanggal selesai harus setelah tanggal mulai' });
  },
  include: { tenant: true, _count: { select: { kode: true } } },
  searchFields: ['nama', 'nilaiDiskon'], sortable: ['id', 'nama', 'biayaPoin', 'kuota', 'berlakuSampai'], defaultSort: 'id',
  filters: { tenantId: (v) => ({ tenantId: Number(v) }), aktif: filterBool('aktif') },
  beforeDelete: async (id) => {
    const n = await prisma.kodeVoucher.count({ where: { voucherId: id } });
    if (n) fail(409, `Voucher sudah ditukar ${n} kali, nonaktifkan saja`);
  },
});
export const badgeRouter = crudRouter({
  model: 'badge', label: 'Badge', guard: { read: login, write: admin },
  schema: z.object({
    kode: z.string().trim().regex(/^[A-Z_]{3,30}$/, 'Kode huruf kapital/underscore'),
    nama: z.string().trim().min(3, 'Nama minimal 3 karakter'),
    deskripsi: z.string().trim().min(5, 'Deskripsi minimal 5 karakter'),
    gambar: z.string().trim().min(1, 'Pilih gambar badge'),
    tipeSyarat: z.enum(['TOTAL_ITEM_JENIS', 'TOTAL_GRAM_JENIS', 'TOTAL_ITEM', 'MINGGU_AKTIF', 'HARI_BERTURUT'], { error: 'Tipe syarat tidak valid' }),
    jenisSampahId: z.preprocess((v) => (v === '' || v === undefined ? null : v), z.coerce.number().int().positive().nullable()),
    nilaiSyarat: z.coerce.number().int().min(1, 'Nilai syarat minimal 1'),
  }),
  include: { jenisSampah: true, _count: { select: { users: true, merchandise: true } } },
  check: async (data, lama) => {
    const tipe = String(data.tipeSyarat ?? lama?.tipeSyarat ?? '');
    const jenis = data.jenisSampahId !== undefined ? data.jenisSampahId : (lama?.jenisSampahId as number | null | undefined);
    if (tipe.endsWith('_JENIS') && !jenis) fail(400, 'Data yang dikirim belum valid', { jenisSampahId: 'Syarat per jenis wajib memilih jenis sampah' });
  },
  searchFields: ['nama', 'kode', 'deskripsi'], sortable: ['id', 'nama'], defaultSort: 'id',
  beforeDelete: async (id) => {
    const [u, m] = await Promise.all([prisma.userBadge.count({ where: { badgeId: id } }), prisma.merchandise.count({ where: { badgeId: id } })]);
    if (u || m) fail(409, `Badge sudah diraih ${u} nasabah dan dipakai ${m} merchandise`);
  },
});

export const merchAdminRouter = crudRouter({
  model: 'merchandise', label: 'Merchandise', guard: admin,
  schema: z.object({
    nama: z.string().trim().min(3, 'Nama minimal 3 karakter'),
    gambar: z.string().trim().min(1, 'Pilih gambar'),
    stok: z.coerce.number().int().min(0, 'Stok tidak boleh negatif'),
    badgeId: z.coerce.number().int().positive('Pilih badge syarat'),
  }),
  include: { badge: true, _count: { select: { klaim: true } } },
  searchFields: ['nama'], sortable: ['id', 'nama', 'stok'], defaultSort: 'id',
  filters: { badgeId: (v) => ({ badgeId: Number(v) }) },
  beforeDelete: async (id) => {
    const n = await prisma.klaimMerch.count({ where: { merchandiseId: id } });
    if (n) fail(409, `Merchandise sudah diklaim ${n} kali`);
  },
});

export const departemenRouter = Router();
departemenRouter.get('/', async (req, res) => res.json({ data: await prisma.departemen.findMany({ orderBy: { nama: 'asc' } }) }));
