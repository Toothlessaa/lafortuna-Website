import { z } from 'zod';
import { isPhilippineMobile } from '../utils/phoneNumber';

const identifierSchema = z
  .string()
  .trim()
  .min(1, 'Email or mobile number is required')
  .refine(
    (value) => value.includes('@') ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) : isPhilippineMobile(value),
    'Enter a valid email or Philippine mobile number (e.g. 09171234567)'
  );

export const loginSchema = z.object({
  identifier: identifierSchema,
  password: z.string().min(8, 'Password must be at least 8 characters'),
  rememberMe: z.boolean().optional(),
});

export type LoginSchema = z.infer<typeof loginSchema>;
