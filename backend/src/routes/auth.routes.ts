import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { z } from 'zod';
import { prisma } from '../lib/prisma.js';
import { parse } from '../lib/validate.js';
import { fail } from '../lib/errors.js';
import { auth, signToken } from '../middleware/auth.js';

const r = Router();

export const publikUser = <U extends { passwordHash: string }>(u: U): Omit<U, 'passwordHash'> => {
  const { passwordHash, ...rest } = u;
  return rest;
};

r.post('/login', async (req, res) => {
  const { email, password } = parse(z.object({
    email: z.email('Format email tidak valid'),
    password: z.string().min(1, 'Password wajib diisi'),
  }), req.body);
  const user = await prisma.user.findUnique({ where: { email: email.toLowerCase() }, include: { tenant: true, departemen: true } });
  if (!user || !(await bcrypt.compare(password, user.passwordHash))) return fail(401, 'Email atau password salah', { password: 'Email atau password salah' });
  res.json({ token: signToken(user), user: publikUser(user) });
});

r.post('/register', async (req, res) => {
  const data = parse(z.object({
    nama: z.string().trim().min(3, 'Nama minimal 3 karakter'),
    email: z.email('Format email tidak valid').refine((e) => /@(.+\.)?its\.ac\.id$/i.test(e), 'Gunakan email ITS (@its.ac.id / @student.its.ac.id)'),
    password: z.string().min(6, 'Password minimal 6 karakter'),
    nrpNip: z.string().trim().min(5, 'NRP/NIP minimal 5 karakter'),
    departemenId: z.coerce.number().int().positive('Pilih departemen'),
  }), req.body);
  const ada = await prisma.user.findUnique({ where: { email: data.email.toLowerCase() } });
  if (ada) fail(409, 'Email sudah terdaftar', { email: 'Email sudah terdaftar' });
  const user = await prisma.user.create({
    data: { nama: data.nama, nrpNip: data.nrpNip, departemenId: data.departemenId, email: data.email.toLowerCase(), passwordHash: await bcrypt.hash(data.password, 10) },
    include: { tenant: true, departemen: true },
  });
  res.status(201).json({ token: signToken(user), user: publikUser(user) });
});

r.get('/me', auth(), (req, res) => res.json({ user: publikUser(req.user) }));

export default r;
