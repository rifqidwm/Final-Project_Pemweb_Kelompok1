import type { StatusKlaim, StatusSesi } from '@prisma/client';

export const SESI_TIMEOUT_MS = 2 * 60 * 1000;
export const BATAS_HARIAN_ITEM = 50;
export const BATAS_HARIAN_POIN = 500;
export const MASA_BERLAKU_KODE_HARI = 7;
export const ZONA_OFFSET_MENIT = 7 * 60;

export const TRANSISI_SESI: Record<StatusSesi, StatusSesi[]> = {
  DIBUKA: ['DIVERIFIKASI', 'DITINJAU', 'KEDALUWARSA'],
  DITINJAU: ['DIVERIFIKASI', 'DITOLAK'],
  DIVERIFIKASI: [],
  DITOLAK: [],
  KEDALUWARSA: [],
};

export const TRANSISI_KLAIM: Record<StatusKlaim, StatusKlaim[]> = {
  DIAJUKAN: ['SIAP_DIAMBIL', 'DITOLAK'],
  SIAP_DIAMBIL: ['DIAMBIL'],
  DIAMBIL: [],
  DITOLAK: [],
};
