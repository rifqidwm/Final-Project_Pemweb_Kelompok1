# SetorIn, Bank Sampah Pintar Kampus ITS

Proyek Akhir **Pemrograman Web (ET234305)**, Semester 3, Departemen Teknologi Informasi ITS. **Kelompok 1.**

SetorIn menghubungkan mesin setor sampah berbasis IoT di kampus ITS dengan aplikasi web. Nasabah memindai QR di mesin, memasukkan sampah daur ulang, lalu poinnya bisa ditukar menjadi **voucher diskon di 4 kantin ITS**. Badge yang terkumpul membuka **merchandise ITS**.

![Landing SetorIn](docs/screenshots/01-umum/01-landing.jpg)

## Daftar isi

1. [Kontribusi anggota](#1-kontribusi-anggota)
2. [Tautan repositori](#2-tautan-repositori)
3. [Analisis singkat](#3-analisis-singkat)
4. [Proses bisnis](#4-proses-bisnis)
5. [Database dan ERD](#5-database-dan-erd)
6. [Aturan bisnis dan transaksi](#6-aturan-bisnis-dan-transaksi)
7. [API Express](#7-api-express)
8. [Frontend React](#8-frontend-react)
9. [Dashboard monitoring](#9-dashboard-monitoring)
10. [Cara menjalankan](#10-cara-menjalankan)
11. [Skenario uji dan bukti](#11-skenario-uji-dan-bukti)
12. [Tangkapan layar](#12-tangkapan-layar)
13. [Pemenuhan ketentuan](#13-pemenuhan-ketentuan)
14. [Struktur folder](#14-struktur-folder)

## 1. Kontribusi anggota

Setiap anggota memegang satu irisan **full-stack**: halaman frontend, endpoint backend, dan aturan bisnis di baliknya. Modul admin dibagi antara Rifqi dan Fatur, modul nasabah dibagi antara Maitasya dan Ganes.

| Anggota | NRP | Modul | Halaman | Aturan dan transaksi | Bagian ketentuan yang dipegang |
|:-|:-|:-|:-|:-|:-|
| **Rifqi Dwi Muslim** | 5027251077 | Landing dan Admin (monitoring, mesin) | Landing, Dashboard, Mesin dan Wadah, Jenis Sampah | BR-05 wadah penuh, isi wadah, transaksi kelola mesin | Dashboard auto refresh, junction `Wadah`, dropdown dari backend, komponen UI, fondasi API, koordinator README |
| **Muhammad Faturrahman** | 5027251065 | Admin (tinjauan dan katalog) | Tinjauan, Sesi Setor, Detail Sesi, Tenant dan Voucher, Badge dan Merch, Klaim Merch | BR-01, BR-12, T2 setujui sesi | List dengan pencarian, filter, urutan, pagination, ERD, migrasi, seed |
| **Maitasya Rohmatul Ula** | 5027251026 | Nasabah (alur setor) dan Kasir | Setor, Sesi live dan hasil, Validasi Kasir | BR-02, BR-03, BR-04, BR-08, T1 tutup sesi, T4 pakai kode | Proses bisnis dan percabangan, endpoint mesin IoT |
| **Ganestri naura sawestri** | 5027251014 | Nasabah (akun, poin, hadiah) | Masuk dan Daftar, Beranda, Riwayat dan Mutasi, Voucher, Badge dan Merch | BR-07, BR-09, BR-10, BR-11, T3 tukar voucher | Relasi induk detail, junction `UserBadge`, state memuat, kosong, error |

<details>
<summary><b>Rincian file per anggota</b></summary>

| Anggota | Frontend (`frontend/src`) | Backend (`backend/src`) |
|:-|:-|:-|
| Rifqi | `pages/Landing.tsx`, `pages/admin/Dashboard.tsx`, `pages/admin/Mesin.tsx`, `pages/admin/JenisSampah.tsx`, `components/ui.tsx`, `components/MesinCard.tsx`, `components/Icon.tsx`, `hooks/useApi.ts`, `hooks/useSlidingPill.ts`, `layouts/AdminLayout.tsx`, `lib/api.ts`, `lib/types.ts`, `index.css` | `routes/dashboard.routes.ts`, `routes/mesin.routes.ts` (CRUD mesin, kosongkan wadah, API key), `routes/opsi.routes.ts`, CRUD jenis sampah di `routes/master.routes.ts`, `lib/crud.ts`, `lib/query.ts`, `middleware/auth.ts`, `app.ts` |
| Fatur | `pages/admin/SesiList.tsx`, `pages/admin/SesiDetail.tsx`, `pages/admin/TenantVoucher.tsx`, `pages/admin/BadgeMerch.tsx`, `pages/admin/Klaim.tsx`, `components/ResourcePage.tsx`, `components/LogTimeline.tsx` | list, setujui, tolak di `routes/sesi.routes.ts`, `setujuiSesi` dan `tolakSesi` di `services/sesi.service.ts`, CRUD tenant, voucher, badge, merch di `routes/master.routes.ts`, `ubahStatusKlaim` di `services/merch.service.ts`, `prisma/schema.prisma`, migrasi, `prisma/seed.ts` |
| Maitasya | `pages/nasabah/Setor.tsx`, `pages/nasabah/SesiDetail.tsx`, `pages/tenant/Validasi.tsx`, `layouts/KasirLayout.tsx`, `components/QrCode.tsx` | `bukaSesi`, `terimaItem`, `tutupSesi`, `sapuSesiKedaluwarsa` di `services/sesi.service.ts`, endpoint buka, detail, tutup, simulasi item di `routes/sesi.routes.ts`, endpoint mesin IoT di `routes/mesin.routes.ts`, `pakaiKode` di `services/voucher.service.ts`, endpoint kasir, `scripts/kirim-item.ts` |
| Ganes | `pages/Login.tsx`, `pages/nasabah/Beranda.tsx`, `pages/nasabah/Riwayat.tsx`, `pages/nasabah/Voucher.tsx`, `pages/nasabah/Badge.tsx`, `layouts/NasabahLayout.tsx`, `components/SesiItem.tsx` | `routes/auth.routes.ts`, ringkasan, mutasi, voucher, kode saya, badge, klaim di `routes/nasabah.routes.ts`, `tukarVoucher` dan `sapuKodeKedaluwarsa` di `services/voucher.service.ts`, `services/badge.service.ts`, `ajukanKlaim` di `services/merch.service.ts` |

</details>

## 2. Tautan repositori

| Bagian | Tautan |
|:-|:-|
| Repositori utama (frontend dan backend dalam satu repo) | https://github.com/rifqidwm/Final-Project_Pemweb_Kelompok1 |
| Backend (Express, Prisma) | https://github.com/rifqidwm/Final-Project_Pemweb_Kelompok1/tree/main/backend |
| Frontend (React, Vite) | https://github.com/rifqidwm/Final-Project_Pemweb_Kelompok1/tree/main/frontend |
| Koleksi Postman | [`docs/SetorIn.postman_collection.json`](docs/SetorIn.postman_collection.json) |

**Teknologi.** Seluruh kode ditulis dalam **TypeScript** mode `strict`.

| Bagian | Teknologi |
|:-|:-|
| Backend | Express 5, Prisma 7 dengan `@prisma/adapter-pg`, PostgreSQL lokal atau Neon, zod, JWT, bcrypt |
| Frontend | React 19, Vite 7, React Router 7, Tailwind CSS 4, Fetch API |

## 3. Analisis singkat

| Aspek | Penjelasan |
|:-|:-|
| **Masalah** | Botol, plastik, kardus, kertas, dan kaleng di kampus tercampur lalu berakhir di TPS. Warga kampus tidak punya insentif untuk memilah. Bank sampah manual butuh petugas timbang dan pencatatan di kertas. |
| **Pengguna** | **Nasabah** (mahasiswa, dosen, tendik) menyetor dan menukar poin. **Kasir kantin** memvalidasi kode voucher. **Admin pengelola** meninjau setoran, mengelola mesin dan data master, serta memantau dashboard. **Mesin IoT** mengirim item lewat API key. |
| **Solusi** | Mesin setor di titik kampus mendeteksi jenis dan berat sampah. Web mencatat sesi setor, menghitung poin, menjalankan tinjauan admin untuk deteksi yang meragukan, serta mengatur penukaran voucher dan klaim merchandise. |
| **Hasil yang ingin dicapai** | Sampah terpilah dari sumbernya, nasabah hemat uang makan, kantin mendapat pelanggan, dan kampus punya data sampah per jenis, per mesin, dan per departemen. |
| **Mitra kantin** | Kantin Pusat ITS, Kantin Biologi ITS, Kantin Teknik Fisika ITS, Kantin Teknik Mesin ITS. |

**Catatan IoT.** Mesin fisik masih konsep. Di halaman sesi setor (`/app/sesi/:id`) ada panel **Mode simulasi IoT** untuk memasukkan item. Panel ini memanggil `POST /api/sesi/:id/simulasi-item` yang memakai logika yang sama dengan endpoint mesin `POST /api/mesin/:kode/item`. Item juga bisa dikirim seperti mesin sungguhan lewat Postman atau skrip `scripts/kirim-item.ts`.

## 4. Proses bisnis

Proses utama adalah **sesi setor** (`SesiSetor`) dengan **5 status** dan **satu percabangan** saat sesi ditutup.

![Alur status sesi setor](docs/alur-status-sesi.png)

| Status | Arti | Tindakan yang diizinkan | Oleh |
|:-|:-|:-|:-|
| `DIBUKA` | Nasabah sedang menyetor di mesin | Mesin mengirim item, nasabah menekan Selesai Setor, sistem menutup otomatis setelah 2 menit tanpa item | Mesin, Nasabah, Sistem |
| `DITINJAU` | Ada item meragukan atau batas harian terlampaui | Admin menyetujui, admin menolak dengan alasan | Admin |
| `DIVERIFIKASI` | Setoran sah, poin masuk saldo | Tidak ada (status akhir) | |
| `DITOLAK` | Setoran ditolak admin | Tidak ada (status akhir) | |
| `KEDALUWARSA` | Sesi ditutup tanpa item | Tidak ada (status akhir) | |

**Percabangan saat sesi ditutup.** Jika semua item lolos ambang keyakinan dan total hari itu masih di bawah batas harian, sesi langsung `DIVERIFIKASI` dan poin masuk. Jika ada item dengan keyakinan di bawah ambang (BR-03) atau batas harian terlampaui (BR-04), sesi masuk `DITINJAU` dan poin ditahan sampai admin memutuskan.

**Proses pendukung.**

| Entitas | Alur status |
|:-|:-|
| `KodeVoucher` | `AKTIF` menjadi `DIPAKAI` saat dipakai kasir kantin pemilik, atau `AKTIF` menjadi `KEDALUWARSA` lewat sweeper setelah 7 hari (kuota kembali, poin tidak) |
| `KlaimMerch` | `DIAJUKAN` menjadi `SIAP_DIAMBIL` lalu `DIAMBIL`, atau `DIAJUKAN` menjadi `DITOLAK` (stok kembali) |
| `Mesin` | `AKTIF`, `PENUH` (otomatis saat wadah tidak muat), `NONAKTIF` (diatur admin) |

## 5. Database dan ERD

PostgreSQL (lokal atau **Neon**) dengan **Prisma 7**. Aplikasi memakai **16 tabel**.

![ERD SetorIn](docs/ERD-SetorIn.png)

File sumber ERD yang bisa diedit: [`docs/ERD-SetorIn.drawio`](docs/ERD-SetorIn.drawio).

| Kebutuhan | Implementasi |
|:-|:-|
| **Relasi induk detail** | `SesiSetor` (induk) dan `ItemTerdeteksi` (detail). Satu sesi berisi banyak item dengan jenis dan berat berbeda. Hapus induk ikut menghapus detail (`onDelete: Cascade`). |
| **Many-to-many lewat tabel penghubung** | `Mesin` dan `JenisSampah` lewat `Wadah` (menyimpan `kapasitasGram` dan `terisiGram`, unik per pasangan `mesinId` dan `jenisSampahId`). `User` dan `Badge` lewat `UserBadge` (kunci gabungan `userId` dan `badgeId`). |
| **Log** | `LogStatus` mencatat setiap perubahan status sesi, kode voucher, klaim, dan mesin beserta pelakunya. |
| **Migrasi** | `backend/prisma/migrations/20261203000000_init/migration.sql` |
| **Seed** | `backend/prisma/seed.ts`: 7 departemen, 15 akun (10 nasabah, 1 admin, 4 kasir), 5 jenis sampah, 4 mesin, 14 wadah, 4 kantin, 8 voucher, 6 badge, 11 merchandise, dan sekitar 100 sesi setor beserta item, mutasi poin, kode voucher, klaim, dan log. |

## 6. Aturan bisnis dan transaksi

### Aturan di backend

Tiga jenis aturan yang diminta ketentuan semuanya diterapkan di backend:

| Jenis aturan | Kode | Aturan | Respons jika gagal |
|:-|:-|:-|:-|
| **Batasi perpindahan status** | BR-01 | Transisi sesi hanya sesuai tabel `TRANSISI_SESI` di `config/rules.ts` | 409 |
| | BR-12 | Menolak sesi atau klaim wajib menyertakan alasan | 400 |
| **Periksa batas dari data tersimpan** | BR-03 | Item dengan keyakinan di bawah `minConfidence` jenisnya membuat sesi masuk `DITINJAU` | |
| | BR-04 | Batas harian 50 item atau 500 poin, dihitung dari sesi terverifikasi hari ini (WIB) | masuk `DITINJAU` |
| | BR-05 | Wadah yang tidak muat menolak item dan mesin berubah `PENUH` | 422 |
| | BR-07 | Tukar voucher butuh saldo cukup, kuota tersedia, voucher aktif dan belum lewat masa berlaku | 422 |
| | BR-11 | Klaim merchandise butuh badge terkait dan stok tersedia | 403 atau 409 |
| **Cegah tindakan ganda atau bertentangan** | BR-02 | Satu sesi `DIBUKA` per nasabah dan per mesin | 409 |
| | BR-07 | Maksimal satu kode `AKTIF` per voucher per nasabah | 409 |
| | BR-08 | Kode voucher hanya sekali pakai dan hanya di kantin pemiliknya | 403 atau 409 |
| | BR-10 | Badge diberikan sekali (kunci gabungan `UserBadge`) | |
| | Lainnya | Menyetujui sesi yang sudah diputuskan, menghapus data yang sudah dipakai transaksi | 409 |
| Lainnya | BR-06 | Poin per item dikunci di `poinSaatItu`, perubahan harga tidak mengubah riwayat | |
| | BR-09 | Kode kedaluwarsa mengembalikan kuota, poin tidak kembali | |

Pencegahan aksi ganda memakai **update bersyarat** (`updateMany` dengan kondisi status atau stok, lalu cek jumlah baris yang berubah) dan isolasi **Serializable** pada transaksi yang rawan balapan.

Format error selalu sama:

```json
{ "message": "Data yang dikirim belum valid", "errors": { "alasan": "Alasan penolakan wajib diisi" } }
```

### Transaksi basis data

Semua transaksi memakai `prisma.$transaction`. Setiap pengecekan yang gagal melempar error di dalam transaksi sehingga **seluruh perubahan dari aksi itu dibatalkan (rollback)**, termasuk log.

| Kode | Aksi | Record yang berubah dalam satu transaksi |
|:-|:-|:-|
| **T1** | Tutup sesi `POST /api/sesi/:id/tutup` (juga auto close) | `SesiSetor` status dan total, `User.saldoPoin`, `MutasiPoin` masuk, `UserBadge` baru, `LogStatus` |
| **T2** | Setujui sesi `POST /api/sesi/:id/setujui` | `SesiSetor`, `User.saldoPoin`, `MutasiPoin`, `UserBadge`, `LogStatus` |
| **T3** | Tukar voucher `POST /api/voucher/:id/tukar` (Serializable) | `Voucher.kuota` berkurang, `User.saldoPoin` berkurang, `KodeVoucher` baru, `MutasiPoin` keluar, `LogStatus` |
| **T4** | Pakai kode `POST /api/kode-voucher/pakai` | `KodeVoucher` status, `LogStatus` |
| Lainnya | Terima item mesin, tambah dan ubah mesin, kosongkan wadah, klaim merchandise, ubah status klaim | beberapa tabel beserta log |

Contoh rollback pada T3: kuota voucher sudah dikurangi, lalu saldo ternyata kurang. Error 422 dilempar dan kuota kembali seperti semula.

## 7. API Express

Semua endpoint berada di bawah `/api`. Login memakai JWT di header `Authorization: Bearer <token>`. Mesin IoT memakai header `X-API-Key`.

| Method | Endpoint | Akses |
|:-|:-|:-|
| POST | `/auth/login`, `/auth/register` | publik |
| GET | `/auth/me` | login |
| GET | `/opsi` (semua dropdown), `/opsi/statistik` (angka landing) | publik |
| GET | `/sesi` **(list utama: `q`, `status`, `mesinId`, `jenisId`, `dari`, `sampai`, `sort`, `order`, `page`, `limit`)** | nasabah, admin |
| POST | `/sesi` (buka sesi) | nasabah |
| GET | `/sesi/aktif`, `/sesi/:id` | nasabah, admin |
| POST | `/sesi/:id/simulasi-item`, `/sesi/:id/tutup` | nasabah |
| POST | `/sesi/:id/setujui`, `/sesi/:id/tolak` | admin |
| POST, GET | `/mesin/:kode/item`, `/mesin/:kode/sesi-aktif` | mesin IoT |
| CRUD | `/mesin` (ditambah `/:id/kosongkan`, `/:id/api-key`), `/jenis-sampah`, `/tenant`, `/admin/voucher`, `/badge`, `/admin/merch` | admin (GET sebagian untuk semua yang login) |
| GET, POST | `/voucher`, `/voucher/:id/tukar`, `/kode-voucher/saya` | nasabah |
| GET, POST | `/kode-voucher/cek/:kode`, `/kode-voucher/pakai`, `/tenant/riwayat` | kasir |
| GET | `/me/ringkasan`, `/poin/mutasi`, `/badge/progres`, `/merch` | nasabah |
| POST, GET, PATCH | `/merch/:id/klaim`, `/klaim-merch`, `/klaim-merch/:id` | nasabah, admin |
| GET | `/dashboard/ringkasan`, `/log` | admin |

**List dengan pencarian, filter, urutan, dan pagination.** `GET /api/sesi` dan semua list CRUD (jenis sampah, mesin, tenant, voucher, badge, merchandise) menerima `q`, filter per kolom, `sort` dan `order` (hanya kolom yang ada di whitelist), serta `page` dan `limit` (maksimal 100). Respons berisi `data` dan `meta` (`page`, `limit`, `total`, `totalPages`).

**Dropdown dari backend.** Semua pilihan dropdown (departemen, jenis sampah, mesin, kantin, badge, status, kategori, opsi urutan) diambil dari `GET /api/opsi` dalam format `{ value, label }`.

## 8. Frontend React

| Kebutuhan | Implementasi |
|:-|:-|
| **React Router** | Route publik `/`, `/masuk`, `/daftar`. Nasabah di `/app/*`, kasir di `/kasir`, admin di `/admin/*`. Komponen `Guard` mengalihkan pengguna yang belum login atau salah peran. |
| **Halaman daftar** | `/admin/sesi`, `/admin/tinjauan`, `/app/riwayat`, Mesin, Jenis Sampah, Tenant dan Voucher, Badge dan Merch |
| **Detail dengan parameter URL** | `/admin/sesi/:id`, `/app/sesi/:id` |
| **Formulir** | Daftar akun, tambah dan ubah mesin, form CRUD data master, tolak sesi, validasi kode kasir |
| **Dashboard** | `/admin` |
| **Komponen dan props** | `components/ui.tsx` (Button, Card, Field, Input, Select, Modal, Pagination, StatCard, DataState) dengan props bertipe, `ResourcePage<T>` generik untuk halaman CRUD |
| **useState, useEffect, Fetch API** | Fungsi `api()` di `lib/api.ts` membungkus `fetch` (token, JSON, error). Hook `useApi<T>` memakai `useState` dan `useEffect` untuk memuat data, membatalkan request lama dengan `AbortController`, dan polling. |
| **Status memuat, kosong, error** | `DataState` menampilkan skeleton saat memuat, `EmptyState` saat data kosong, `ErrorState` dengan tombol Coba lagi saat gagal |
| **Pesan error dan validasi dari API** | Pesan `errors` per field dari backend tampil tepat di bawah input yang salah |
| **Tailwind CSS** | Tailwind 4 dengan token warna dan tipografi dari desain Figma di `index.css`. Tampilan nasabah dan admin responsif untuk desktop dan HP. |

## 9. Dashboard monitoring

Halaman `/admin` mengambil data dari `GET /api/dashboard/ringkasan` dan **diperbarui otomatis setiap 10 detik** (polling hanya saat tab sedang dibuka). Filter tanggal dan mesin disimpan di URL.

Isi dashboard:

* Kartu ringkasan: total sesi, sampah terverifikasi, poin diterbitkan dan ditukar, antrean tinjauan
* **Sesi per status** (klik status membuka list sesi dengan filter yang sama)
* **Sampah terverifikasi per jenis**
* Isi wadah per mesin, voucher terpakai per kantin, leaderboard departemen
* Tren sesi 14 hari terakhir dan antrean tinjauan

Rekap dihitung di PostgreSQL dengan `groupBy` dan `aggregate` atas **seluruh data yang cocok dengan filter**, bukan hanya data di satu halaman. Filter dashboard memakai fungsi `filterSesi()` yang sama dengan list sesi, sehingga angkanya selalu cocok.

## 10. Cara menjalankan

**Prasyarat:** Node.js 20 atau lebih baru, PostgreSQL 14 atau lebih baru (lokal) **atau** database Neon.

### Backend

```bash
cd backend
cp .env.example .env
npm install
npm run db:deploy
npm run db:seed
npm run dev
```

Isi `.env` sebelum `npm run db:deploy`:

| Variabel | Isi |
|:-|:-|
| `DATABASE_URL` | Connection string PostgreSQL. Untuk Neon, salin dari dashboard Neon dan pastikan ada `?sslmode=require`. |
| `JWT_SECRET` | String acak panjang, misalnya hasil `node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"` |
| `PORT` | `4000` |
| `CORS_ORIGIN` | `http://localhost:5173` |

Backend berjalan di **http://localhost:4000**. Cek dengan membuka `http://localhost:4000/api/health`.

| Perintah | Fungsi |
|:-|:-|
| `npm run dev` | Menjalankan server dengan auto reload |
| `npm run db:deploy` | Menerapkan migrasi ke database |
| `npm run db:seed` | Mengosongkan lalu mengisi ulang data demo |
| `npm run typecheck` | Memeriksa tipe TypeScript |
| `npm run build` lalu `npm start` | Build ke `dist` lalu menjalankan hasil build |

### Frontend

Buka terminal kedua:

```bash
cd frontend
npm install
npm run dev
```

Frontend berjalan di **http://localhost:5173**. Request `/api` diteruskan ke port 4000 lewat proxy Vite.

### Akun demo

Semua akun memakai password **`setorin123`**.

| Peran | Email | Keterangan |
|:-|:-|:-|
| Nasabah | `dinda@student.its.ac.id` | Saldo besar, 3 badge |
| Nasabah | `nadia@student.its.ac.id`, `raka@student.its.ac.id`, `bima@student.its.ac.id` | Saldo sedang |
| Nasabah | `yoga@student.its.ac.id` | Saldo 0, untuk uji poin kurang |
| Admin | `admin@its.ac.id` | Bu Sari |
| Kasir | `kasir.pusat@its.ac.id`, `kasir.biologi@its.ac.id`, `kasir.tf@its.ac.id`, `kasir.mesin@its.ac.id` | Satu akun per kantin |

> **Penting saat demo:** token login disimpan per browser. Buka akun yang berbeda di **jendela Incognito atau browser lain**, jangan di dua tab pada jendela yang sama.

### Mengirim item seperti mesin IoT

API key demo: `sk_demo_dti01`, `sk_demo_pus02`, `sk_demo_knt03`, `sk_demo_scc04`. Buka sesi dari web lebih dulu, lalu dari folder `backend`:

```bash
npx tsx scripts/kirim-item.ts MSN-DTI-01 BOTOL 27 0.94 3
npx tsx scripts/kirim-item.ts MSN-DTI-01 KALENG 15 0.52 1
```

Urutan argumen: kode mesin, kode jenis, berat gram, keyakinan, jumlah. Keyakinan 0.52 berada di bawah ambang sehingga sesi akan masuk tinjauan. Cara lain: import `docs/SetorIn.postman_collection.json` ke Postman.

## 11. Skenario uji dan bukti

Semua bukti di bawah diambil dari aplikasi yang berjalan di localhost dengan data seed.

### Skenario 1. Alur berhasil

Proses utama dijalankan lewat antarmuka dari setor sampai poin dipakai di kantin, dan datanya tersimpan.

| Langkah | Yang dilakukan | Hasil | Bukti |
|:-|:-|:-|:-|
| 1 | Nadia membuka mesin `MSN-DTI-01` lalu menekan Mulai Setor | Sesi `SET-0104` berstatus `DIBUKA` | [03-setor-pilih-mesin](docs/screenshots/02-nasabah/03-setor-pilih-mesin.jpg) |
| 2 | Memasukkan 3 botol plastik dan 1 kaleng (keyakinan tinggi) | Item muncul langsung, poin sementara 42 | [04-sesi-setor-live](docs/screenshots/02-nasabah/04-sesi-setor-live.jpg) |
| 3 | Menekan Selesai Setor | Status `DIVERIFIKASI`, **saldo 280 menjadi 322 (+42)**, log status tercatat | [05-sesi-hasil-diverifikasi](docs/screenshots/02-nasabah/05-sesi-hasil-diverifikasi.jpg) |
| 4 | Membuka Riwayat dan Mutasi Poin | Sesi dan mutasi +42 tersimpan | [07-riwayat-sesi](docs/screenshots/02-nasabah/07-riwayat-sesi.jpg), [08-riwayat-mutasi-poin](docs/screenshots/02-nasabah/08-riwayat-mutasi-poin.jpg) |
| 5 | Bima menyetor 1 botol dengan hasil deteksi Ragu-ragu | **Percabangan:** status `DITINJAU`, poin ditahan, alasan BR-03 tampil | [06-sesi-hasil-ditinjau](docs/screenshots/02-nasabah/06-sesi-hasil-ditinjau.jpg) |
| 6 | Admin membuka sesi `SET-0105` lalu menyetujui | Status `DIVERIFIKASI`, saldo Bima 82 menjadi 92, log bertambah | [04-detail-sesi-ditinjau](docs/screenshots/04-admin/04-detail-sesi-ditinjau.jpg), [05-detail-sesi-disetujui](docs/screenshots/04-admin/05-detail-sesi-disetujui.jpg) |
| 7 | Dinda menukar voucher Es Teh Gratis (60 poin) | **Saldo 1.290 menjadi 1.230, kuota 77 menjadi 76**, kode voucher aktif | [10-voucher-konfirmasi-tukar](docs/screenshots/02-nasabah/10-voucher-konfirmasi-tukar.jpg), [11-voucher-saya](docs/screenshots/02-nasabah/11-voucher-saya.jpg) |
| 8 | Kasir Kantin Pusat memeriksa lalu memakai kode | Kode berubah `DIPAKAI`, muncul di riwayat kasir | [01-periksa-kode](docs/screenshots/03-kasir/01-periksa-kode.jpg), [02-kode-dipakai](docs/screenshots/03-kasir/02-kode-dipakai.jpg) |

### Skenario 2. Kasus positif dan negatif

**Kasus positif** adalah langkah 1 sampai 8 di atas. **Kasus negatif** berikut memastikan aturan bisnis menolak aksi yang salah tanpa mengubah data.

| No | Kasus negatif | Respons API | Data setelahnya | Bukti |
|:-|:-|:-|:-|:-|
| N1 | Daftar akun memakai email Gmail | 400, pesan di field email "Gunakan email ITS" | Akun tidak dibuat | [negatif-01](docs/screenshots/05-uji/negatif-01-daftar-email-bukan-its.jpg) |
| N2 | Raka membuka mesin yang sedang dipakai Nadia (BR-02) | 409 "Mesin sedang dipakai nasabah lain" | Tidak ada sesi baru | [negatif-02](docs/screenshots/05-uji/negatif-02-mesin-sedang-dipakai.jpg) |
| N3 | Yoga (saldo 0) menukar voucher 60 poin (BR-07) | 422 "Poin tidak cukup, butuh 60 poin" | Kuota dan saldo tetap (rollback) | [negatif-03](docs/screenshots/05-uji/negatif-03-poin-kurang.jpg) |
| N4 | Dinda menukar voucher yang sama lagi saat kodenya masih aktif | 409 "Kamu masih punya kode aktif untuk voucher ini" | Saldo dan kuota tetap | respons API di bawah |
| N5 | Kasir Kantin Biologi memakai kode milik Kantin Pusat (BR-08) | 403 "Kode ini hanya berlaku di Kantin Pusat ITS" | Kode tetap `AKTIF` | [negatif-04](docs/screenshots/05-uji/negatif-04-kode-tenant-lain.jpg) |
| N6 | Kasir Kantin Pusat memakai kode yang sudah dipakai | 409 "Kode sudah dipakai pada ..." | Tidak ada perubahan | respons API di bawah |
| N7 | Admin menolak sesi tanpa alasan (BR-12) | 400, pesan di field alasan | Status tetap `DITINJAU` | [negatif-05](docs/screenshots/05-uji/negatif-05-tolak-tanpa-alasan.jpg) |
| N8 | **Permintaan berulang:** admin menyetujui lagi sesi yang sudah `DIVERIFIKASI` (BR-01) | 409 "Sesi berstatus DIVERIFIKASI tidak bisa diubah menjadi DIVERIFIKASI" | Saldo nasabah tidak bertambah dua kali | respons API di bawah |
| N9 | Tambah mesin dengan kode `ABC`, lokasi 2 huruf, kapasitas 500 gram | 400, pesan per field | Mesin tidak dibuat | [negatif-06](docs/screenshots/05-uji/negatif-06-form-mesin-invalid.jpg) |

Respons API asli dari pengujian:

```text
POST /api/sesi                         (Raka, mesin MSN-DTI-01 sedang dipakai)
409 {"message":"Mesin sedang dipakai nasabah lain, coba beberapa saat lagi"}

POST /api/voucher/:id/tukar            (Yoga, saldo 0)
422 {"message":"Poin tidak cukup, butuh 60 poin"}

POST /api/voucher/:id/tukar            (Dinda, kode masih aktif)
409 {"message":"Kamu masih punya kode aktif untuk voucher ini (STR-C686)"}

POST /api/kode-voucher/pakai           (kasir Kantin Biologi)
403 {"message":"Kode ini hanya berlaku di Kantin Pusat ITS"}

POST /api/kode-voucher/pakai           (kode yang sama dipakai ulang)
409 {"message":"Kode sudah dipakai pada 15/12/2026, 16.00.32"}

POST /api/sesi/105/setujui             (sesi sudah disetujui)
409 {"message":"Sesi berstatus DIVERIFIKASI tidak bisa diubah menjadi DIVERIFIKASI"}

POST /api/auth/register               (email Gmail)
400 {"message":"Data yang dikirim belum valid","errors":{"email":"Gunakan email ITS (@its.ac.id / @student.its.ac.id)"}}

POST /api/sesi/105/tolak               (tanpa alasan)
400 {"message":"Data yang dikirim belum valid","errors":{"alasan":"Alasan penolakan wajib diisi"}}
```

### Skenario 3. Dashboard sesuai data

Dashboard difilter ke mesin **MSN-DTI-01**, lalu setiap angka per status dicocokkan dengan jumlah total di halaman list sesi yang memakai filter sama. Jumlah di list adalah `meta.total` dari seluruh halaman, bukan hanya halaman yang tampil.

| Status | Angka di dashboard | Total di list sesi (filter sama) | Cocok |
|:-|:-:|:-:|:-:|
| Diverifikasi | 29 | 29 (3 halaman) | Ya |
| Ditolak | 4 | 4 | Ya |
| Kedaluwarsa | 1 | 1 | Ya |
| Ditinjau | 0 | 0 | Ya |
| Dibuka | 0 | 0 | Ya |

| Dashboard difilter mesin | List sesi status Ditolak, mesin sama |
|:-:|:-:|
| ![Dashboard filter](docs/screenshots/05-uji/dashboard-01-filter-mesin.jpg) | ![List filter sama](docs/screenshots/05-uji/dashboard-02-list-sesi-filter-sama.jpg) |

Dashboard juga memperbarui diri sendiri: setoran Nadia dan Bima pada Skenario 1 langsung menambah angka sesi hari ini tanpa memuat ulang halaman.

## 12. Tangkapan layar

Semua gambar ada di folder [`docs/screenshots`](docs/screenshots), dikelompokkan per peran.

### Umum

| Landing (desktop) | Landing (HP) | Masuk |
|:-:|:-:|:-:|
| ![](docs/screenshots/01-umum/01-landing.jpg) | ![](docs/screenshots/01-umum/02-landing-mobile.jpg) | ![](docs/screenshots/01-umum/03-login.jpg) |

### Nasabah

| Beranda | Beranda (HP) | Pilih mesin |
|:-:|:-:|:-:|
| ![](docs/screenshots/02-nasabah/01-beranda.jpg) | ![](docs/screenshots/02-nasabah/02-beranda-mobile.jpg) | ![](docs/screenshots/02-nasabah/03-setor-pilih-mesin.jpg) |
| **Sesi setor live** | **Hasil diverifikasi** | **Hasil masuk tinjauan** |
| ![](docs/screenshots/02-nasabah/04-sesi-setor-live.jpg) | ![](docs/screenshots/02-nasabah/05-sesi-hasil-diverifikasi.jpg) | ![](docs/screenshots/02-nasabah/06-sesi-hasil-ditinjau.jpg) |
| **Riwayat sesi** | **Mutasi poin** | **Katalog voucher** |
| ![](docs/screenshots/02-nasabah/07-riwayat-sesi.jpg) | ![](docs/screenshots/02-nasabah/08-riwayat-mutasi-poin.jpg) | ![](docs/screenshots/02-nasabah/09-voucher-katalog.jpg) |
| **Konfirmasi tukar** | **Voucher saya** | **Badge dan merchandise** |
| ![](docs/screenshots/02-nasabah/10-voucher-konfirmasi-tukar.jpg) | ![](docs/screenshots/02-nasabah/11-voucher-saya.jpg) | ![](docs/screenshots/02-nasabah/12-badge-merch.jpg) |

### Kasir kantin

| Periksa kode | Kode dipakai |
|:-:|:-:|
| ![](docs/screenshots/03-kasir/01-periksa-kode.jpg) | ![](docs/screenshots/03-kasir/02-kode-dipakai.jpg) |

### Admin

| Dashboard | Dashboard (HP) | Antrean tinjauan |
|:-:|:-:|:-:|
| ![](docs/screenshots/04-admin/01-dashboard.jpg) | ![](docs/screenshots/04-admin/02-dashboard-mobile.jpg) | ![](docs/screenshots/04-admin/03-antrean-tinjauan.jpg) |
| **Detail sesi ditinjau** | **Detail sesi disetujui** | **List sesi** |
| ![](docs/screenshots/04-admin/04-detail-sesi-ditinjau.jpg) | ![](docs/screenshots/04-admin/05-detail-sesi-disetujui.jpg) | ![](docs/screenshots/04-admin/06-list-sesi.jpg) |
| **Mesin dan wadah** | **Jenis sampah** | **Tenant dan voucher** |
| ![](docs/screenshots/04-admin/07-mesin-wadah.jpg) | ![](docs/screenshots/04-admin/08-jenis-sampah.jpg) | ![](docs/screenshots/04-admin/09-tenant-voucher.jpg) |
| **Badge dan merchandise** | **Klaim merchandise** | |
| ![](docs/screenshots/04-admin/10-badge-merch.jpg) | ![](docs/screenshots/04-admin/11-klaim-merch.jpg) | |

## 13. Pemenuhan ketentuan

| Ketentuan | Bagian di README |
|:-|:-|
| Proses bisnis: pengguna, masalah, hasil, minimal 4 status, percabangan, tindakan per status | [Analisis](#3-analisis-singkat), [Proses bisnis](#4-proses-bisnis) |
| PostgreSQL dan Prisma, minimal 4 tabel, induk detail, many-to-many, ERD, migrasi, seed | [Database dan ERD](#5-database-dan-erd) |
| Batasi status, periksa batas dari data, cegah aksi ganda, transaksi dengan log dan rollback | [Aturan bisnis dan transaksi](#6-aturan-bisnis-dan-transaksi) |
| CRUD Express, list dengan pencarian, filter, urutan, pagination, dropdown dari backend | [API Express](#7-api-express) |
| React Router, Tailwind, list, detail, form, dashboard, komponen, props, useState, useEffect, Fetch, state memuat, kosong, error, validasi | [Frontend React](#8-frontend-react) |
| Dashboard per status atau kategori, diperbarui otomatis | [Dashboard monitoring](#9-dashboard-monitoring) |
| README: analisis, ERD, cara menjalankan, kontribusi, tangkapan layar | Seluruh dokumen ini |
| Bukti alur berhasil, kasus positif dan negatif, dashboard sesuai data | [Skenario uji dan bukti](#11-skenario-uji-dan-bukti) |

## 14. Struktur folder

```text
setorin/
  backend/
    prisma/            schema.prisma, migrations/, seed.ts
    scripts/           kirim-item.ts
    src/
      app.ts           pendaftaran router dan error handler
      index.ts         menjalankan server dan sweeper
      config/          aturan bisnis dan transisi status
      lib/             prisma, validasi, CRUD generik, query
      middleware/      auth JWT dan role
      routes/          endpoint per modul
      services/        logika sesi, voucher, badge, merch, log
    .env.example
  frontend/
    public/assets/     ilustrasi, badge, merchandise, mesin
    src/
      components/      UI kit, ResourcePage, LogTimeline, QrCode
      hooks/           useApi, useAuth, useQueryState, useToast
      layouts/         layout nasabah, kasir, admin, Guard
      lib/             api, tipe, format, konstanta
      pages/           Landing, Login, nasabah/, tenant/, admin/
  docs/
    ERD-SetorIn.png, ERD-SetorIn.drawio, alur-status-sesi.png
    SetorIn.postman_collection.json
    screenshots/       01-umum, 02-nasabah, 03-kasir, 04-admin, 05-uji
```
