import crypto from 'node:crypto';

const HURUF = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export const acak = (n: number): string => Array.from(crypto.randomBytes(n), (b) => HURUF[b % HURUF.length]).join('');
export const kodeSesi = (id: number): string => `SET-${String(id).padStart(4, '0')}`;
export const kodeVoucher = (): string => `STR-${acak(4)}`;
export const hashApiKey = (key: string): string => crypto.createHash('sha256').update(key).digest('hex');
export const buatApiKey = (kodeMesin: string): string => `sk_${kodeMesin.toLowerCase().replace(/[^a-z0-9]/g, '')}_${acak(8).toLowerCase()}`;
