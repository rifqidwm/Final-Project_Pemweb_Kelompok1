# SetorIn · Bank Sampah Pintar Kampus ITS

Final Project Pemrograman Web (ET234305). SetorIn menghubungkan mesin setor sampah berbasis IoT di kampus ITS dengan web: nasabah (mahasiswa, dosen, tendik) scan QR di mesin, memasukkan sampah daur ulang, lalu poinnya ditukar jadi **voucher diskon di mitra kantin** dan **badge yang membuka merchandise ITS**.

> **Catatan IoT:** mesin hanya konsep. Di halaman sesi setor (`/app/sesi/:id`) ada panel **Simulasi Mesin IoT**: pilih jenis sampah, berat, hasil deteksi (yakin tinggi / ragu-ragu), lalu tekan *Simulasikan Sampah Masuk*. Panel ini memanggil `POST /api/sesi/:id/simulasi-item` (JWT pemilik sesi) yang memakai logika yang sama dengan endpoint mesin. Item juga bisa dikirim seperti mesin sungguhan lewat **Postman** (`docs/SetorIn.postman_collection.json`, folder 3) atau **CLI** `npm run kirim-item`.

**Stack:** seluruh kode ditulis dalam **TypeScript** (mode `strict`).

| Bagian | Teknologi |
|---|---|
| Backend | **Express 5** + TypeScript, Prisma 7 (`@prisma/adapter-pg`), PostgreSQL lokal atau **Neon**, zod, JWT, bcrypt. Dev pakai `tsx watch`, build pakai `tsc` ke `dist/` |
| Frontend | **React 19** + TypeScript (`.tsx`), Vite 7, React Router 7, Tailwind CSS 4. Build menjalankan `tsc --noEmit` lalu `vite build` |

![Landing](docs/screenshots/01-landing.jpg)

---

## 1. Analisis singkat

| | |
|---|---|
| **Masalah** | Sampah botol, plastik, kardus, kertas, dan kaleng di kampus bercampur dan berakhir di TPS. Warga kampus tidak punya insentif untuk memilah. Program bank sampah manual butuh petugas timbang dan pencatatan kertas. |
| **Solusi** | Mesin setor di titik kampus (Lobi DTI, Perpustakaan Pusat, Kantin Pusat). Mesin mendeteksi jenis dan berat, web mencatat sesi, menghitung poin, dan mengatur penukaran voucher serta klaim merchandise. |
| **Aktor** | **Nasabah** (setor, tukar voucher, klaim merch), **Tenant kantin** (validasi kode voucher), **Admin pengelola** (tinjau sesi, kelola mesin dan master data, pantau dashboard), **Mesin IoT** (kirim item lewat API key). |
| **Mitra kantin** | Kantin Pusat ITS, Kantin Biologi ITS, Kantin Teknik Fisika ITS, Kantin Teknik Mesin ITS. |

### Pemenuhan brief

| Ketentuan | Implementasi |
|---|---|
| Proses bisnis ≥ 4 status + percabangan + aksi per status | `SesiSetor`: DIBUKA, DITINJAU, DIVERIFIKASI, DITOLAK, KEDALUWARSA. Percabangan saat tutup sesi (lihat bagian 2). Proses pendukung: `KodeVoucher` (AKTIF, DIPAKAI, KEDALUWARSA) dan `KlaimMerch` (DIAJUKAN, SIAP_DIAMBIL, DIAMBIL, DITOLAK). |
| PostgreSQL + Prisma, ≥ 4 tabel | 16 tabel, Prisma 7 + `@prisma/adapter-pg`. |
| Relasi parent-detail | `SesiSetor` → `ItemTerdeteksi` (cascade). |
| Many-to-many + junction | `Mesin` ↔ `JenisSampah` lewat `Wadah` (berisi kapasitas dan isi). `User` ↔ `Badge` lewat `UserBadge`. |
| ERD, migration, seed | Bagian 3, `backend/prisma/migrations`, `backend/prisma/seed.ts`. |
| Aturan backend | BR-01 s.d. BR-12 (bagian 4): transisi status dibatasi, batas harian dicek dari data, double action dicegah dengan `updateMany` bersyarat + isolasi `Serializable`. |
| Transaksi DB multi-record + log + rollback | T1 s.d. T4 (bagian 5), semua lewat `prisma.$transaction`. |
| Express API CRUD + list dengan search, filter, sort, pagination | `GET /api/sesi` (q, status, mesinId, jenisId, dari, sampai, sort, order, page, limit). CRUD mesin, jenis sampah, tenant, voucher, badge, merchandise. |
| Dropdown dari backend | `GET /api/opsi` (departemen, jenis, mesin, tenant, badge, status, tipe syarat, kategori, opsi sort). |
| React Router + Tailwind | React 19 + TypeScript, React Router 7, Tailwind 4. |
| Halaman list, detail (URL param), form, dashboard | `/admin/sesi`, `/admin/sesi/:id`, `/app/sesi/:id`, form login/daftar/CRUD/tolak sesi, `/admin`. |
| Komponen, props, useState, useEffect, Fetch API | `src/components/ui.tsx` (props bertipe), hook generik `useApi<T>` (Fetch + AbortController + polling), tipe respons API di `src/lib/types.ts`. |
| State loading, empty, error, validasi API | `ListSkeleton`, `EmptyState` (maskot), `ErrorState` (tombol Coba Lagi), error per field dari respons `{ message, errors }`. |
| Dashboard per kategori/status, auto refresh | `/admin` polling 10 detik, filter tanggal dan mesin. Angka per status = jumlah di list sesi dengan filter yang sama (klik status membuka list terfilter). |

---

## 2. Proses bisnis

```mermaid
stateDiagram-v2
    [*] --> DIBUKA: Nasabah scan QR, mesin & user bebas
    DIBUKA --> DIVERIFIKASI: Tutup, semua item lolos ambang & batas harian
    DIBUKA --> DITINJAU: Tutup, ada item keyakinan rendah (BR-03) atau lewat batas harian (BR-04)
    DIBUKA --> KEDALUWARSA: Tutup tanpa item / auto close 2 menit tanpa item
    DITINJAU --> DIVERIFIKASI: Admin setujui (poin dikredit)
    DITINJAU --> DITOLAK: Admin tolak (alasan wajib)
    DIVERIFIKASI --> [*]
    DITOLAK --> [*]
    KEDALUWARSA --> [*]
```

| Status | Aksi yang diizinkan | Oleh |
|---|---|---|
| DIBUKA | Mesin kirim item, nasabah tutup sesi, sistem auto close (2 menit idle) | Mesin, Nasabah, Sistem |
| DITINJAU | Setujui, Tolak dengan alasan | Admin |
| DIVERIFIKASI | Tidak ada (final). Poin masuk saldo, badge dievaluasi | |
| DITOLAK | Tidak ada (final) | |
| KEDALUWARSA | Tidak ada (final) | |

**Kode voucher:** AKTIF → DIPAKAI (kasir tenant pemilik) atau AKTIF → KEDALUWARSA (sweeper, kuota dikembalikan, poin tidak).
**Klaim merch:** DIAJUKAN → SIAP_DIAMBIL → DIAMBIL, atau DIAJUKAN → DITOLAK (stok dikembalikan, boleh klaim ulang).

---

## 3. ERD

```mermaid
erDiagram
    Departemen ||--o{ User : memiliki
    Tenant ||--o| User : "akun kasir"
    User ||--o{ SesiSetor : membuka
    Mesin ||--o{ SesiSetor : dipakai
    SesiSetor ||--o{ ItemTerdeteksi : "detail"
    JenisSampah ||--o{ ItemTerdeteksi : jenis
    Mesin ||--o{ Wadah : punya
    JenisSampah ||--o{ Wadah : "junction M:N"
    User ||--o{ MutasiPoin : saldo
    SesiSetor ||--o{ MutasiPoin : kredit
    KodeVoucher ||--o| MutasiPoin : debit
    Tenant ||--o{ Voucher : menerbitkan
    Voucher ||--o{ KodeVoucher : ditukar
    User ||--o{ KodeVoucher : memiliki
    User ||--o{ UserBadge : meraih
    Badge ||--o{ UserBadge : "junction M:N"
    JenisSampah |o--o{ Badge : syarat
    Badge ||--o{ Merchandise : membuka
    User ||--o{ KlaimMerch : mengajukan
    Merchandise ||--o{ KlaimMerch : diklaim
    User |o--o{ LogStatus : pelaku

    User { int id PK string email UK Role role int saldoPoin int departemenId FK int tenantId FK,UK }
    Mesin { int id PK string kode UK StatusMesin status string apiKeyHash }
    JenisSampah { int id PK string kode UK int poinPerItem float minConfidence bool aktif }
    Wadah { int id PK int mesinId FK int jenisSampahId FK int terisiGram int kapasitasGram }
    SesiSetor { int id PK string kode UK StatusSesi status int totalItem int totalGram int totalPoin string alasanTinjauan string alasanTolak datetime itemTerakhir }
    ItemTerdeteksi { int id PK int sesiId FK int jenisSampahId FK int beratGram float confidence int poinSaatItu }
    MutasiPoin { int id PK TipeMutasi tipe int jumlah int saldoSetelah int sesiId FK int kodeVoucherId FK,UK }
    Tenant { int id PK string nama UK bool aktif }
    Voucher { int id PK int tenantId FK int biayaPoin int kuota datetime berlakuSampai bool aktif }
    KodeVoucher { int id PK string kode UK StatusKode status datetime kedaluwarsaPada }
    Badge { int id PK string kode UK TipeSyarat tipeSyarat int nilaiSyarat }
    UserBadge { int userId PK,FK int badgeId PK,FK datetime diraihPada }
    Merchandise { int id PK int badgeId FK int stok }
    KlaimMerch { int id PK int userId FK int merchandiseId FK StatusKlaim status }
    LogStatus { int id PK string entitas int entitasId string dari string ke string catatan }
    Departemen { int id PK string nama UK string fakultas }
```

---

## 4. Aturan bisnis di backend

| Kode | Aturan | Respons gagal |
|---|---|---|
| BR-01 | Transisi status hanya sesuai tabel di atas | 409 |
| BR-02 | Satu sesi DIBUKA per nasabah dan per mesin | 409 "Mesin sedang dipakai" |
| BR-03 | Item dengan `confidence < minConfidence` jenisnya membuat sesi masuk DITINJAU | |
| BR-04 | Batas harian 50 item atau 500 poin (dihitung dari sesi terverifikasi hari ini, zona WIB) → DITINJAU | |
| BR-05 | Wadah penuh menolak item, mesin berubah PENUH | 422 |
| BR-06 | Poin per item dikunci di `poinSaatItu`, perubahan harga jenis tidak mengubah riwayat | |
| BR-07 | Tukar voucher: saldo cukup, kuota > 0, voucher aktif dan dalam masa berlaku, maksimal 1 kode AKTIF per voucher per nasabah | 409 / 422 |
| BR-08 | Kode dipakai sekali, sebelum kedaluwarsa, hanya oleh tenant pemilik voucher | 403 / 409 |
| BR-09 | Kode kedaluwarsa mengembalikan kuota, poin tidak kembali | |
| BR-10 | Badge diberikan sekali (`@@id([userId, badgeId])`) | |
| BR-11 | Klaim merch butuh badge, belum pernah klaim aktif, stok tersedia | 403 / 409 |
| BR-12 | Tolak sesi dan tolak klaim wajib menyertakan alasan | 400 |
| Lain | Hapus data yang sudah dipakai transaksi ditolak (jenis, mesin, tenant, voucher, badge, merch). Kapasitas wadah 1.000 s.d. 200.000 g. Email daftar wajib domain ITS. | 409 / 400 |

Format error konsisten: `{ "message": "...", "errors": { "field": "pesan" } }`.

---

## 5. Transaksi database

| Kode | Aksi | Record yang berubah dalam satu transaksi |
|---|---|---|
| T1 | Tutup sesi `POST /api/sesi/:id/tutup` (juga auto close) | `SesiSetor` (klaim atomik `updateMany where status=DIBUKA`), `User.saldoPoin`, `MutasiPoin` MASUK, `UserBadge` baru, `LogStatus` |
| T2 | Setujui sesi `POST /api/sesi/:id/setujui` | `SesiSetor`, `User.saldoPoin`, `MutasiPoin`, `UserBadge`, `LogStatus` |
| T3 | Tukar voucher `POST /api/voucher/:id/tukar` (Serializable) | `Voucher.kuota` (decrement bersyarat `kuota > 0`), `User.saldoPoin` (decrement bersyarat `saldo >= biaya`), `KodeVoucher`, `MutasiPoin` KELUAR, `LogStatus` |
| T4 | Pakai kode `POST /api/kode-voucher/pakai` | `KodeVoucher` (bersyarat AKTIF dan belum lewat), `LogStatus` |
| Lain | Terima item mesin, kosongkan wadah, klaim merch, ubah status klaim, sweeper kedaluwarsa | beberapa tabel + log |

**Rollback:** setiap pengecekan yang gagal melempar error di dalam `$transaction`, sehingga semua perubahan sebelumnya dibatalkan. Contoh: di T3 kuota sudah dikurangi, lalu saldo ternyata kurang → error 422 dan kuota kembali seperti semula (uji UT-07).

---

## 6. Endpoint utama

| Method | Endpoint | Role |
|---|---|---|
| POST | `/api/auth/login`, `/api/auth/register` · GET `/api/auth/me` | publik / login |
| GET | `/api/opsi` (dropdown), `/api/opsi/statistik` (landing) | publik |
| GET/POST | `/api/sesi` (list dengan search, filter, sort, pagination / buka sesi) | nasabah, admin |
| GET | `/api/sesi/aktif`, `/api/sesi/:id` | nasabah, admin |
| POST | `/api/sesi/:id/tutup`, `/setujui`, `/tolak` | nasabah / admin |
| POST | `/api/mesin/:kode/item` (header `X-API-Key`) · GET `/api/mesin/:kode/sesi-aktif` | mesin IoT |
| CRUD | `/api/mesin` (+ `/:id/kosongkan`, `/:id/api-key`), `/api/jenis-sampah`, `/api/tenant`, `/api/admin/voucher`, `/api/badge`, `/api/admin/merch` | admin (GET sebagian untuk login) |
| GET/POST | `/api/voucher`, `/api/voucher/:id/tukar`, `/api/kode-voucher/saya` | nasabah |
| GET/POST | `/api/kode-voucher/cek/:kode`, `/api/kode-voucher/pakai`, `/api/tenant/riwayat` | tenant |
| GET | `/api/poin/mutasi`, `/api/badge/progres`, `/api/me/ringkasan` | nasabah |
| GET/POST/PATCH | `/api/merch`, `/api/merch/:id/klaim`, `/api/klaim-merch`, `/api/klaim-merch/:id` | nasabah / admin |
| GET | `/api/dashboard/ringkasan` (filter sama dengan list sesi), `/api/log` | admin |

---

## 7. Cara menjalankan

**Prasyarat:** Node.js 20+, PostgreSQL 14+ lokal **atau** database Neon.

### Backend (Express + TypeScript)

```bash
cd backend
cp .env.example .env          # isi DATABASE_URL (lokal atau Neon) dan JWT_SECRET
npm install                   # otomatis menjalankan prisma generate
npm run db:deploy             # menerapkan migration
npm run db:seed               # data demo (tsx prisma/seed.ts)
npm run dev                   # tsx watch src/index.ts → http://localhost:4000
```

| Script | Fungsi |
|---|---|
| `npm run typecheck` | cek tipe seluruh kode (`tsc --noEmit`) |
| `npm run build` lalu `npm start` | compile ke `dist/` lalu jalankan `node dist/index.js` |
| `npm run db:seed` | reset dan isi ulang data demo |

**Neon:** salin connection string dari dashboard Neon ke `DATABASE_URL`, pastikan ada `?sslmode=require`, lalu jalankan `npm run db:deploy && npm run db:seed`.

### Frontend (React + TypeScript)

```bash
cd frontend
npm install
npm run dev                   # http://localhost:5173, /api diproxy ke :4000
npm run build                 # tsc --noEmit + vite build, set VITE_API_URL jika backend beda domain
```

### Akun demo (password semua: `setorin123`)

| Role | Email |
|---|---|
| Nasabah | `dinda@student.its.ac.id` (saldo besar, 3 badge), `raka@student.its.ac.id`, `yoga@student.its.ac.id` (saldo 0) |
| Admin | `admin@its.ac.id` |
| Kasir | `kasir.pusat@its.ac.id`, `kasir.biologi@its.ac.id`, `kasir.tf@its.ac.id`, `kasir.mesin@its.ac.id` |

### Mengirim item dari "mesin" (pengganti simulator)

API key demo: `sk_demo_dti01`, `sk_demo_pus02`, `sk_demo_knt03`, `sk_demo_scc04`.

```bash
# argumen: kodeMesin jenisKode beratGram confidence jumlah
npm run kirim-item -- MSN-DTI-01 BOTOL 27 0.94 3
npm run kirim-item -- MSN-DTI-01 KALENG 15 0.52 1    # keyakinan rendah → sesi masuk tinjauan
```

Atau import `docs/SetorIn.postman_collection.json` ke Postman, jalankan folder 1 (simpan token otomatis) lalu folder 3.

---

## 8. Skenario uji

Alur demo lengkap: login Dinda → `/app/setor` pilih MSN-DTI-01 → Mulai Setor → kirim item via CLI → item muncul live → Selesai Setor → poin dan badge → tukar voucher → login kasir Kantin Pusat → pakai kode → login admin → dashboard ikut berubah.

| ID | Skenario | Langkah | Hasil yang diharapkan |
|---|---|---|---|
| UT-01 | ✅ Setor normal | Buka sesi, kirim 3 BOTOL conf 0.94 + 1 KALENG 0.91, tutup | DIVERIFIKASI, +42 poin, mutasi MASUK, log 2 baris |
| UT-02 | ✅ Masuk tinjauan | Kirim item conf 0.52, tutup | DITINJAU, alasan BR-03 tampil, poin belum masuk |
| UT-03 | ✅ Admin setujui | `/admin/tinjauan` → detail → Setujui | DIVERIFIKASI, saldo nasabah bertambah, antrean berkurang |
| UT-04 | ❌ Tolak tanpa alasan | Klik Tolak Sesi dengan textarea kosong | 400, pesan di bawah field |
| UT-05 | ❌ Mesin dipakai | Nasabah lain buka sesi di mesin yang sama | 409 "Mesin sedang dipakai" |
| UT-06 | ❌ Item ke wadah tidak ada / key salah | `kirim-item MSN-DTI-01 KARDUS` / header salah | 422 / 401 |
| UT-07 | ❌ Poin kurang (rollback) | Login Yoga, tukar voucher | 422, kuota voucher tidak berubah |
| UT-08 | ✅ Tukar dan pakai voucher | Dinda tukar Es Teh, kasir pusat pakai kode | Kode DIPAKAI, saldo berkurang, riwayat kasir bertambah |
| UT-09 | ❌ Kode di tenant lain / dipakai ulang | Kasir Biologi pakai kode Kantin Pusat, lalu pakai ulang | 403 / 409 |
| UT-10 | ❌ Double submit | Kirim 5 request tukar bersamaan | Hanya 1 berhasil, sisanya 409 |
| UT-11 | ✅ Auto close | Buka sesi, kirim item, diamkan 2 menit | Sesi ditutup sistem, log "Ditutup otomatis" |
| UT-12 | ✅ Dashboard cocok | Filter dashboard per mesin, klik status Ditolak | List sesi terbuka dengan filter sama, total sama dengan angka dashboard |
| UT-13 | ❌ Validasi form CRUD | Tambah mesin kapasitas 500 g, jenis kode duplikat, voucher tanggal terbalik | Error per field dari API |
| UT-14 | ✅ Klaim merch | Dinda klaim merch dari badge yang dimiliki, admin Siapkan → Diambil | Stok berkurang, status berubah, tampil di halaman badge |

---

## 9. Kontribusi anggota

| Nama | NRP | Kontribusi |
|---|---|---|
| Rifqi Dwi Muslim | 5027251077 | *(isi)* |
| *(anggota 2)* | | *(isi)* |
| *(anggota 3)* | | *(isi)* |
| *(anggota 4)* | | *(isi)* |

---

## 10. Screenshot

| | |
|---|---|
| Beranda nasabah (desktop) ![](docs/screenshots/03-beranda-desktop.jpg) | Beranda nasabah (mobile) ![](docs/screenshots/04-beranda-mobile.jpg) |
| Sesi live dari mesin ![](docs/screenshots/06-sesi-live-d.jpg) | Hasil terverifikasi + badge baru ![](docs/screenshots/07-sesi-hasil-m.jpg) |
| Riwayat + detail ![](docs/screenshots/08-riwayat.jpg) | Voucher saya (QR) ![](docs/screenshots/10-voucher-saya.jpg) |
| Badge & merch ![](docs/screenshots/11-badge-merch.jpg) | Validasi kasir ![](docs/screenshots/13-kasir-validasi.jpg) |
| Dashboard admin ![](docs/screenshots/14-admin-dashboard.jpg) | List sesi admin ![](docs/screenshots/15-admin-sesi.jpg) |
| Detail tinjauan ![](docs/screenshots/17-admin-detail-tinjauan.jpg) | Mesin & wadah ![](docs/screenshots/18-admin-mesin.jpg) |

Semua screenshot ada di `docs/screenshots/`.

---

## 11. Struktur folder

```
setorin/
├── backend/                (Express 5 + TypeScript)
│   ├── prisma/ (schema.prisma, migrations/, seed.ts)
│   ├── scripts/kirim-item.ts
│   ├── src/ (app.ts, index.ts, config/, lib/, middleware/, routes/, services/)
│   └── tsconfig.json, tsconfig.build.json, prisma.config.ts
├── frontend/               (React 19 + TypeScript + Vite)
│   ├── public/assets/ (aset ilustrasi, badge, merch, mesin, sama untuk mobile dan desktop)
│   └── src/ (components/, hooks/, layouts/, lib/types.ts, pages/nasabah|admin|tenant, *.tsx)
└── docs/ (screenshots/, SetorIn.postman_collection.json)
```
