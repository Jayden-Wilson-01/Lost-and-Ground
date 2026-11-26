import 'dotenv/config';
import { randomBytes } from 'node:crypto';

// Lets older .env files without JWT_SECRET keep working; logins just won't survive a restart
function temporarySecret() {
  console.warn('JWT_SECRET is not set in .env - using a temporary one, so everyone is logged out when the server restarts.');
  return randomBytes(48).toString('hex');
}

const isProduction = process.env.NODE_ENV === 'production';

function jwtSecret() {
  const secret = process.env.JWT_SECRET;
  if (secret) return secret;
  // A random fallback is fine while developing, but on a live site it would log everyone out on each restart
  if (isProduction) throw new Error('JWT_SECRET must be set when NODE_ENV=production');
  return temporarySecret();
}

export const config = {
  port: Number(process.env.PORT || 3000),
  // Leave unset to use the built-in local database (see db.js)
  databaseUrl: process.env.DATABASE_URL || null,
  jwtSecret: jwtSecret(),
  isProduction,
  // Set TRUST_PROXY=1 when the API sits behind a reverse proxy/host (so rate limits use the real visitor IP)
  trustProxy: process.env.TRUST_PROXY ? Number(process.env.TRUST_PROXY) : false,
  // Login lockout: this many wrong passwords locks the account for this many minutes
  maxFailedLogins: Number(process.env.MAX_FAILED_LOGINS || 5),
  lockoutMinutes: Number(process.env.LOCKOUT_MINUTES || 15),
  // One or more comma-separated origins, e.g. "http://127.0.0.1:5500,http://localhost:5500"
  corsOrigin: (process.env.CORS_ORIGIN || 'http://127.0.0.1:5500,http://localhost:5500')
    .split(',')
    .map((origin) => origin.trim()),
  // Where the frontend is served; used to build links in emails (e.g. password reset)
  appUrl: (process.env.APP_URL || 'http://127.0.0.1:5500/root').replace(/\/+$/, ''),
};