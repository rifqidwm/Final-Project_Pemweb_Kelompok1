const TZ = 'Asia/Jakarta';
type Waktu = string | number | Date | null | undefined;

export const angka = (n?: number | null): string => new Intl.NumberFormat('id-ID').format(n || 0);

export const berat = (g = 0): string => (g >= 1000 ? `${(g / 1000).toLocaleString('id-ID', { maximumFractionDigits: 1 })} kg` : `${angka(g)} g`);

export const tanggal = (d: Waktu, opt: Intl.DateTimeFormatOptions = {}): string =>
  d ? new Date(d).toLocaleDateString('id-ID', { day: 'numeric', month: 'short', year: 'numeric', timeZone: TZ, ...opt }) : '-';

export const jam = (d: Waktu): string => (d ? new Date(d).toLocaleTimeString('id-ID', { hour: '2-digit', minute: '2-digit', timeZone: TZ }) : '-');

export const waktu = (d: Waktu): string => (d ? `${tanggal(d, { year: undefined })}, ${jam(d)}` : '-');

export const relatif = (d: Waktu): string => {
  if (!d) return '-';
  const t = new Date(d);
  const fmt = (x: Date) => x.toLocaleDateString('en-CA', { timeZone: TZ });
  const now = new Date();
  if (fmt(t) === fmt(now)) return `Hari ini, ${jam(t)}`;
  if (fmt(t) === fmt(new Date(now.getTime() - 86400000))) return `Kemarin, ${jam(t)}`;
  return waktu(t);
};

export const durasi = (detik: number): string => `${Math.floor(detik / 60)}:${String(detik % 60).padStart(2, '0')}`;

export const isoTanggal = (d: Waktu): string => new Date(d ?? Date.now()).toLocaleDateString('en-CA', { timeZone: TZ });
