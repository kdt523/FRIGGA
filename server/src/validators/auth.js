import { z } from 'zod';

const email = z.string().trim().toLowerCase().pipe(z.email('Enter a valid email address'));

export const registerSchema = z.object({
  name: z.string().trim().min(1, 'Enter your name').max(80),
  email,
  password: z
    .string()
    .min(8, 'Use at least 8 characters')
    // bcrypt ignores everything after 72 bytes, so reject it rather than truncate silently.
    .refine((value) => Buffer.byteLength(value) <= 72, 'Use a shorter password (72 bytes maximum)'),
});

export const loginSchema = z.object({
  email,
  password: z.string().min(1, 'Enter your password'),
});
