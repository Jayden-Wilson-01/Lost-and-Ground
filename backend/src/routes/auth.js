import argon2 from 'argon2';
import { Router } from 'express';
import rateLimit from 'express-rate-limit';
import jwt from 'jsonwebtoken';
import { createHash, randomBytes } from 'node:crypto';
import { z } from 'zod';
import { config } from '../config.js';
import { query, withTransaction } from '../db.js';
import { HttpError } from '../errors.js';
import { sendEmail } from '../mailer.js';
import { validate } from '../middleware/validate.js';

// OWASP-recommended argon2id settings (same parameters as the hashes in seed.sql)
const HASH_OPTIONS = { type: argon2.argon2id, memoryCost: 19456, timeCost: 2, parallelism: 1 };

const RESET_LINK_MINUTES = 30;

const EMAIL_TAKEN = 'An account with that email already exists';
const LOGIN_FAILED =
  `That email and password don't match. Please try again. After ${config.maxFailedLogins} wrong attempts the account is locked for ${config.lockoutMinutes} minutes.`;
const ACCOUNT_LOCKED = `This account is temporarily locked after too many failed login attempts. Try again in ${config.lockoutMinutes} minutes, or use "Forgotten password?" to reset your password and unlock it now.`;
const RESET_LINK_INVALID = 'This reset link is invalid or has expired. Please request a new one.';

// Missing field -> "is required"; wrong type (number, boolean, ...) -> "must be text"
const text = (label) =>
  z.string({ error: (issue) => (issue.input === undefined ? `${label} is required` : `${label} must be text`) });

const name = (label) =>
  text(label)
    .trim()
    .min(1, `${label} is required`)
    .max(100, `${label} must be 100 characters or fewer`);

const email = text('Email')
  .trim()
  .toLowerCase()
  .max(255, 'Email must be 255 characters or fewer')
  .pipe(z.email('Enter a valid email address'));

// Same password rules as the signup form: 8+ characters with a letter and a number
const newPassword = text('Password')
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password must be 128 characters or fewer')
  .regex(/[a-z]/i, 'Password must contain a letter')
  .regex(/\d/, 'Password must contain a number');

// Kept in step with the CHECK constraints in database/migrations/002_user_age_gender.sql
export const GENDERS = ['female', 'male', 'non_binary', 'other', 'prefer_not_to_say'];

const age = z
  .number({ error: (issue) => (issue.input === undefined ? 'Age is required' : 'Age must be a number') })
  .int('Age must be a whole number')
  .min(13, 'You must be at least 13 to create an account')
  .max(120, 'Enter a valid age');

const gender = z.enum(GENDERS, {
  error: (issue) => (issue.input === undefined ? 'Gender is required' : 'Choose one of the gender options'),
});

export const registerSchema = z.object({
  first_name: name('First name'),
  last_name: name('Last name'),
  email,
  password: newPassword,
  age,
  gender,
});

export const loginSchema = z.object({
  email: text('Email').trim().toLowerCase().min(1, 'Email is required'),
  password: text('Password').min(1, 'Password is required').max(128, 'Password must be 128 characters or fewer'),
  remember: z.boolean({ error: 'Remember must be true or false' }).default(false),
});

export const forgotPasswordSchema = z.object({ email });

export const resetPasswordSchema = z.object({
  token: text('Reset link').min(1, 'Reset link is missing').max(200, 'Reset link is invalid'),
  password: newPassword,
});

// Reset links hold a random token; only its SHA-256 hash is stored, so a leaked database can't be used to reset passwords
const hashToken = (token) => createHash('sha256').update(token).digest('hex');

// Checked when the email isn't registered, so a wrong email takes as long as a wrong password
const DUMMY_HASH = await argon2.hash('no-account-placeholder', HASH_OPTIONS);

// Slows down password guessing and mass signups from a single IP address
const limiter = () => rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  message: { error: 'Too many attempts. Please wait a few minutes and try again.' },
});

const router = Router();

router.post('/login', limiter(), validate(loginSchema), async (req, res) => {
  const { email, password, remember } = req.valid.body;

  const { rows } = await query(
    `SELECT user_id, email, password_hash, first_name, last_name, role, locked_at
     FROM users WHERE lower(email) = $1`,
    [email],
  );
  const user = rows[0];
  const valid = await argon2.verify(user?.password_hash ?? DUMMY_HASH, password).catch(() => false);

  // Same message for "no account" and "wrong password" so the API doesn't reveal which emails are registered
  if (!user) throw new HttpError(401, LOGIN_FAILED);

  // A lock lasts config.lockoutMinutes. After that the account works again and the failure count starts over
  const lockActive = user.locked_at && Date.now() - new Date(user.locked_at).getTime() < config.lockoutMinutes * 60 * 1000;
  const lockExpired = Boolean(user.locked_at) && !lockActive;

  if (lockActive) {
    // Only someone who knows the right password is told the account is locked; everyone else gets the usual
    // "doesn't match" message, so the lock can't be used to find out which emails are registered
    throw new HttpError(valid ? 423 : 401, valid ? ACCOUNT_LOCKED : LOGIN_FAILED);
  }

  if (!valid) {
    await query(
      `UPDATE users
       SET failed_login_attempts = CASE WHEN $3::boolean THEN 1 ELSE failed_login_attempts + 1 END,
           locked_at = CASE WHEN (CASE WHEN $3::boolean THEN 1 ELSE failed_login_attempts + 1 END) >= $2::int
                            THEN now() ELSE NULL END
       WHERE user_id = $1`,
      [user.user_id, config.maxFailedLogins, lockExpired],
    );
    throw new HttpError(401, LOGIN_FAILED);
  }

  await query(
    `UPDATE users SET failed_login_attempts = 0, locked_at = NULL
     WHERE user_id = $1 AND (failed_login_attempts <> 0 OR locked_at IS NOT NULL)`,
    [user.user_id],
  );

  const token = jwt.sign({ sub: String(user.user_id), role: user.role }, config.jwtSecret, {
    expiresIn: remember ? '7d' : '12h',
  });
  res.json({
    token,
    user: {
      user_id: user.user_id,
      email: user.email,
      first_name: user.first_name,
      last_name: user.last_name,
      role: user.role,
    },
  });
});

router.post('/register', limiter(), validate(registerSchema), async (req, res) => {
  const { first_name, last_name, email, password, age, gender } = req.valid.body;

  const existing = await query('SELECT 1 FROM users WHERE lower(email) = $1', [email]);
  if (existing.rowCount) throw new HttpError(409, EMAIL_TAKEN);

  const password_hash = await argon2.hash(password, HASH_OPTIONS);

  try {
    const { rows } = await query(
      `INSERT INTO users (email, password_hash, first_name, last_name, age, gender)
       VALUES ($1, $2, $3, $4, $5, $6)
       RETURNING user_id, email, first_name, last_name, age, gender, role, created_at`,
      [email, password_hash, first_name, last_name, age, gender],
    );
    res.status(201).json(rows[0]); // never returns password_hash
  } catch (err) {
    // Two signups with the same email at the same moment: the unique constraint catches the second one
    if (err.code === '23505') throw new HttpError(409, EMAIL_TAKEN);
    throw err;
  }
});

router.post('/forgot-password', limiter(), validate(forgotPasswordSchema), async (req, res) => {
  const { email } = req.valid.body;

  const { rows } = await query('SELECT user_id, first_name FROM users WHERE lower(email) = $1', [email]);
  const user = rows[0];

  if (user) {
    const token = randomBytes(32).toString('base64url');
    const expiresAt = new Date(Date.now() + RESET_LINK_MINUTES * 60 * 1000);

    await withTransaction(async (c) => {
      // Only the newest link works: retire any earlier unused ones
      await c.query('UPDATE password_reset_tokens SET used_at = now() WHERE user_id = $1 AND used_at IS NULL', [user.user_id]);
      await c.query(
        'INSERT INTO password_reset_tokens (user_id, token_hash, expires_at) VALUES ($1, $2, $3)',
        [user.user_id, hashToken(token), expiresAt],
      );
    });

    await sendEmail({
      to: email,
      subject: 'Reset your Lost & Ground password',
      text:
        `Hi ${user.first_name},\n\n` +
        `Use this link to choose a new password. It expires in ${RESET_LINK_MINUTES} minutes and can only be used once:\n\n` +
        `${config.appUrl}/reset-password.html?token=${token}\n\n` +
        `If you didn't ask to reset your password, you can ignore this email.`,
    });
  }

  // Same response either way, so this can't be used to find out which emails are registered
  res.json({ message: 'If an account exists for that email, a reset link has been sent.' });
});

router.post('/reset-password', limiter(), validate(resetPasswordSchema), async (req, res) => {
  const { token, password } = req.valid.body;
  const password_hash = await argon2.hash(password, HASH_OPTIONS);

  await withTransaction(async (c) => {
    const { rows } = await c.query(
      `SELECT user_id FROM password_reset_tokens
       WHERE token_hash = $1 AND used_at IS NULL AND expires_at > now()
       FOR UPDATE`,
      [hashToken(token)],
    );
    if (!rows[0]) throw new HttpError(400, RESET_LINK_INVALID);

    const userId = rows[0].user_id;
    await c.query('UPDATE password_reset_tokens SET used_at = now() WHERE user_id = $1 AND used_at IS NULL', [userId]);
    // A new password also unlocks the account
    await c.query(
      'UPDATE users SET password_hash = $1, failed_login_attempts = 0, locked_at = NULL WHERE user_id = $2',
      [password_hash, userId],
    );
  });

  res.json({ message: 'Your password has been changed. You can now log in.' });
});

export default router;
