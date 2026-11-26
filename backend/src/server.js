import app from './app.js';
import { config } from './config.js';
import { closeDb, migrate, query } from './db.js';

await query('SELECT 1'); // fail fast if the database is unreachable
await migrate();
const server = app.listen(config.port, () => console.log(`LostGround API listening on :${config.port}`));

const shutdown = () => server.close(async () => { await closeDb(); process.exit(0); });
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
