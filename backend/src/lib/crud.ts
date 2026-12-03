import { Router, type RequestHandler } from 'express';
import type { z } from 'zod';
import { prisma } from './prisma.js';
import { parse } from './validate.js';
import { fail } from './errors.js';
import { paginasi, meta, query, type Query } from './query.js';

export const toId = (v: unknown): number => {
  const id = Number(v);
  if (!Number.isInteger(id) || id < 1) fail(400, 'ID tidak valid');
  return id;
};

type ModelName = 'jenisSampah' | 'tenant' | 'voucher' | 'badge' | 'merchandise';
type Row = { id: number } & Record<string, unknown>;
type Where = Record<string, unknown>;

interface Delegate {
  findMany(args: object): Promise<Row[]>;
  findUnique(args: object): Promise<Row | null>;
  count(args: object): Promise<number>;
  create(args: object): Promise<Row>;
  update(args: object): Promise<Row>;
  delete(args: object): Promise<Row>;
}

type Schema = z.ZodObject<z.ZodRawShape>;
type Guard = RequestHandler | { read: RequestHandler; write: RequestHandler };

export type CrudOptions<S extends Schema> = {
  model: ModelName;
  label: string;
  schema: S;
  guard: Guard;
  searchFields?: string[];
  filters?: Record<string, (value: string) => Where>;
  include?: object;
  sortable?: string[];
  defaultSort?: string;
  beforeDelete?: (id: number) => Promise<void>;
  check?: (data: Partial<z.infer<S>>, lama: Row | null) => Promise<void> | void;
};

export const crudRouter = <S extends Schema>(opsi: CrudOptions<S>): Router => {
  const { model, schema, searchFields = [], filters = {}, include, sortable = ['id'], defaultSort = 'id', guard, label, beforeDelete, check } = opsi;
  const r = Router();
  const db = () => prisma[model] as unknown as Delegate;
  const read = typeof guard === 'function' ? guard : guard.read;
  const write = typeof guard === 'function' ? guard : guard.write;

  r.get('/', read, async (req, res) => {
    const q: Query = query(req);
    const p = paginasi(q, { sortable, defaultSort, defaultOrder: 'asc', maxLimit: 100 });
    const where: Where = {};
    if (q.q && searchFields.length) where.OR = searchFields.map((f) => ({ [f]: { contains: q.q, mode: 'insensitive' } }));
    for (const [key, fn] of Object.entries(filters)) {
      const v = q[key];
      if (v !== undefined && v !== '') Object.assign(where, fn(v));
    }
    const [data, total] = await Promise.all([db().findMany({ where, include, orderBy: p.orderBy, skip: p.skip, take: p.limit }), db().count({ where })]);
    res.json({ data, meta: meta(p.page, p.limit, total) });
  });

  r.get('/:id', read, async (req, res) => {
    const item = await db().findUnique({ where: { id: toId(req.params.id) }, include });
    if (!item) fail(404, `${label} tidak ditemukan`);
    res.json({ data: item });
  });

  r.post('/', write, async (req, res) => {
    const data = parse(schema, req.body);
    if (check) await check(data, null);
    const item = await db().create({ data, include });
    res.status(201).json({ data: item, message: `${label} berhasil ditambahkan` });
  });

  r.put('/:id', write, async (req, res) => {
    const id = toId(req.params.id);
    const data = parse(schema.partial(), req.body) as Partial<z.infer<S>>;
    const lama = await db().findUnique({ where: { id } });
    if (!lama) fail(404, `${label} tidak ditemukan`);
    if (check) await check(data, lama);
    const item = await db().update({ where: { id }, data, include });
    res.json({ data: item, message: `${label} berhasil diperbarui` });
  });

  r.delete('/:id', write, async (req, res) => {
    const id = toId(req.params.id);
    if (beforeDelete) await beforeDelete(id);
    await db().delete({ where: { id } });
    res.json({ message: `${label} berhasil dihapus` });
  });

  return r;
};
