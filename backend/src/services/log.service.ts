import type { Tx, Db } from '../lib/prisma.js';

type LogInput = { entitas: string; entitasId: number; dari?: string | null; ke: string; catatan?: string | null; olehUserId?: number | null };

export const catatLog = (tx: Tx | Db, { entitas, entitasId, dari = null, ke, catatan = null, olehUserId = null }: LogInput) =>
  tx.logStatus.create({ data: { entitas, entitasId, dari, ke, catatan, olehUserId } });
