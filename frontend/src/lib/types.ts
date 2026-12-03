export type FieldErrors = Record<string, string | undefined>;

export type Role = 'NASABAH' | 'TENANT' | 'ADMIN';
export type StatusSesi = 'DIBUKA' | 'DITINJAU' | 'DIVERIFIKASI' | 'DITOLAK' | 'KEDALUWARSA';
export type StatusMesin = 'AKTIF' | 'PENUH' | 'NONAKTIF';
export type StatusKode = 'AKTIF' | 'DIPAKAI' | 'KEDALUWARSA';
export type StatusKlaim = 'DIAJUKAN' | 'SIAP_DIAMBIL' | 'DIAMBIL' | 'DITOLAK';
export type TipeMutasi = 'MASUK' | 'KELUAR';
export type TipeSyarat = 'TOTAL_ITEM_JENIS' | 'TOTAL_GRAM_JENIS' | 'TOTAL_ITEM' | 'MINGGU_AKTIF' | 'HARI_BERTURUT';
export type Status = StatusSesi | StatusMesin | StatusKode | StatusKlaim | TipeMutasi;
export type Tanggal = string;

export type Meta = { page: number; limit: number; total: number; totalPages: number };
export type Daftar<T> = { data: T[]; meta: Meta };
export type Satu<T> = { data: T; message?: string };
export type Opsi = { value: string | number; label: string };

export type Departemen = { id: number; nama: string; fakultas: string };
export type Tenant = { id: number; nama: string; lokasi: string; aktif: boolean };

export type User = {
  id: number;
  nama: string;
  email: string;
  role: Role;
  nrpNip: string | null;
  saldoPoin: number;
  departemenId: number | null;
  tenantId: number | null;
  departemen: Departemen | null;
  tenant: Tenant | null;
};

export type JenisSampah = { id: number; kode: string; nama: string; kategori: string; poinPerItem: number; minConfidence: number; aktif: boolean };

export type Wadah = { id: number; mesinId: number; jenisSampahId: number; terisiGram: number; kapasitasGram: number; persen: number; jenisSampah: JenisSampah };

export type Mesin = { id: number; kode: string; lokasi: string; status: StatusMesin; createdAt: Tanggal; wadah: Wadah[]; _count?: { sesi: number } };
export type MesinPublik = Mesin & { sedangDipakai: boolean; dipakaiOlehSaya: boolean };
export type MesinRingkas = { kode: string; lokasi: string; status: StatusMesin };

export type Item = { id: number; sesiId: number; jenisSampahId: number; beratGram: number; confidence: number; poinSaatItu: number; dibuatPada: Tanggal; jenisSampah: JenisSampah };

export type Log = { id: number; entitas: string; entitasId: number; dari: string | null; ke: string; catatan: string | null; dibuatPada: Tanggal; oleh?: { nama: string; role: Role } | null };

export type Mutasi = { id: number; userId: number; tipe: TipeMutasi; jumlah: number; saldoSetelah: number; keterangan: string; sesiId: number | null; dibuatPada: Tanggal; sesi?: { id: number; kode: string } | null };

export type SesiBase = {
  id: number;
  kode: string;
  userId: number;
  mesinId: number;
  status: StatusSesi;
  totalItem: number;
  totalGram: number;
  totalPoin: number;
  alasanTinjauan: string | null;
  alasanTolak: string | null;
  dibukaPada: Tanggal;
  itemTerakhir: Tanggal;
  ditutupPada: Tanggal | null;
};

export type JenisRingkas = { id: number; nama: string; kode: string };

export type SesiList = SesiBase & {
  user: { id: number; nama: string; nrpNip: string | null; departemen: { nama: string } | null };
  mesin: { id: number; kode: string; lokasi: string };
  jenis: JenisRingkas[];
};

export type SesiRingkas = SesiBase & { mesin: { kode: string; lokasi: string }; jenis?: JenisRingkas[] };

export type SesiDetail = SesiBase & {
  user: { id: number; nama: string; email: string; nrpNip: string | null; saldoPoin: number; departemen: Departemen | null };
  mesin: { id: number; kode: string; lokasi: string; status: StatusMesin };
  items: Item[];
  mutasi: Mutasi[];
  log: Log[];
  sisaDetik: number;
  ringkasJenis: { jenis: string; kode: string; jumlah: number; gram: number; poin: number }[];
};

export type BadgeBaru = { id: number; kode: string; nama: string; gambar: string };
export type HasilTutup = { sesi: SesiBase; saldo: number | null; badgeBaru: BadgeBaru[] };

export type Voucher = {
  id: number;
  tenantId: number;
  nama: string;
  nilaiDiskon: string;
  biayaPoin: number;
  kuota: number;
  berlakuMulai: Tanggal;
  berlakuSampai: Tanggal;
  aktif: boolean;
  tenant: Tenant;
  punyaKodeAktif?: boolean;
  cukupPoin?: boolean;
  _count?: { kode: number };
};

export type KodeVoucher = {
  id: number;
  voucherId: number;
  userId: number;
  kode: string;
  status: StatusKode;
  kedaluwarsaPada: Tanggal;
  dipakaiPada: Tanggal | null;
  dibuatPada: Tanggal;
  voucher: Voucher;
  user?: { nama: string; nrpNip?: string | null };
};

export type Merchandise = { id: number; nama: string; gambar: string; stok: number; badgeId: number; badge?: Badge; _count?: { klaim: number } };

export type Klaim = { id: number; userId: number; merchandiseId: number; status: StatusKlaim; catatan: string | null; dibuatPada: Tanggal };

export type Badge = {
  id: number;
  kode: string;
  nama: string;
  deskripsi: string;
  gambar: string;
  tipeSyarat: TipeSyarat;
  jenisSampahId: number | null;
  nilaiSyarat: number;
  jenisSampah?: JenisSampah | null;
  _count?: { users: number; merchandise: number };
};

export type BadgeProgres = Badge & {
  nilai: number;
  persen: number;
  dimiliki: boolean;
  diraihPada: Tanggal | null;
  merchandise: (Merchandise & { klaim: Klaim | null })[];
};

export type KlaimAdmin = Klaim & { merchandise: Merchandise & { badge: Badge }; user: { id: number; nama: string; nrpNip: string | null; email: string } };

export type TenantAdmin = Tenant & { _count?: { vouchers: number }; user?: { id: number; nama: string; email: string } | null };

export type OpsiResponse = {
  departemen: (Opsi & { fakultas: string })[];
  jenisSampah: (Opsi & { kode: string; aktif: boolean; value: number })[];
  mesin: (Opsi & { kode: string; status: StatusMesin })[];
  tenant: (Opsi & { aktif: boolean })[];
  badge: Opsi[];
  statusSesi: Opsi[];
  statusMesin: Opsi[];
  statusKode: Opsi[];
  statusKlaim: Opsi[];
  tipeSyarat: Opsi[];
  kategoriSampah: Opsi[];
  sortSesi: Opsi[];
};

export type Statistik = {
  data: {
    totalGram: number;
    mesin: MesinRingkas[];
    mesinAktif: number;
    nasabah: number;
    mitra: { nama: string; lokasi: string }[];
    voucher: Voucher[];
  };
};

export type RingkasanNasabah = {
  saldoPoin: number;
  totalSesi: number;
  totalItem: number;
  totalGram: number;
  totalPoin: number;
  co2Kg: number;
  perJenis: { id: number; kode: string; nama: string; item: number; gram: number }[];
  mingguan: { tanggal: Tanggal; poin: number; item: number }[];
  sesiAktif: (SesiBase & { mesin: { kode: string; lokasi: string } }) | null;
  kodeAktif: number;
  jumlahBadge: number;
  terbaru: SesiRingkas[];
};

export type StatusRingkas = { status: StatusSesi; jumlah: number; poin: number; item: number; gram: number };

export type Dashboard = {
  diperbarui: Tanggal;
  kartu: {
    totalSesi: number;
    sesiHariIni: number;
    menungguTinjauan: number;
    poinBeredar: number;
    poinDitukar: number;
    totalGramTerverifikasi: number;
    nasabah: number;
    mesinPenuh: number;
  };
  perStatus: StatusRingkas[];
  perJenis: { id: number; kode: string; nama: string; item: number; gram: number; poin: number }[];
  perMesin: { id: number; kode: string; lokasi: string; status: StatusMesin; sesi: number; gram: number; wadah: { id: number; jenis: string; kode: string; persen: number; terisiGram: number; kapasitasGram: number }[] }[];
  harian: { tanggal: Tanggal; sesi: number; gram: number }[];
  kodeVoucher: Partial<Record<StatusKode, number>>;
  klaimMerch: Partial<Record<StatusKlaim, number>>;
  antreanTinjauan: (SesiBase & { user: { nama: string }; mesin: { kode: string } })[];
  voucherPerTenant: { id: number; nama: string; dipakai: number }[];
  leaderboard: { nama: string; gram: number }[];
};
