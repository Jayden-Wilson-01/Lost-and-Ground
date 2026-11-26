// Local development database for when PostgreSQL can't be installed.
// PGlite is a full PostgreSQL that runs inside Node, so the same SQL works unchanged.
// Data is kept in backend/.local-db; delete that folder to start again from seed.sql.

import { PGlite } from '@electric-sql/pglite';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const backendDir = fileURLToPath(new URL('..', import.meta.url));
const sqlDir = path.join(backendDir, '..', 'database');
const dataDir = process.env.LOCAL_DB_DIR || path.join(backendDir, '.local-db');

// Match the result shape the app uses from the pg library
const toResult = (r) => ({ rows: r.rows, rowCount: r.affectedRows || r.rows.length });

/**
 * Runs a pg_dump .sql file. psql-only lines (\restrict) are skipped and
 * "COPY ... FROM stdin" data blocks are passed to PGlite as a blob.
 */
async function runDumpFile(db, file) {
  const lines = (await readFile(path.join(sqlDir, file), 'utf8')).split(/\r?\n/);
  let statements = [];

  const flush = async () => {
    if (statements.length) await db.exec(statements.join('\n'));
    statements = [];
  };

  for (let i = 0; i < lines.length; i++) {
    const copy = lines[i].match(/^(COPY .+) FROM stdin;$/);
    if (copy) {
      await flush();
      const rows = [];
      while (++i < lines.length && lines[i] !== '\\.') rows.push(lines[i]);
      if (rows.length) {
        await db.query(`${copy[1]} FROM '/dev/blob'`, [], { blob: new Blob([rows.join('\n') + '\n']) });
      }
    } else if (!lines[i].startsWith('\\')) {
      statements.push(lines[i]);
    }
  }
  await flush();
  await db.exec('RESET ALL'); // pg_dump clears search_path and other settings for the session
}

export async function openLocalDb() {
  const db = new PGlite(dataDir);

  const { rows } = await db.query(`SELECT to_regclass('public.users') IS NOT NULL AS ready`);
  if (!rows[0].ready) {
    console.log('Creating local database from database/schema.sql and database/seed.sql...');
    await runDumpFile(db, 'schema.sql');
    await runDumpFile(db, 'seed.sql');
  }

  return {
    query: async (text, params) => toResult(await db.query(text, params)),
    exec: (sql) => db.exec(sql),
    // PGlite holds a lock for the whole transaction, so requests can't interleave inside it
    withTransaction: (fn) =>
      db.transaction((tx) => fn({ query: async (text, params) => toResult(await tx.query(text, params)) })),
    close: () => db.close(),
  };
}
