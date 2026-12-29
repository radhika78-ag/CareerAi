import { config } from '../config/env.js';
import { getDb } from '../db/connection.js';
import { AppError } from '../utils/httpError.js';
import {
  hashPassword,
  verifyPassword,
  generateSessionToken,
  hashSessionToken,
} from '../utils/password.js';
import {
  validateSignupInput,
  validateLoginInput,
  computeInitials,
} from '../utils/validation.js';
import { getCookieOptions } from '../middleware/auth.js';

function createSession(db, userId) {
  const { token, tokenHash } = generateSessionToken();
  const expiresAt = new Date(Date.now() + config.sessionTtlDays * 24 * 60 * 60 * 1000);

  db.prepare(
    'INSERT INTO sessions (user_id, token_hash, expires_at) VALUES (?, ?, ?)'
  ).run(userId, tokenHash, expiresAt.toISOString());

  return { token, expiresAt };
}

function formatUserResponse(userRow, profileRow) {
  return {
    id: userRow.id,
    email: userRow.email,
    fullName: userRow.full_name,
    createdAt: userRow.created_at,
    avatarInitials: profileRow?.avatar_initials || computeInitials(userRow.full_name),
  };
}

export async function signup(req, res, next) {
  try {
    const validation = validateSignupInput(req.body);
    if (!validation.valid) {
      return next(new AppError(400, 'Please correct the highlighted fields.', validation.errors));
    }

    const { fullName, email, password } = validation.data;
    const db = getDb();

    const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email);
    if (existing) {
      return next(new AppError(409, 'An account with this email already exists.'));
    }

    const passwordHash = await hashPassword(password);
    const initials = computeInitials(fullName);

    db.exec('BEGIN IMMEDIATE;');
    let userId;
    try {
      const insertUser = db
        .prepare('INSERT INTO users (email, password_hash, full_name) VALUES (?, ?, ?)')
        .run(email, passwordHash, fullName);
      userId = Number(insertUser.lastInsertRowid);

      db.prepare(
        `INSERT INTO user_profiles (user_id, full_name, avatar_initials)
         VALUES (?, ?, ?)`
      ).run(userId, fullName, initials);

      db.exec('COMMIT;');
    } catch (txErr) {
      db.exec('ROLLBACK;');
      const msg = String(txErr?.message || '');
      if (msg.includes('UNIQUE constraint failed') && msg.includes('users.email')) {
        return next(new AppError(409, 'An account with this email already exists.'));
      }
      throw txErr;
    }

    const userRow = db
      .prepare('SELECT id, email, full_name, created_at FROM users WHERE id = ?')
      .get(userId);
    const profileRow = db
      .prepare('SELECT avatar_initials FROM user_profiles WHERE user_id = ?')
      .get(userId);

    const { token, expiresAt } = createSession(db, userId);
    res.cookie(config.sessionCookieName, token, getCookieOptions(expiresAt));

    return res.status(201).json({
      ok: true,
      user: formatUserResponse(userRow, profileRow),
    });
  } catch (err) {
    return next(err);
  }
}

export async function login(req, res, next) {
  try {
    const validation = validateLoginInput(req.body);
    if (!validation.valid) {
      return next(new AppError(400, 'Please provide a valid email and password.', validation.errors));
    }

    const { email, password } = validation.data;
    const db = getDb();

    const userRow = db
      .prepare('SELECT id, email, password_hash, full_name, created_at FROM users WHERE email = ?')
      .get(email);

    if (!userRow) {
      return next(new AppError(401, 'Invalid email or password.'));
    }

    const matches = await verifyPassword(password, userRow.password_hash);
    if (!matches) {
      return next(new AppError(401, 'Invalid email or password.'));
    }

    // Opportunistically clean expired sessions for this user
    db.prepare('DELETE FROM sessions WHERE user_id = ? AND expires_at <= ?').run(
      userRow.id,
      new Date().toISOString()
    );

    const { token, expiresAt } = createSession(db, userRow.id);
    const profileRow = db
      .prepare('SELECT avatar_initials FROM user_profiles WHERE user_id = ?')
      .get(userRow.id);

    res.cookie(config.sessionCookieName, token, getCookieOptions(expiresAt));

    return res.status(200).json({
      ok: true,
      user: formatUserResponse(userRow, profileRow),
    });
  } catch (err) {
    return next(err);
  }
}

export function logout(req, res, next) {
  try {
    const rawToken = req.cookies?.[config.sessionCookieName];
    if (rawToken && typeof rawToken === 'string') {
      const db = getDb();
      db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hashSessionToken(rawToken));
    }

    res.clearCookie(config.sessionCookieName, {
      httpOnly: true,
      sameSite: 'lax',
      secure: config.isProduction,
      path: '/',
    });

    return res.status(200).json({
      ok: true,
      message: 'Signed out successfully.',
    });
  } catch (err) {
    return next(err);
  }
}

export function getMe(req, res, next) {
  try {
    const db = getDb();
    const profileRow = db
      .prepare('SELECT avatar_initials FROM user_profiles WHERE user_id = ?')
      .get(req.user.id);

    return res.status(200).json({
      ok: true,
      user: {
        ...req.user,
        avatarInitials: profileRow?.avatar_initials || computeInitials(req.user.fullName),
      },
    });
  } catch (err) {
    return next(err);
  }
}
