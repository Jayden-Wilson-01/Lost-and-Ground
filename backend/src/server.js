import app from './app.js';
import { config } from './config.js';
import { pool } from './db.js';

await pool.query('SELECT 1'); // fail fast if the database is unreachable
const server = app.listen(config.port, () => console.log(`LostGround API listening on :${config.port}`));

const shutdown = () => server.close(async () => { await pool.end(); process.exit(0); });
process.on('SIGINT', shutdown);
process.on('SIGTERM', shutdown);
