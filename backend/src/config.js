import 'dotenv/config';
import { randomBytes } from 'node:crypto';

// Lets older .env files without JWT_SECRET keep working; logins just won't survive a restart
function temporarySecret() {
  console.warn('JWT_SECRET is not set in .env - using a temporary one, so everyone is logged out when the server restarts.');
  return randomBytes(48).toString('hex');
}

function required(name) {
  const value = process.env[name];
  if (!value) throw new Error(`Missing required environment variable: ${name}`);
  return value;
}

export const config = {
  port: Number(process.env.PORT || 3000),
  // Leave unset to use the built-in local database (see db.js)
  databaseUrl: process.env.DATABASE_URL || null,
  jwtSecret: process.env.JWT_SECRET || temporarySecret(),
  // One or more comma-separated origins, e.g. "http://127.0.0.1:5500,http://localhost:5500"
  corsOrigin: (process.env.CORS_ORIGIN || 'http://127.0.0.1:5500,http://localhost:5500')
    .split(',')
    .map((origin) => origin.trim()),
  // Where the frontend is served; used to build links in emails (e.g. password reset)
  appUrl: (process.env.APP_URL || 'http://127.0.0.1:5500/root').replace(/\/+$/, ''),
  // Temporary until the userbase code is implemented
  devUserId: Number(process.env.DEV_USER_ID || 2),
};