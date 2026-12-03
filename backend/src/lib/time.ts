import { ZONA_OFFSET_MENIT } from '../config/rules.js';

const OFFSET = ZONA_OFFSET_MENIT * 60 * 1000;

export const awalHari = (date: Date = new Date()): Date => {
  const local = new Date(date.getTime() + OFFSET);
  local.setUTCHours(0, 0, 0, 0);
  return new Date(local.getTime() - OFFSET);
};

export const kunciHari = (date: Date): string => new Date(date.getTime() + OFFSET).toISOString().slice(0, 10);

export const tambahHari = (date: Date, n: number): Date => new Date(date.getTime() + n * 86400000);
