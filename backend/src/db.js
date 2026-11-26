import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { config } from './config.js';

const migrationsDir = fileURLToPath(new URL('../../database/migrations', import.meta.url));

async function connectPostgres(connectionString) {
  const { default: pg } = await import('pg');
  const pool = new pg.Pool({ connectionString });

  return {
    pool,
    query: (text, params) => pool.query(text, params),
    exec: (sql) => pool.query(sql),

    /** Runs fn(client) inside BEGIN/COMMIT, rolling back if it throws. */
    async withTransaction(fn) {
      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const result = await fn(client);
        await client.query('COMMIT');
        return result;
      } catch (err) {
        await client.query('ROLLBACK').catch(() => {});
        throw err;
      } finally {
        client.release();
      }
    },

    close: () => pool.end(),
  };
}

/** Applies database/migrations/*.sql in name order. Each file is written to be safe to re-run. */
async function runMigrations(db) {
  const files = (await readdir(migrationsDir)).filter((f) => f.endsWith('.sql')).sort();
  for (const file of files) {
    await db.exec(await readFile(path.join(migrationsDir, file), 'utf8'));
  }
}

// Uses PostgreSQL when DATABASE_URL is set, otherwise a local PGlite database (see localDb.js)
const db = config.databaseUrl
  ? await connectPostgres(config.databaseUrl)
  : await (await import('./localDb.js')).openLocalDb();

// Only available with PostgreSQL (null with the built-in database); prefer query/withTransaction
export const pool = db.pool ?? null;
export const query = db.query;
export const withTransaction = db.withTransaction;
export const closeDb = db.close;
export const migrate = () => runMigrations(db);
