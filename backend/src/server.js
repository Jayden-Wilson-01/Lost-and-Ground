import app from './app.js';
import { config } from './config.js';
import { closeDb, migrate, query } from './db.js';

await query('SELECT 1'); // fail fast if the database is unreachable
console.log(config.databaseUrl ? 'Database: PostgreSQL (DATABASE_URL)' : 'Database: built-in local database (backend/.local-db)');
await migrate();
const server = app.listen(config.port, () => console.log(`LostGround API listening on :${config.port}`));

const shutdown = () => server.close(async () => { await closeDb(); process.exit(0); });
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
