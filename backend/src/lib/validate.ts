import { z } from 'zod';
import { AppError, type FieldErrors } from './errors.js';

z.config(z.locales.id());

export const parse = <T extends z.ZodType>(schema: T, data: unknown): z.infer<T> => {
  const result = schema.safeParse(data);
  if (!result.success) {
    const errors: FieldErrors = {};
    for (const issue of result.error.issues) {
      const key = issue.path.join('.') || 'form';
      if (!errors[key]) errors[key] = issue.message;
    }
    throw new AppError(400, 'Data yang dikirim belum valid', errors);
  }
  return result.data;
};
