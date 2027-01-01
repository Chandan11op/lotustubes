import dotenv from 'dotenv';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
dotenv.config({ path: path.resolve(__dirname, '..', '..', '.env') });

const defaultOrigins = [
  'http://localhost:5173',
  'http://localhost:4173',
  'http://127.0.0.1:5173',
  'http://127.0.0.1:4173',
  'https://lotustubess.vercel.app',
  'https://lotustubes.com',
  'https://www.lotustubes.com',
];

const extraOrigins = (process.env.CLIENT_URL || '')
  .split(',')
  .map((s) => s.trim())
  .filter(Boolean);

export const ENV = {
  port: Number(process.env.PORT) || 5000,
  nodeEnv: process.env.NODE_ENV || 'development',
  isProd: process.env.NODE_ENV === 'production',
  mongoUri: (process.env.MONGODB_URI || '').trim(),
  adminApiKey: (process.env.ADMIN_API_KEY || '').trim(),
  resendApiKey: (process.env.RESEND_API_KEY || '').trim(),
  resendFromEmail: (process.env.RESEND_FROM_EMAIL || 'Lotus Tubes <sales@lotustubes.com>').trim(),
  contactNotificationEmail: (process.env.CONTACT_NOTIFICATION_EMAIL || 'sales@lotustubes.com').trim(),
  allowedOrigins: Array.from(new Set([...defaultOrigins, ...extraOrigins])),
  repoRoot: path.resolve(__dirname, '..', '..', '..'),
  serverRoot: path.resolve(__dirname, '..', '..'),
};
