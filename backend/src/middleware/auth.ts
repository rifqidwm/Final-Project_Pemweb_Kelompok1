import jwt from 'jsonwebtoken';
import type { RequestHandler } from 'express';
import type { Prisma, Role, User } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { AppError } from '../lib/errors.js';

export type AuthUser = Prisma.UserGetPayload<{ include: { tenant: true; departemen: true } }>;

declare global {
  namespace Express {
    interface Request {
      user: AuthUser;
    }
  }
}

type Payload = { sub: number; role: Role };

const SECRET = process.env.JWT_SECRET || 'setorin-dev-secret';

export const signToken = (user: Pick<User, 'id' | 'role'>): string => jwt.sign({ sub: user.id, role: user.role }, SECRET, { expiresIn: '1d' });

export const auth = (...roles: Role[]): RequestHandler => async (req, res, next) => {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return next(new AppError(401, 'Silakan login terlebih dahulu'));
  let payload: Payload;
  try {
    payload = jwt.verify(token, SECRET) as unknown as Payload;
  } catch {
    return next(new AppError(401, 'Sesi login berakhir, silakan login ulang'));
  }
  const user = await prisma.user.findUnique({ where: { id: Number(payload.sub) }, include: { tenant: true, departemen: true } });
  if (!user) return next(new AppError(401, 'Akun tidak ditemukan'));
  if (roles.length && !roles.includes(user.role)) return next(new AppError(403, 'Kamu tidak punya akses ke fitur ini'));
  req.user = user;
  next();
};
