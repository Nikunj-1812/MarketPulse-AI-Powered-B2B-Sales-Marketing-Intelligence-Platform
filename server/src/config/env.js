import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import { z } from 'zod';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serverRoot = path.resolve(__dirname, '..', '..');
const repoRoot = path.resolve(serverRoot, '..');

for (const envPath of [
  path.join(serverRoot, '.env'),
  path.join(repoRoot, '.env'),
]) {
  if (fs.existsSync(envPath)) {
    dotenv.config({ path: envPath, override: false, quiet: true });
  }
}

const envSchema = z.object({
  NODE_ENV: z
    .enum(['development', 'test', 'production'])
    .default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  API_PREFIX: z.string().default('/api/v1'),
  MONGODB_URI: z.string().min(1, 'MONGODB_URI is required'),
  MONGODB_DB_NAME: z.string().default('marketpulse'),
  JWT_SECRET: z
    .string()
    .min(16, 'JWT_SECRET must be at least 16 characters long'),
  JWT_EXPIRES_IN: z.string().default('7d'),
  COOKIE_NAME: z.string().default('mp_access_token'),
  CROSS_SITE_COOKIES: z.enum(['true', 'false']).optional().default('false'),
  BCRYPT_SALT_ROUNDS: z.coerce.number().int().min(8).max(15).default(12),
  CLIENT_URL: z.string().default('http://localhost:5173'),
  DEMO_SITE_URL: z.string().default('http://localhost:5174'),
  CORS_ORIGIN: z
    .string()
    .default('http://localhost:5173,http://localhost:5174'),
  INTENT_REPEAT_GAP_MINUTES: z.coerce.number().min(0).default(30),
  INTENT_REPEAT_COOLDOWN_HOURS: z.coerce.number().min(0).default(24),
  TASK_DUE_SOON_HOURS: z.coerce.number().positive().default(24),
  UPLOAD_DIR: z.string().default('uploads'),
  MAX_FILE_SIZE_MB: z.coerce.number().positive().default(5),
  DEMO_REQUEST_ADMIN_EMAIL: z.string().trim().optional().default(''),
  DEMO_REQUEST_ADMIN_USERNAME: z.string().trim().optional().default(''),
});

const parsed = envSchema.safeParse(process.env);

if (!parsed.success) {
  const issues = parsed.error.issues
    .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
    .join('; ');
  throw new Error(`Invalid environment configuration: ${issues}`);
}

const defaultDevOrigins =
  parsed.data.NODE_ENV !== 'production'
    ? [
        'http://localhost:5173',
        'http://127.0.0.1:5173',
        'http://localhost:5174',
        'http://127.0.0.1:5174',
      ]
    : [];

const allowedOrigins = Array.from(
  new Set(
    [
      ...parsed.data.CORS_ORIGIN.split(','),
      parsed.data.CLIENT_URL,
      parsed.data.DEMO_SITE_URL,
      ...defaultDevOrigins,
    ]
      .map((origin) => origin.trim())
      .filter(Boolean)
  )
);

if (
  parsed.data.NODE_ENV === 'production' &&
  allowedOrigins.some((origin) => origin === '*')
) {
  throw new Error(
    'Invalid environment configuration: Wildcard (*) CORS origin is prohibited in production.'
  );
}

export const env = {
  ...parsed.data,
  serverRoot,
  allowedOrigins,
};
