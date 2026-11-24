// temp stand-in for an actual userbase system since basket needs a userid

import { config } from '../config.js';
import { query } from '../db.js';
import { HttpError } from '../errors.js';

export async function currentUser(req, res, next) {
  const id = Number(req.headers['x-user-id'] ?? config.devUserId);
  if (!Number.isInteger(id) || id < 1) throw new HttpError(400, 'Invalid X-User-Id');
  const { rowCount } = await query('SELECT 1 FROM users WHERE user_id = $1', [id]);
  if (!rowCount) throw new HttpError(404, `No user with id ${id} in the users table`);
  req.user = { id };
  next();
}