import { z } from 'zod';
import { isPhilippineMobile } from '../utils/phoneNumber';

export const forgotPasswordSchema = z.object({
  identifier: z
    .string()
    .trim()
    .min(1, 'Email or mobile number is required')
    .refine(
      (value) => value.includes('@') ? /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value) : isPhilippineMobile(value),
      'Enter a valid email or Philippine mobile number'
    ),
});

export type ForgotPasswordSchema = z.infer<typeof forgotPasswordSchema>;
