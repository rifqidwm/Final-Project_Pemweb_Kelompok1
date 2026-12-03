import type { Badge } from '@prisma/client';
import type { Db } from '../lib/prisma.js';
import { awalHari, kunciHari, tambahHari } from '../lib/time.js';

export type StatistikUser = {
  perJenisItem: Record<number, number>;
  perJenisGram: Record<number, number>;
  totalItem: number;
  mingguAktif: number;
  hariBerturut: number;
};

export type BadgeBaru = Pick<Badge, 'id' | 'kode' | 'nama' | 'gambar'>;

const mingguKe = (date: Date): string => {
  const d = new Date(kunciHari(date));
  d.setUTCDate(d.getUTCDate() - ((d.getUTCDay() + 6) % 7));
  return d.toISOString().slice(0, 10);
};

export const statistikUser = async (db: Db, userId: number): Promise<StatistikUser> => {
  const sesi = await db.sesiSetor.findMany({
    where: { userId, status: 'DIVERIFIKASI' },
    select: { dibukaPada: true, items: { select: { jenisSampahId: true, beratGram: true } } },
  });
  const perJenisItem: Record<number, number> = {};
  const perJenisGram: Record<number, number> = {};
  let totalItem = 0;
  const hari = new Set<string>();
  const minggu = new Set<string>();
  const batasMinggu = tambahHari(awalHari(), -28);
  for (const s of sesi) {
    hari.add(kunciHari(s.dibukaPada));
    if (s.dibukaPada >= batasMinggu) minggu.add(mingguKe(s.dibukaPada));
    for (const it of s.items) {
      totalItem += 1;
      perJenisItem[it.jenisSampahId] = (perJenisItem[it.jenisSampahId] ?? 0) + 1;
      perJenisGram[it.jenisSampahId] = (perJenisGram[it.jenisSampahId] ?? 0) + it.beratGram;
    }
  }
  let streak = 0;
  let terbaik = 0;
  let prev: string | null = null;
  for (const k of [...hari].sort()) {
    streak = prev && new Date(k).getTime() - new Date(prev).getTime() === 86400000 ? streak + 1 : 1;
    terbaik = Math.max(terbaik, streak);
    prev = k;
  }
  return { perJenisItem, perJenisGram, totalItem, mingguAktif: minggu.size, hariBerturut: terbaik };
};

export const nilaiProgres = (badge: Badge, stat: StatistikUser): number => {
  const jenis = badge.jenisSampahId ?? 0;
  switch (badge.tipeSyarat) {
    case 'TOTAL_ITEM_JENIS': return stat.perJenisItem[jenis] ?? 0;
    case 'TOTAL_GRAM_JENIS': return stat.perJenisGram[jenis] ?? 0;
    case 'TOTAL_ITEM': return stat.totalItem;
    case 'MINGGU_AKTIF': return stat.mingguAktif;
    case 'HARI_BERTURUT': return stat.hariBerturut;
    default: return 0;
  }
};

export const progresBadge = async (db: Db, userId: number) => {
  const [badges, dimiliki, stat] = await Promise.all([
    db.badge.findMany({ orderBy: { id: 'asc' }, include: { jenisSampah: true, merchandise: true } }),
    db.userBadge.findMany({ where: { userId } }),
    statistikUser(db, userId),
  ]);
  const owned = new Map(dimiliki.map((b) => [b.badgeId, b.diraihPada]));
  return badges.map((b) => {
    const nilai = nilaiProgres(b, stat);
    return {
      ...b,
      nilai: Math.min(nilai, b.nilaiSyarat),
      persen: Math.min(1, nilai / b.nilaiSyarat),
      dimiliki: owned.has(b.id),
      diraihPada: owned.get(b.id) ?? null,
    };
  });
};

export const evaluasiBadge = async (db: Db, userId: number): Promise<BadgeBaru[]> => {
  const progres = await progresBadge(db, userId);
  const baru = progres.filter((b) => !b.dimiliki && b.persen >= 1);
  if (baru.length) await db.userBadge.createMany({ data: baru.map((b) => ({ userId, badgeId: b.id })), skipDuplicates: true });
  return baru.map(({ id, kode, nama, gambar }) => ({ id, kode, nama, gambar }));
};
