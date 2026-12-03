import type { Request } from 'express';

export type Query = Record<string, string | undefined>;
export type Order = 'asc' | 'desc';

export const query = (req: Request): Query => {
  const out: Query = {};
  for (const [k, v] of Object.entries(req.query)) out[k] = Array.isArray(v) ? String(v[0]) : v === undefined ? undefined : String(v);
  return out;
};

type PaginasiOpsi<S extends string> = { sortable?: readonly S[]; defaultSort: S; defaultOrder?: Order; maxLimit?: number };

export const paginasi = <S extends string>(q: Query, { sortable = [], defaultSort, defaultOrder = 'desc', maxLimit = 50 }: PaginasiOpsi<S>) => {
  const page = Math.max(1, parseInt(q.page ?? '', 10) || 1);
  const limit = Math.min(maxLimit, Math.max(1, parseInt(q.limit ?? '', 10) || 10));
  const sort = (sortable as readonly string[]).includes(q.sort ?? '') ? (q.sort as S) : defaultSort;
  const order: Order = q.order === 'asc' || q.order === 'desc' ? q.order : defaultOrder;
  return { page, limit, skip: (page - 1) * limit, sort, order, orderBy: { [sort]: order } as Record<S, Order> };
};

export const meta = (page: number, limit: number, total: number) => ({ page, limit, total, totalPages: Math.max(1, Math.ceil(total / limit)) });

export const tanggal = (value?: string, akhir = false): Date | undefined => {
  if (!value) return undefined;
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return undefined;
  if (akhir && /^\d{4}-\d{2}-\d{2}$/.test(value)) d.setUTCHours(23, 59, 59, 999);
  return d;
};

export const angkaId = (v?: string): number | undefined => {
  const n = Number(v);
  return Number.isInteger(n) && n > 0 ? n : undefined;
};
