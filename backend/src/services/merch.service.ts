import type { StatusKlaim } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { fail } from '../lib/errors.js';
import { catatLog } from './log.service.js';
import { TRANSISI_KLAIM } from '../config/rules.js';

export const ajukanKlaim = (userId: number, merchandiseId: number) => prisma.$transaction(async (tx) => {
  const merch = await tx.merchandise.findUnique({ where: { id: merchandiseId }, include: { badge: true } });
  if (!merch) return fail(404, 'Merchandise tidak ditemukan');
  const punya = await tx.userBadge.findUnique({ where: { userId_badgeId: { userId, badgeId: merch.badgeId } } });
  if (!punya) fail(403, `Raih badge ${merch.badge.nama} dulu untuk klaim ${merch.nama}`);
  const sudah = await tx.klaimMerch.findUnique({ where: { userId_merchandiseId: { userId, merchandiseId } } });
  if (sudah && sudah.status !== 'DITOLAK') fail(409, 'Kamu sudah pernah klaim merchandise ini');
  const stok = await tx.merchandise.updateMany({ where: { id: merchandiseId, stok: { gt: 0 } }, data: { stok: { decrement: 1 } } });
  if (stok.count === 0) fail(409, 'Stok merchandise habis');
  const klaim = sudah
    ? await tx.klaimMerch.update({ where: { id: sudah.id }, data: { status: 'DIAJUKAN', catatan: null, dibuatPada: new Date() } })
    : await tx.klaimMerch.create({ data: { userId, merchandiseId } });
  await catatLog(tx, { entitas: 'KlaimMerch', entitasId: klaim.id, dari: sudah?.status ?? null, ke: 'DIAJUKAN', catatan: merch.nama, olehUserId: userId });
  return klaim;
}, { isolationLevel: 'Serializable' });

export const ubahStatusKlaim = (id: number, ke: StatusKlaim, catatan: string | undefined, adminId: number) => prisma.$transaction(async (tx) => {
  const klaim = await tx.klaimMerch.findUnique({ where: { id } });
  if (!klaim) return fail(404, 'Klaim tidak ditemukan');
  if (!TRANSISI_KLAIM[klaim.status].includes(ke)) fail(409, `Klaim berstatus ${klaim.status} tidak bisa diubah menjadi ${ke}`);
  if (ke === 'DITOLAK' && !catatan?.trim()) fail(400, 'Alasan penolakan wajib diisi', { catatan: 'Alasan penolakan wajib diisi' });
  const r = await tx.klaimMerch.updateMany({ where: { id, status: klaim.status }, data: { status: ke, catatan: catatan || klaim.catatan } });
  if (r.count === 0) fail(409, 'Klaim sudah diubah admin lain');
  if (ke === 'DITOLAK') await tx.merchandise.update({ where: { id: klaim.merchandiseId }, data: { stok: { increment: 1 } } });
  await catatLog(tx, { entitas: 'KlaimMerch', entitasId: id, dari: klaim.status, ke, catatan: catatan ?? null, olehUserId: adminId });
  return tx.klaimMerch.findUnique({ where: { id }, include: { merchandise: true, user: { select: { id: true, nama: true, email: true } } } });
});
