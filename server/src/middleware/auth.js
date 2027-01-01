import crypto from 'node:crypto';
import { ENV } from '../config/env.js';

export function requireAdminKey(req, res, next) {
  if (!ENV.adminApiKey) {
    return res.status(503).json({
      success: false,
      message: 'Admin endpoint disabled: ADMIN_API_KEY is not configured on the server.',
    });
  }

  const provided = String(req.headers['x-admin-key'] || '');
  const a = Buffer.from(provided);
  const b = Buffer.from(ENV.adminApiKey);

  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) {
    return res.status(401).json({
      success: false,
      message: 'Unauthorized: valid x-admin-key header required.',
    });
  }

  return next();
}
