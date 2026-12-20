import { z } from 'zod';
import dotenv from 'dotenv';
import path from 'node:path';

dotenv.config({ path: path.resolve(process.cwd(), '.env') });

const envSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string().optional().default(''),
  USE_MEMORY_DB: z
    .string()
    .optional()
    .transform((v) => v === 'true'),
  JWT_SECRET: z
    .string()
    .optional()
    .default('dev-only-beforeyoubuy-change-this-secret-in-production-min32'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  CLIENT_URL: z.string().default('http://localhost:5173'),
  COOKIE_SAME_SITE: z.enum(['lax', 'strict', 'none']).default('lax'),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().positive().default(15 * 60 * 1000),
  RATE_LIMIT_MAX: z.coerce.number().int().positive().default(400),
  AUTH_RATE_LIMIT_MAX: z.coerce.number().int().positive().default(40),
});

const parsed = envSchema.safeParse(process.env);
if (!parsed.success) {
  console.error('Invalid environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = parsed.data;

if (env.NODE_ENV === 'production') {
  if (!env.MONGODB_URI) {
    throw new Error('MONGODB_URI is strictly required in production.');
  }
  if (env.JWT_SECRET.length < 32 || env.JWT_SECRET.startsWith('dev-only-')) {
    throw new Error('A strong JWT_SECRET (min 32 chars) is required in production.');
  }
}

export const allowedOrigins = env.CLIENT_URL.split(',')
  .map((o) => o.trim())
  .filter(Boolean);
