import type { FieldErrors } from './types';

const BASE: string = import.meta.env.VITE_API_URL || '';
const KEY = 'setorin_token';

export const tokenStore = {
  get: (): string | null => localStorage.getItem(KEY),
  set: (t: string | null): void => {
    if (t) localStorage.setItem(KEY, t);
    else localStorage.removeItem(KEY);
  },
};

export class ApiError extends Error {
  status: number;
  errors: FieldErrors;

  constructor(status: number, message: string, errors?: FieldErrors) {
    super(message);
    this.status = status;
    this.errors = errors || {};
  }
}

export const qs = (params: Record<string, string | number | boolean | undefined | null> = {}): string => {
  const p = new URLSearchParams();
  Object.entries(params).forEach(([k, v]) => {
    if (v !== undefined && v !== null && v !== '') p.set(k, String(v));
  });
  const s = p.toString();
  return s ? `?${s}` : '';
};

type Method = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE';
type ApiOptions = { method?: Method; body?: unknown; signal?: AbortSignal };
type ErrorBody = { message?: string; errors?: FieldErrors };

export async function api<T = unknown>(path: string, { method = 'GET', body, signal }: ApiOptions = {}): Promise<T> {
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) headers['Content-Type'] = 'application/json';
  const token = tokenStore.get();
  if (token) headers.Authorization = `Bearer ${token}`;
  let res: Response;
  try {
    res = await fetch(`${BASE}/api${path}`, { method, headers, body: body !== undefined ? JSON.stringify(body) : undefined, signal });
  } catch (e) {
    if (e instanceof DOMException && e.name === 'AbortError') throw e;
    throw new ApiError(0, 'Tidak bisa terhubung ke server. Pastikan backend berjalan.');
  }
  const data: unknown = await res.json().catch(() => ({}));
  if (!res.ok) {
    if (res.status === 401 && token) {
      tokenStore.set(null);
      window.dispatchEvent(new Event('setorin:logout'));
    }
    const err = data as ErrorBody;
    throw new ApiError(res.status, err.message || `Permintaan gagal (${res.status})`, err.errors);
  }
  return data as T;
}

export const pesanError = (e: unknown): string => (e instanceof Error ? e.message : 'Terjadi kesalahan');
export const errorField = (e: unknown): FieldErrors => (e instanceof ApiError ? e.errors : {});
