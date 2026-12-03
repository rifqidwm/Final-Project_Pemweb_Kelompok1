import express, { type ErrorRequestHandler } from 'express';
import cors from 'cors';
import { Prisma } from '@prisma/client';
import { AppError } from './lib/errors.js';
import authRoutes from './routes/auth.routes.js';
import opsiRoutes from './routes/opsi.routes.js';
import sesiRoutes from './routes/sesi.routes.js';
import mesinRoutes from './routes/mesin.routes.js';
import nasabahRoutes from './routes/nasabah.routes.js';
import dashboardRoutes from './routes/dashboard.routes.js';
import { jenisRouter, tenantRouter, voucherAdminRouter, badgeRouter, merchAdminRouter, departemenRouter } from './routes/master.routes.js';

export const app: express.Express = express();

app.use(cors({ origin: (process.env.CORS_ORIGIN || '*').split(','), credentials: true }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (req, res) => res.json({ ok: true, waktu: new Date() }));
app.use('/api/auth', authRoutes);
app.use('/api/opsi', opsiRoutes);
app.use('/api/sesi', sesiRoutes);
app.use('/api/mesin', mesinRoutes);
app.use('/api/dashboard', dashboardRoutes);
app.use('/api', nasabahRoutes);
app.use('/api/jenis-sampah', jenisRouter);
app.use('/api/tenant', tenantRouter);
app.use('/api/admin/voucher', voucherAdminRouter);
app.use('/api/badge', badgeRouter);
app.use('/api/admin/merch', merchAdminRouter);
app.use('/api/departemen', departemenRouter);

app.use((req, res) => res.status(404).json({ message: `Endpoint ${req.method} ${req.path} tidak ditemukan` }));

const NAMA_FIELD: Record<string, string> = { kode: 'Kode', nama: 'Nama', email: 'Email' };

type AdapterMeta = { target?: string | string[]; driverAdapterError?: { cause?: { constraint?: { fields?: string[]; index?: string } } } };

const fieldUnik = (meta: AdapterMeta | undefined): string => {
  const constraint = meta?.driverAdapterError?.cause?.constraint;
  const target = meta?.target ?? constraint?.fields ?? (constraint?.index ? [constraint.index.split('_')[1]] : []);
  const list = ([] as string[]).concat(target).map(String);
  return list.find((f) => NAMA_FIELD[f]) ?? list[0] ?? 'form';
};

const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (err instanceof AppError) return res.status(err.status).json({ message: err.message, errors: err.errors });
  if (err?.type === 'entity.parse.failed') return res.status(400).json({ message: 'Body JSON tidak valid' });
  if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === 'P2002') {
      const field = fieldUnik(err.meta as AdapterMeta | undefined);
      const nama = NAMA_FIELD[field] ?? 'Data';
      return res.status(409).json({ message: `${nama} sudah dipakai`, errors: { [field]: `${nama} sudah dipakai` } });
    }
    if (err.code === 'P2003') return res.status(409).json({ message: 'Data masih dipakai oleh data lain atau referensi tidak ditemukan' });
    if (err.code === 'P2025') return res.status(404).json({ message: 'Data tidak ditemukan' });
    if (err.code === 'P2034') return res.status(409).json({ message: 'Aksi bentrok dengan proses lain, coba lagi' });
  }
  console.error(err);
  return res.status(500).json({ message: 'Terjadi kesalahan di server' });
};

app.use(errorHandler);
