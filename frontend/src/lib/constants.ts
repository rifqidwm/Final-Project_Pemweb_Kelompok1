import type { Status } from './types';

export const STATUS_SESI: Record<Status, { label: string; color: string }> = {
  DIBUKA: { label: 'Dibuka', color: 'var(--color-st-dibuka)' },
  DITINJAU: { label: 'Ditinjau', color: 'var(--color-st-ditinjau)' },
  DIVERIFIKASI: { label: 'Diverifikasi', color: 'var(--color-st-diverifikasi)' },
  DITOLAK: { label: 'Ditolak', color: 'var(--color-st-ditolak)' },
  KEDALUWARSA: { label: 'Kedaluwarsa', color: 'var(--color-st-kedaluwarsa)' },
  AKTIF: { label: 'Aktif', color: 'var(--color-st-diverifikasi)' },
  PENUH: { label: 'Penuh', color: 'var(--color-st-ditinjau)' },
  NONAKTIF: { label: 'Nonaktif', color: 'var(--color-st-kedaluwarsa)' },
  DIPAKAI: { label: 'Dipakai', color: 'var(--color-st-dibuka)' },
  DIAJUKAN: { label: 'Diajukan', color: 'var(--color-st-dibuka)' },
  SIAP_DIAMBIL: { label: 'Siap diambil', color: 'var(--color-st-ditinjau)' },
  DIAMBIL: { label: 'Diambil', color: 'var(--color-st-diverifikasi)' },
  MASUK: { label: 'Masuk', color: 'var(--color-st-diverifikasi)' },
  KELUAR: { label: 'Keluar', color: 'var(--color-st-ditolak)' },
};

export const WASTE_IMG: Record<string, string> = {
  BOTOL: '/assets/waste-botol.png',
  PLASTIK: '/assets/waste-plastik.png',
  KARDUS: '/assets/waste-kardus.png',
  KERTAS: '/assets/waste-kertas.png',
  KALENG: '/assets/waste-kaleng.png',
};

export const wasteImg = (kode?: string | null): string => (kode && WASTE_IMG[kode]) || '/assets/deco-recycle.png';

export const lockImg = (gambar = ''): string => gambar.replace('/badge-', '/lock-');

export const MITRA = ['Kantin Pusat ITS', 'Kantin Biologi ITS', 'Kantin Teknik Fisika ITS', 'Kantin Teknik Mesin ITS'];
