import 'dotenv/config';
import bcrypt from 'bcryptjs';
import type { Badge, JenisSampah, Merchandise, Prisma, SesiSetor, StatusKlaim, StatusKode, StatusMesin, StatusSesi, TipeSyarat, User } from '@prisma/client';
import { prisma } from '../src/lib/prisma.js';
import { hashApiKey } from '../src/lib/kode.js';
import { awalHari, tambahHari } from '../src/lib/time.js';
import { evaluasiBadge } from '../src/services/badge.service.js';

let s = 20261203;
const rnd = () => ((s = (s * 1103515245 + 12345) % 2147483648) / 2147483648);
const antara = (a: number, b: number): number => Math.floor(rnd() * (b - a + 1)) + a;
const pilih = <T>(arr: readonly T[]): T => arr[Math.floor(rnd() * arr.length)] as T;

type KodeJenis = 'BOTOL' | 'PLASTIK' | 'KARDUS' | 'KERTAS' | 'KALENG';
type Pola = 'rajin' | 'sedang' | 'jarang' | 'baru';
type ItemSeed = { jenisSampahId: number; beratGram: number; confidence: number; poinSaatItu: number; dibuatPada: Date; nama: string };
type Event = { tipe: 'MASUK'; waktu: Date; userId: number; jumlah: number; sesi: SesiSetor } | { tipe: 'KELUAR'; waktu: Date; userId: number };

const TABEL = ['LogStatus', 'KlaimMerch', 'Merchandise', 'UserBadge', 'Badge', 'MutasiPoin', 'KodeVoucher', 'Voucher', 'ItemTerdeteksi', 'SesiSetor', 'Wadah', 'Mesin', 'User', 'Tenant', 'JenisSampah', 'Departemen'];

const main = async () => {
  await prisma.$executeRawUnsafe(`TRUNCATE ${TABEL.map((t) => `"${t}"`).join(', ')} RESTART IDENTITY CASCADE`);
  const hash = await bcrypt.hash('setorin123', 10);

  const departemen = await Promise.all(([
    ['Teknologi Informasi', 'FTEIC'], ['Sistem Informasi', 'FTEIC'], ['Teknik Informatika', 'FTEIC'],
    ['Teknik Fisika', 'FTIRS'], ['Teknik Mesin', 'FTIRS'], ['Biologi', 'FSAD'], ['Desain Produk', 'FDKBD'],
  ] as const).map(([nama, fakultas]) => prisma.departemen.create({ data: { nama, fakultas } })));

  const jenisData: [KodeJenis, string, string, number, number][] = [
    ['BOTOL', 'Botol Plastik', 'Plastik', 10, 30],
    ['PLASTIK', 'Plastik Lain', 'Plastik', 5, 15],
    ['KARDUS', 'Kardus', 'Kertas', 15, 120],
    ['KERTAS', 'Kertas', 'Kertas', 8, 40],
    ['KALENG', 'Kaleng', 'Logam', 12, 15],
  ];
  const jenis = {} as Record<KodeJenis, JenisSampah>;
  for (const [kode, nama, kategori, poinPerItem] of jenisData) {
    jenis[kode] = await prisma.jenisSampah.create({ data: { kode, nama, kategori, poinPerItem, minConfidence: 0.7 } });
  }
  const beratRata = Object.fromEntries(jenisData.map((j) => [j[0], j[4]])) as Record<KodeJenis, number>;
  const kodeJenis = jenisData.map((j) => j[0]);

  const mesinData: [string, string, StatusMesin, string, KodeJenis[], Partial<Record<KodeJenis, number>>][] = [
    ['MSN-DTI-01', 'Lobi Gedung DTI', 'AKTIF', 'sk_demo_dti01', ['BOTOL', 'PLASTIK', 'KALENG', 'KERTAS'], { BOTOL: 0.46, PLASTIK: 0.31, KALENG: 0.22, KERTAS: 0.38 }],
    ['MSN-PUS-02', 'Perpustakaan Pusat ITS', 'AKTIF', 'sk_demo_pus02', ['BOTOL', 'KERTAS', 'KARDUS'], { BOTOL: 0.58, KERTAS: 0.71, KARDUS: 0.34 }],
    ['MSN-KNT-03', 'Kantin Pusat ITS', 'AKTIF', 'sk_demo_knt03', ['BOTOL', 'PLASTIK', 'KARDUS', 'KALENG'], { BOTOL: 0.64, PLASTIK: 0.52, KARDUS: 0.92, KALENG: 0.41 }],
    ['MSN-SCC-04', 'Student Center', 'NONAKTIF', 'sk_demo_scc04', ['BOTOL', 'PLASTIK', 'KERTAS'], { BOTOL: 0.08, PLASTIK: 0.05, KERTAS: 0.02 }],
  ];
  const mesin = [];
  for (const [kode, lokasi, status, key, daftar, isi] of mesinData) {
    mesin.push(await prisma.mesin.create({
      data: {
        kode, lokasi, status, apiKeyHash: hashApiKey(key),
        createdAt: tambahHari(new Date(), -60),
        wadah: { create: daftar.map((k) => { const kap = k === 'KARDUS' ? 40000 : 20000; return { jenisSampahId: jenis[k].id, kapasitasGram: kap, terisiGram: Math.round(kap * (isi[k] ?? 0)) }; }) },
      },
      include: { wadah: true },
    }));
  }
  const mesinAktif = mesin.filter((m) => m.status !== 'NONAKTIF');

  const tenantData: [string, string, string, string][] = [
    ['Kantin Pusat ITS', 'Gedung Kantin Pusat, dekat Bundaran ITS', 'kasir.pusat@its.ac.id', 'Bu Siti'],
    ['Kantin Biologi ITS', 'Departemen Biologi, Gedung H', 'kasir.biologi@its.ac.id', 'Pak Darto'],
    ['Kantin Teknik Fisika ITS', 'Departemen Teknik Fisika', 'kasir.tf@its.ac.id', 'Bu Ani'],
    ['Kantin Teknik Mesin ITS', 'Departemen Teknik Mesin', 'kasir.mesin@its.ac.id', 'Pak Joko'],
  ];
  const tenant = [];
  for (const [nama, lokasi, email, kasir] of tenantData) {
    const t = await prisma.tenant.create({ data: { nama, lokasi } });
    await prisma.user.create({ data: { nama: `${kasir} (${nama})`, email, passwordHash: hash, role: 'TENANT', tenantId: t.id } });
    tenant.push(t);
  }

  const admin = await prisma.user.create({ data: { nama: 'Bu Sari', email: 'admin@its.ac.id', passwordHash: hash, role: 'ADMIN', nrpNip: '198801012015041001' } });

  const mulai = tambahHari(awalHari(), -14);
  const sampai = tambahHari(awalHari(), 45);
  const voucherData: [number, string, string, number, number][] = [
    [0, 'Diskon Nasi Campur', 'Potongan Rp5.000', 150, 40],
    [0, 'Es Teh Gratis', 'Gratis 1 es teh', 60, 80],
    [1, 'Diskon Ayam Geprek', 'Potongan Rp4.000', 120, 30],
    [1, 'Jus Buah 50%', 'Diskon 50% jus buah', 100, 25],
    [2, 'Paket Hemat Pagi', 'Potongan Rp3.000', 90, 35],
    [2, 'Kopi Susu Gratis', 'Gratis 1 kopi susu', 140, 2],
    [3, 'Diskon Mie Ayam', 'Potongan Rp5.000', 160, 20],
    [3, 'Gorengan Gratis', 'Gratis 3 gorengan', 50, 0],
  ];
  const voucher = [];
  for (const [ti, nama, nilaiDiskon, biayaPoin, kuota] of voucherData) {
    voucher.push(await prisma.voucher.create({ data: { tenantId: tenant[ti]!.id, nama, nilaiDiskon, biayaPoin, kuota, berlakuMulai: mulai, berlakuSampai: sampai } }));
  }

  const badgeData: [string, string, string, string, TipeSyarat, KodeJenis | null, number][] = [
    ['PEMBURU_BOTOL', 'Pemburu Botol', 'Setor 50 botol plastik', 'pemburu-botol', 'TOTAL_ITEM_JENIS', 'BOTOL', 50],
    ['RAJA_KARDUS', 'Raja Kardus', 'Setor 3 kg kardus', 'raja-kardus', 'TOTAL_GRAM_JENIS', 'KARDUS', 3000],
    ['SETOR_4_MINGGU', 'Setor 4 Minggu', 'Setor tiap minggu selama 4 minggu terakhir', 'setor-4-minggu', 'MINGGU_AKTIF', null, 4],
    ['SAHABAT_KERTAS', 'Sahabat Kertas', 'Setor 30 lembar/bundel kertas', 'sahabat-kertas', 'TOTAL_ITEM_JENIS', 'KERTAS', 30],
    ['PAHLAWAN_HIJAU', 'Pahlawan Hijau', 'Setor total 200 item', 'pahlawan-hijau', 'TOTAL_ITEM', null, 200],
    ['HIJAU_SEMINGGU', 'Hijau Seminggu', 'Setor 7 hari berturut-turut', 'hijau-seminggu', 'HARI_BERTURUT', null, 7],
  ];
  const badge: Record<string, Badge> = {};
  for (const [kode, nama, deskripsi, file, tipeSyarat, jk, nilaiSyarat] of badgeData) {
    badge[kode] = await prisma.badge.create({ data: { kode, nama, deskripsi, gambar: `/assets/badge-${file}.png`, tipeSyarat, jenisSampahId: jk ? jenis[jk].id : null, nilaiSyarat } });
  }

  const merchData: [string, string, number, string][] = [
    ['Tumbler Arizona', 'tumbler-arizona', 18, 'PEMBURU_BOTOL'],
    ['Totebag Kanvas ITS', 'totebag', 25, 'RAJA_KARDUS'],
    ['Topi Corduroy ITS', 'topi', 15, 'SETOR_4_MINGGU'],
    ['Mug Zoled Coffee', 'mug-zoled', 12, 'SAHABAT_KERTAS'],
    ['Jersey ITS Run', 'jersey', 8, 'PAHLAWAN_HIJAU'],
    ['Tumbler Sakura Life', 'tumbler-sakura', 10, 'HIJAU_SEMINGGU'],
    ['Lanyard Kulit ITS', 'lanyard', 30, 'PEMBURU_BOTOL'],
    ['Mug Aruna Coffee', 'mug-aruna', 12, 'RAJA_KARDUS'],
    ['Gantungan Kunci ITS', 'ganci', 40, 'SETOR_4_MINGGU'],
    ['Payung Lipat ITS', 'payung', 6, 'PAHLAWAN_HIJAU'],
    ['Flashdisk Kayu ITS', 'flashdisk', 0, 'HIJAU_SEMINGGU'],
  ];
  const merch = [];
  for (const [nama, file, stok, b] of merchData) {
    merch.push(await prisma.merchandise.create({ data: { nama, gambar: `/assets/merch-${file}.png`, stok, badgeId: badge[b]!.id } }));
  }

  const nasabahData: [string, string, string, number, Pola][] = [
    ['Dinda Ayu Lestari', 'dinda@student.its.ac.id', '5027251012', 0, 'rajin'],
    ['Raka Pratama', 'raka@student.its.ac.id', '5026231044', 1, 'rajin'],
    ['Nadia Putri Kirana', 'nadia@student.its.ac.id', '5025241101', 2, 'sedang'],
    ['Fajar Nugroho', 'fajar@student.its.ac.id', '2041231077', 4, 'sedang'],
    ['Salsabila Rahma', 'salsa@student.its.ac.id', '1511241009', 5, 'sedang'],
    ['Bima Arya Wicaksono', 'bima@student.its.ac.id', '2042221038', 3, 'jarang'],
    ['Aulia Zahra', 'aulia@student.its.ac.id', '5027241088', 0, 'jarang'],
    ['Dr. Hendra Kurniawan', 'hendra@its.ac.id', '198503122010121002', 0, 'sedang'],
    ['Mega Larasati', 'mega@student.its.ac.id', '3122241015', 6, 'jarang'],
    ['Yoga Saputra', 'yoga@student.its.ac.id', '5026221090', 1, 'baru'],
  ];
  const nasabah: (User & { pola: Pola })[] = [];
  for (const [nama, email, nrpNip, di, pola] of nasabahData) {
    const u = await prisma.user.create({ data: { nama, email, nrpNip, passwordHash: hash, departemenId: departemen[di]!.id, createdAt: tambahHari(new Date(), -40) } });
    nasabah.push({ ...u, pola });
  }

  const rencana: { u: User & { pola: Pola }; waktu: Date; rajin: boolean }[] = [];
  for (const u of nasabah) {
    const hari = new Set<number>();
    if (u.pola === 'rajin') {
      for (let d = 0; d <= 8; d += 1) hari.add(d);
      for (let d = 9; d <= 27; d += 1) if (rnd() < 0.55) hari.add(d);
    } else if (u.pola === 'sedang') {
      for (let d = 1; d <= 27; d += 1) if (rnd() < 0.45) hari.add(d);
    } else if (u.pola === 'jarang') {
      for (let d = 2; d <= 27; d += 1) if (rnd() < 0.22) hari.add(d);
    }
    for (const d of hari) {
      const waktu = new Date(tambahHari(awalHari(), -d).getTime() + antara(7 * 60, 17 * 60) * 60000);
      if (waktu > new Date(Date.now() - 10 * 60000)) waktu.setTime(Date.now() - antara(15, 120) * 60000);
      rencana.push({ u, waktu, rajin: u.pola === 'rajin' });
    }
  }
  rencana.sort((a, b) => a.waktu.getTime() - b.waktu.getTime());

  const saldo = new Map<number, number>(nasabah.map((u) => [u.id, 0]));
  const events: Event[] = [];
  let nomor = 0;
  for (const r of rencana) {
    nomor += 1;
    const m = pilih(mesinAktif);
    const tersedia = m.wadah.map((w) => kodeJenis.find((k) => jenis[k].id === w.jenisSampahId) as KodeJenis);
    const roll = rnd();
    let status: StatusSesi = 'DIVERIFIKASI';
    if (roll < 0.07) status = 'KEDALUWARSA';
    else if (roll < 0.2 && r.waktu > tambahHari(awalHari(), -6)) status = 'DITINJAU';
    else if (roll < 0.17) status = 'DITOLAK';
    const n = status === 'KEDALUWARSA' ? 0 : antara(r.rajin ? 5 : 2, r.rajin ? 14 : 8);
    const items: ItemSeed[] = [];
    for (let i = 0; i < n; i += 1) {
      const k = r.rajin && rnd() < 0.5 ? (tersedia.includes('BOTOL') ? 'BOTOL' : pilih(tersedia)) : pilih(tersedia);
      const j = jenis[k];
      items.push({ jenisSampahId: j.id, beratGram: Math.max(5, Math.round(beratRata[k] * (0.6 + rnd() * 0.8))), confidence: Math.round((0.78 + rnd() * 0.21) * 100) / 100, poinSaatItu: j.poinPerItem, dibuatPada: new Date(r.waktu.getTime() + (i + 1) * 9000), nama: j.nama });
    }
    let alasanTinjauan: string | null = null;
    let alasanTolak: string | null = null;
    if (status === 'DITINJAU' || status === 'DITOLAK') {
      const it = items[antara(0, items.length - 1)]!;
      it.confidence = Math.round((0.38 + rnd() * 0.28) * 100) / 100;
      alasanTinjauan = `BR-03: ${it.nama} ${it.beratGram} g terdeteksi dengan keyakinan ${Math.round(it.confidence * 100)}%, di bawah ambang 70%`;
      if (status === 'DITOLAK') alasanTolak = pilih(['Foto mesin menunjukkan item bukan botol, kemungkinan gelas plastik kotor', 'Item basah dan tercampur sisa makanan', 'Berat tidak wajar untuk jenis yang terdeteksi']);
    }
    const poin = items.filter((i) => i.confidence >= 0.7).reduce((a, i) => a + i.poinSaatItu, 0);
    const disetujuiAdmin = status === 'DIVERIFIKASI' && rnd() < 0.12;
    if (disetujuiAdmin) {
      const it = items[0]!;
      it.confidence = 0.64;
      alasanTinjauan = `BR-03: ${it.nama} ${it.beratGram} g terdeteksi dengan keyakinan 64%, di bawah ambang 70%`;
    }
    const totalPoin = items.filter((i) => i.confidence >= 0.7 || disetujuiAdmin).reduce((a, i) => a + i.poinSaatItu, 0);
    const ditutup = new Date(r.waktu.getTime() + (n + 1) * 9000 + (status === 'KEDALUWARSA' ? 120000 : 0));
    const sesi = await prisma.sesiSetor.create({
      data: {
        kode: `SET-${String(nomor).padStart(4, '0')}`, userId: r.u.id, mesinId: m.id, status,
        totalItem: n, totalGram: items.reduce((a, i) => a + i.beratGram, 0), totalPoin: status === 'KEDALUWARSA' ? 0 : (disetujuiAdmin ? totalPoin : poin),
        alasanTinjauan, alasanTolak, dibukaPada: r.waktu, itemTerakhir: items.at(-1)?.dibuatPada || r.waktu, ditutupPada: ditutup,
      },
    });
    if (items.length) await prisma.itemTerdeteksi.createMany({ data: items.map(({ nama, ...i }) => ({ ...i, sesiId: sesi.id })) });
    const logs: Prisma.LogStatusCreateManyInput[] = [{ entitas: 'SesiSetor', entitasId: sesi.id, ke: 'DIBUKA', catatan: `Dibuka via QR ${m.kode}`, olehUserId: r.u.id, dibuatPada: r.waktu }];
    if (status === 'KEDALUWARSA') logs.push({ entitas: 'SesiSetor', entitasId: sesi.id, dari: 'DIBUKA', ke: 'KEDALUWARSA', catatan: 'Ditutup otomatis oleh sistem, tidak ada item', dibuatPada: ditutup });
    else if (status === 'DIVERIFIKASI' && !disetujuiAdmin) logs.push({ entitas: 'SesiSetor', entitasId: sesi.id, dari: 'DIBUKA', ke: 'DIVERIFIKASI', catatan: 'Ditutup nasabah', olehUserId: r.u.id, dibuatPada: ditutup });
    else {
      logs.push({ entitas: 'SesiSetor', entitasId: sesi.id, dari: 'DIBUKA', ke: 'DITINJAU', catatan: `Ditutup nasabah · ${alasanTinjauan}`, olehUserId: r.u.id, dibuatPada: ditutup });
      const putus = new Date(ditutup.getTime() + antara(20, 240) * 60000);
      if (status === 'DIVERIFIKASI') logs.push({ entitas: 'SesiSetor', entitasId: sesi.id, dari: 'DITINJAU', ke: 'DIVERIFIKASI', catatan: `Disetujui admin · ${totalPoin} poin`, olehUserId: admin.id, dibuatPada: putus });
      if (status === 'DITOLAK') logs.push({ entitas: 'SesiSetor', entitasId: sesi.id, dari: 'DITINJAU', ke: 'DITOLAK', catatan: alasanTolak, olehUserId: admin.id, dibuatPada: putus });
    }
    await prisma.logStatus.createMany({ data: logs });
    if (status === 'DIVERIFIKASI') events.push({ tipe: 'MASUK', waktu: ditutup, userId: r.u.id, jumlah: sesi.totalPoin, sesi });
  }

  const tukar: { u: User; waktu: Date }[] = [];
  for (const u of nasabah.filter((x) => x.pola !== 'baru')) {
    const kali = u.pola === 'rajin' ? 4 : u.pola === 'sedang' ? 2 : 1;
    for (let i = 0; i < kali; i += 1) tukar.push({ u, waktu: new Date(Date.now() - antara(1, 20) * 86400000 - antara(0, 600) * 60000) });
  }
  for (const t of tukar) events.push({ tipe: 'KELUAR', waktu: t.waktu, userId: t.u.id });
  events.sort((a, b) => a.waktu.getTime() - b.waktu.getTime());

  const kodeAktif = new Set<string>();
  let kodeN = 0;
  for (const e of events) {
    const now = saldo.get(e.userId) ?? 0;
    if (e.tipe === 'MASUK') {
      const baru = now + e.jumlah;
      saldo.set(e.userId, baru);
      await prisma.mutasiPoin.create({ data: { userId: e.userId, tipe: 'MASUK', jumlah: e.jumlah, saldoSetelah: baru, keterangan: `Setoran ${e.sesi.kode}`, sesiId: e.sesi.id, dibuatPada: e.waktu } });
      continue;
    }
    const opsi = voucher.filter((v) => v.biayaPoin <= now * 0.6 && v.kuota > 0 && !kodeAktif.has(`${e.userId}-${v.id}`));
    if (!opsi.length) continue;
    const v = pilih(opsi);
    const baru = now - v.biayaPoin;
    saldo.set(e.userId, baru);
    kodeN += 1;
    const umur = (Date.now() - e.waktu.getTime()) / 86400000;
    const kadaluarsa = tambahHari(e.waktu, 7);
    let status: StatusKode = 'AKTIF';
    if (umur > 7) status = rnd() < 0.75 ? 'DIPAKAI' : 'KEDALUWARSA';
    else if (rnd() < 0.5) status = 'DIPAKAI';
    const dipakaiPada = status === 'DIPAKAI' ? new Date(e.waktu.getTime() + antara(30, 60 * 48) * 60000) : null;
    if (dipakaiPada && dipakaiPada > new Date()) dipakaiPada.setTime(Date.now() - 3600000);
    const kv = await prisma.kodeVoucher.create({
      data: { voucherId: v.id, userId: e.userId, kode: `STR-${String.fromCharCode(65 + (kodeN % 26))}${String(1000 + kodeN * 37).slice(-3)}`, status, kedaluwarsaPada: kadaluarsa, dipakaiPada, dibuatPada: e.waktu },
      include: { voucher: { include: { tenant: true } } },
    });
    if (status === 'AKTIF') kodeAktif.add(`${e.userId}-${v.id}`);
    if (status !== 'KEDALUWARSA') {
      v.kuota -= 1;
      await prisma.voucher.update({ where: { id: v.id }, data: { kuota: { decrement: 1 } } });
    }
    await prisma.mutasiPoin.create({ data: { userId: e.userId, tipe: 'KELUAR', jumlah: v.biayaPoin, saldoSetelah: baru, keterangan: `Tukar ${v.nama} · ${kv.voucher.tenant.nama}`, kodeVoucherId: kv.id, dibuatPada: e.waktu } });
    const tenantUser = await prisma.user.findFirst({ where: { tenantId: v.tenantId } });
    const logs: Prisma.LogStatusCreateManyInput[] = [{ entitas: 'KodeVoucher', entitasId: kv.id, ke: 'AKTIF', catatan: `Ditukar ${v.biayaPoin} poin`, olehUserId: e.userId, dibuatPada: e.waktu }];
    if (status === 'DIPAKAI') logs.push({ entitas: 'KodeVoucher', entitasId: kv.id, dari: 'AKTIF', ke: 'DIPAKAI', catatan: `Dipakai di ${kv.voucher.tenant.nama}`, olehUserId: tenantUser?.id ?? null, dibuatPada: dipakaiPada ?? undefined });
    if (status === 'KEDALUWARSA') logs.push({ entitas: 'KodeVoucher', entitasId: kv.id, dari: 'AKTIF', ke: 'KEDALUWARSA', catatan: 'Kuota dikembalikan, poin tidak dikembalikan', dibuatPada: kadaluarsa });
    await prisma.logStatus.createMany({ data: logs });
  }

  for (const u of nasabah) {
    await prisma.user.update({ where: { id: u.id }, data: { saldoPoin: saldo.get(u.id) ?? 0 } });
    const baru = await evaluasiBadge(prisma, u.id);
    for (const b of baru) await prisma.logStatus.create({ data: { entitas: 'UserBadge', entitasId: b.id, ke: 'DIRAIH', catatan: `${b.nama} untuk user ${u.id}` } });
  }

  const dinda = nasabah[0]!;
  const raka = nasabah[1]!;
  const badgeDinda = await prisma.userBadge.findMany({ where: { userId: dinda.id }, include: { badge: { include: { merchandise: true } } } });
  const klaimContoh: [User, Merchandise | undefined, StatusKlaim, string | null][] = [
    [dinda, badgeDinda[0]?.badge.merchandise[0], 'SIAP_DIAMBIL', 'Ambil di Sekretariat Bank Sampah ITS, Gedung Riset Center lt. 1'],
  ];
  const badgeRaka = await prisma.userBadge.findMany({ where: { userId: raka.id }, include: { badge: { include: { merchandise: true } } } });
  if (badgeRaka[0]) klaimContoh.push([raka, badgeRaka[0].badge.merchandise[0], 'DIAJUKAN', null]);
  if (badgeRaka[1]) klaimContoh.push([raka, badgeRaka[1].badge.merchandise[0], 'DIAMBIL', 'Diambil langsung']);
  for (const [u, m, status, catatan] of klaimContoh) {
    if (!m || m.stok < 1) continue;
    const k = await prisma.klaimMerch.create({ data: { userId: u.id, merchandiseId: m.id, status, catatan, dibuatPada: tambahHari(new Date(), -2) } });
    await prisma.merchandise.update({ where: { id: m.id }, data: { stok: { decrement: 1 } } });
    await prisma.logStatus.create({ data: { entitas: 'KlaimMerch', entitasId: k.id, ke: 'DIAJUKAN', catatan: m.nama, olehUserId: u.id } });
    if (status !== 'DIAJUKAN') await prisma.logStatus.create({ data: { entitas: 'KlaimMerch', entitasId: k.id, dari: 'DIAJUKAN', ke: 'SIAP_DIAMBIL', catatan, olehUserId: admin.id } });
    if (status === 'DIAMBIL') await prisma.logStatus.create({ data: { entitas: 'KlaimMerch', entitasId: k.id, dari: 'SIAP_DIAMBIL', ke: 'DIAMBIL', olehUserId: admin.id } });
  }

  const ringkas = await prisma.sesiSetor.groupBy({ by: ['status'], _count: true });
  console.log('Seed selesai:', ringkas.map((r) => `${r.status}=${r._count}`).join(', '));
  console.log('Saldo:', nasabah.map((u) => `${u.nama.split(' ')[0]}=${saldo.get(u.id)}`).join(', '));
};

main().catch((e) => { console.error(e); process.exit(1); }).finally(() => prisma.$disconnect());
