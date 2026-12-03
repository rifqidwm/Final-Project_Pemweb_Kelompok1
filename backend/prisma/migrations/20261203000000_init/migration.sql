-- CreateEnum
CREATE TYPE "Role" AS ENUM ('NASABAH', 'TENANT', 'ADMIN');

-- CreateEnum
CREATE TYPE "StatusMesin" AS ENUM ('AKTIF', 'PENUH', 'NONAKTIF');

-- CreateEnum
CREATE TYPE "StatusSesi" AS ENUM ('DIBUKA', 'DITINJAU', 'DIVERIFIKASI', 'DITOLAK', 'KEDALUWARSA');

-- CreateEnum
CREATE TYPE "TipeMutasi" AS ENUM ('MASUK', 'KELUAR');

-- CreateEnum
CREATE TYPE "StatusKode" AS ENUM ('AKTIF', 'DIPAKAI', 'KEDALUWARSA');

-- CreateEnum
CREATE TYPE "TipeSyarat" AS ENUM ('TOTAL_ITEM_JENIS', 'TOTAL_GRAM_JENIS', 'TOTAL_ITEM', 'MINGGU_AKTIF', 'HARI_BERTURUT');

-- CreateEnum
CREATE TYPE "StatusKlaim" AS ENUM ('DIAJUKAN', 'SIAP_DIAMBIL', 'DIAMBIL', 'DITOLAK');

-- CreateTable
CREATE TABLE "Departemen" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,
    "fakultas" TEXT NOT NULL,

    CONSTRAINT "Departemen_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "User" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,
    "email" TEXT NOT NULL,
    "passwordHash" TEXT NOT NULL,
    "role" "Role" NOT NULL DEFAULT 'NASABAH',
    "nrpNip" TEXT,
    "saldoPoin" INTEGER NOT NULL DEFAULT 0,
    "departemenId" INTEGER,
    "tenantId" INTEGER,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "User_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "JenisSampah" (
    "id" SERIAL NOT NULL,
    "kode" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "kategori" TEXT NOT NULL,
    "poinPerItem" INTEGER NOT NULL,
    "minConfidence" DOUBLE PRECISION NOT NULL DEFAULT 0.7,
    "aktif" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "JenisSampah_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Mesin" (
    "id" SERIAL NOT NULL,
    "kode" TEXT NOT NULL,
    "lokasi" TEXT NOT NULL,
    "status" "StatusMesin" NOT NULL DEFAULT 'AKTIF',
    "apiKeyHash" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "Mesin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Wadah" (
    "id" SERIAL NOT NULL,
    "mesinId" INTEGER NOT NULL,
    "jenisSampahId" INTEGER NOT NULL,
    "terisiGram" INTEGER NOT NULL DEFAULT 0,
    "kapasitasGram" INTEGER NOT NULL,

    CONSTRAINT "Wadah_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "SesiSetor" (
    "id" SERIAL NOT NULL,
    "kode" TEXT NOT NULL,
    "userId" INTEGER NOT NULL,
    "mesinId" INTEGER NOT NULL,
    "status" "StatusSesi" NOT NULL DEFAULT 'DIBUKA',
    "totalItem" INTEGER NOT NULL DEFAULT 0,
    "totalGram" INTEGER NOT NULL DEFAULT 0,
    "totalPoin" INTEGER NOT NULL DEFAULT 0,
    "alasanTinjauan" TEXT,
    "alasanTolak" TEXT,
    "dibukaPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "itemTerakhir" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "ditutupPada" TIMESTAMP(3),

    CONSTRAINT "SesiSetor_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ItemTerdeteksi" (
    "id" SERIAL NOT NULL,
    "sesiId" INTEGER NOT NULL,
    "jenisSampahId" INTEGER NOT NULL,
    "beratGram" INTEGER NOT NULL,
    "confidence" DOUBLE PRECISION NOT NULL,
    "poinSaatItu" INTEGER NOT NULL,
    "dibuatPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ItemTerdeteksi_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "MutasiPoin" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "tipe" "TipeMutasi" NOT NULL,
    "jumlah" INTEGER NOT NULL,
    "saldoSetelah" INTEGER NOT NULL,
    "keterangan" TEXT NOT NULL,
    "sesiId" INTEGER,
    "kodeVoucherId" INTEGER,
    "dibuatPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MutasiPoin_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Tenant" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,
    "lokasi" TEXT NOT NULL,
    "aktif" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Tenant_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Voucher" (
    "id" SERIAL NOT NULL,
    "tenantId" INTEGER NOT NULL,
    "nama" TEXT NOT NULL,
    "nilaiDiskon" TEXT NOT NULL,
    "biayaPoin" INTEGER NOT NULL,
    "kuota" INTEGER NOT NULL,
    "berlakuMulai" TIMESTAMP(3) NOT NULL,
    "berlakuSampai" TIMESTAMP(3) NOT NULL,
    "aktif" BOOLEAN NOT NULL DEFAULT true,

    CONSTRAINT "Voucher_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KodeVoucher" (
    "id" SERIAL NOT NULL,
    "voucherId" INTEGER NOT NULL,
    "userId" INTEGER NOT NULL,
    "kode" TEXT NOT NULL,
    "status" "StatusKode" NOT NULL DEFAULT 'AKTIF',
    "kedaluwarsaPada" TIMESTAMP(3) NOT NULL,
    "dipakaiPada" TIMESTAMP(3),
    "dibuatPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KodeVoucher_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Badge" (
    "id" SERIAL NOT NULL,
    "kode" TEXT NOT NULL,
    "nama" TEXT NOT NULL,
    "deskripsi" TEXT NOT NULL,
    "gambar" TEXT NOT NULL,
    "tipeSyarat" "TipeSyarat" NOT NULL,
    "jenisSampahId" INTEGER,
    "nilaiSyarat" INTEGER NOT NULL,

    CONSTRAINT "Badge_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "UserBadge" (
    "userId" INTEGER NOT NULL,
    "badgeId" INTEGER NOT NULL,
    "diraihPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "UserBadge_pkey" PRIMARY KEY ("userId","badgeId")
);

-- CreateTable
CREATE TABLE "Merchandise" (
    "id" SERIAL NOT NULL,
    "nama" TEXT NOT NULL,
    "gambar" TEXT NOT NULL,
    "stok" INTEGER NOT NULL,
    "badgeId" INTEGER NOT NULL,

    CONSTRAINT "Merchandise_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "KlaimMerch" (
    "id" SERIAL NOT NULL,
    "userId" INTEGER NOT NULL,
    "merchandiseId" INTEGER NOT NULL,
    "status" "StatusKlaim" NOT NULL DEFAULT 'DIAJUKAN',
    "catatan" TEXT,
    "dibuatPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "KlaimMerch_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LogStatus" (
    "id" SERIAL NOT NULL,
    "entitas" TEXT NOT NULL,
    "entitasId" INTEGER NOT NULL,
    "dari" TEXT,
    "ke" TEXT NOT NULL,
    "catatan" TEXT,
    "olehUserId" INTEGER,
    "dibuatPada" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LogStatus_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "Departemen_nama_key" ON "Departemen"("nama");

-- CreateIndex
CREATE UNIQUE INDEX "User_email_key" ON "User"("email");

-- CreateIndex
CREATE UNIQUE INDEX "User_tenantId_key" ON "User"("tenantId");

-- CreateIndex
CREATE UNIQUE INDEX "JenisSampah_kode_key" ON "JenisSampah"("kode");

-- CreateIndex
CREATE UNIQUE INDEX "Mesin_kode_key" ON "Mesin"("kode");

-- CreateIndex
CREATE UNIQUE INDEX "Wadah_mesinId_jenisSampahId_key" ON "Wadah"("mesinId", "jenisSampahId");

-- CreateIndex
CREATE UNIQUE INDEX "SesiSetor_kode_key" ON "SesiSetor"("kode");

-- CreateIndex
CREATE INDEX "SesiSetor_status_idx" ON "SesiSetor"("status");

-- CreateIndex
CREATE INDEX "SesiSetor_userId_idx" ON "SesiSetor"("userId");

-- CreateIndex
CREATE INDEX "SesiSetor_mesinId_idx" ON "SesiSetor"("mesinId");

-- CreateIndex
CREATE INDEX "SesiSetor_dibukaPada_idx" ON "SesiSetor"("dibukaPada");

-- CreateIndex
CREATE INDEX "ItemTerdeteksi_sesiId_idx" ON "ItemTerdeteksi"("sesiId");

-- CreateIndex
CREATE UNIQUE INDEX "MutasiPoin_kodeVoucherId_key" ON "MutasiPoin"("kodeVoucherId");

-- CreateIndex
CREATE INDEX "MutasiPoin_userId_idx" ON "MutasiPoin"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Tenant_nama_key" ON "Tenant"("nama");

-- CreateIndex
CREATE UNIQUE INDEX "KodeVoucher_kode_key" ON "KodeVoucher"("kode");

-- CreateIndex
CREATE INDEX "KodeVoucher_userId_idx" ON "KodeVoucher"("userId");

-- CreateIndex
CREATE UNIQUE INDEX "Badge_kode_key" ON "Badge"("kode");

-- CreateIndex
CREATE UNIQUE INDEX "KlaimMerch_userId_merchandiseId_key" ON "KlaimMerch"("userId", "merchandiseId");

-- CreateIndex
CREATE INDEX "LogStatus_entitas_entitasId_idx" ON "LogStatus"("entitas", "entitasId");

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_departemenId_fkey" FOREIGN KEY ("departemenId") REFERENCES "Departemen"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "User" ADD CONSTRAINT "User_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Wadah" ADD CONSTRAINT "Wadah_mesinId_fkey" FOREIGN KEY ("mesinId") REFERENCES "Mesin"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Wadah" ADD CONSTRAINT "Wadah_jenisSampahId_fkey" FOREIGN KEY ("jenisSampahId") REFERENCES "JenisSampah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SesiSetor" ADD CONSTRAINT "SesiSetor_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "SesiSetor" ADD CONSTRAINT "SesiSetor_mesinId_fkey" FOREIGN KEY ("mesinId") REFERENCES "Mesin"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItemTerdeteksi" ADD CONSTRAINT "ItemTerdeteksi_sesiId_fkey" FOREIGN KEY ("sesiId") REFERENCES "SesiSetor"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ItemTerdeteksi" ADD CONSTRAINT "ItemTerdeteksi_jenisSampahId_fkey" FOREIGN KEY ("jenisSampahId") REFERENCES "JenisSampah"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MutasiPoin" ADD CONSTRAINT "MutasiPoin_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MutasiPoin" ADD CONSTRAINT "MutasiPoin_sesiId_fkey" FOREIGN KEY ("sesiId") REFERENCES "SesiSetor"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "MutasiPoin" ADD CONSTRAINT "MutasiPoin_kodeVoucherId_fkey" FOREIGN KEY ("kodeVoucherId") REFERENCES "KodeVoucher"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Voucher" ADD CONSTRAINT "Voucher_tenantId_fkey" FOREIGN KEY ("tenantId") REFERENCES "Tenant"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KodeVoucher" ADD CONSTRAINT "KodeVoucher_voucherId_fkey" FOREIGN KEY ("voucherId") REFERENCES "Voucher"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KodeVoucher" ADD CONSTRAINT "KodeVoucher_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Badge" ADD CONSTRAINT "Badge_jenisSampahId_fkey" FOREIGN KEY ("jenisSampahId") REFERENCES "JenisSampah"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserBadge" ADD CONSTRAINT "UserBadge_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "UserBadge" ADD CONSTRAINT "UserBadge_badgeId_fkey" FOREIGN KEY ("badgeId") REFERENCES "Badge"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Merchandise" ADD CONSTRAINT "Merchandise_badgeId_fkey" FOREIGN KEY ("badgeId") REFERENCES "Badge"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KlaimMerch" ADD CONSTRAINT "KlaimMerch_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "KlaimMerch" ADD CONSTRAINT "KlaimMerch_merchandiseId_fkey" FOREIGN KEY ("merchandiseId") REFERENCES "Merchandise"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LogStatus" ADD CONSTRAINT "LogStatus_olehUserId_fkey" FOREIGN KEY ("olehUserId") REFERENCES "User"("id") ON DELETE SET NULL ON UPDATE CASCADE;
