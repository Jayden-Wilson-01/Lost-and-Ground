import jwt from 'jsonwebtoken';
import { config } from '../config.js';
import { query } from '../db.js';
import { HttpError } from '../errors.js';

const LOGIN_REQUIRED = 'Please log in to continue.';

/**
 * Checks the "Authorization: Bearer <token>" header sent by the front end.
 * On success sets req.user = { id, role }. The user is looked up on every request,
 * so a deleted or locked account stops working straight away instead of when the token expires.
 */
export async function requireAuth(req, res, next) {
  const header = req.headers.authorization ?? '';
  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) throw new HttpError(401, LOGIN_REQUIRED);

  let payload;
  try {
    payload = jwt.verify(token, config.jwtSecret, { algorithms: ['HS256'] });
  } catch {
    throw new HttpError(401, 'Your session has expired. Please log in again.');
  }

  const id = Number(payload.sub);
  if (!Number.isInteger(id) || id < 1) throw new HttpError(401, LOGIN_REQUIRED);

  const { rows } = await query(
    'SELECT user_id, role, locked_at FROM users WHERE user_id = $1',
    [id],
  );
  const user = rows[0];
  if (!user) throw new HttpError(401, LOGIN_REQUIRED);
  if (user.locked_at && Date.now() - new Date(user.locked_at).getTime() < config.lockoutMinutes * 60 * 1000) {
    throw new HttpError(401, LOGIN_REQUIRED);
  }

  req.user = { id: user.user_id, role: user.role };
  next();
}
