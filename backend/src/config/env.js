import 'dotenv/config';
import { fileURLToPath } from 'node:url';
import { z } from 'zod';

const DEFAULT_UPLOAD_DIR = fileURLToPath(new URL('../../uploads', import.meta.url));
const DEFAULT_FRONTEND_DIST = fileURLToPath(new URL('../../../frontend/dist', import.meta.url));

/**
 * Reads and checks every environment variable once, at startup.
 * If something is missing or wrong, the server stops with a clear message
 * instead of failing later in a confusing way.
 */
const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(5000),
  MONGODB_URI: z.string({ required_error: 'is required' }).min(1, 'is required'),
  JWT_SECRET: z.string({ required_error: 'is required' }).min(32, 'must be at least 32 characters long'),
  JWT_EXPIRES_DAYS: z.coerce.number().int().min(1).max(30).default(7),
  CLIENT_URL: z.string().url('must be a full URL such as http://localhost:5173').default('http://localhost:5173'),
  // The hotel's time zone as minutes ahead of UTC (India = 330). Used for "today" and check-in times.
  HOTEL_UTC_OFFSET_MINUTES: z.coerce.number().int().min(-720).max(840).default(330),
  // Folder where admin-uploaded images are saved (served at /uploads).
  UPLOAD_DIR: z.string().min(1).default(DEFAULT_UPLOAD_DIR),
  // AI features (optional). Without a key, the chatbot is switched off and
  // recommendations and review summaries use simple built-in rules instead.
  ANTHROPIC_API_KEY: z.string().trim().optional().transform((v) => v || undefined),
  AI_MODEL: z.string().trim().min(1).default('claude-haiku-5-5'),
  AI_TIMEOUT_MS: z.coerce.number().int().min(2000).max(120000).default(25000),
  // Number of proxies in front of the app in production (e.g. 1 on Render or behind Nginx).
  // Needed so rate limits see each visitor's real IP address instead of the proxy's. Keep 0 locally.
  TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(0),
  // Production: let this server also serve the built React app (frontend/dist), so the
  // website and the API share one address. Keep false in development (Vite serves the app).
  SERVE_FRONTEND: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
  FRONTEND_DIST: z.string().min(1).default(DEFAULT_FRONTEND_DIST),
  COOKIE_SECURE: z
    .enum(['true', 'false'])
    .default('false')
    .transform((value) => value === 'true'),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error('\nInvalid backend settings in backend/.env:');
  for (const issue of parsed.error.issues) {
    console.error(`  - ${issue.path.join('.')}: ${issue.message}`);
  }
  console.error('\nCopy backend/.env.example to backend/.env and fill in the values.\n');
  process.exit(1);
}

export const env = parsed.data;
