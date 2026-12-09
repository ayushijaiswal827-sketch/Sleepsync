import crypto from 'node:crypto';
import { ENV } from '../config/env.ts';
import { getDatabase } from '../db/database.ts';
import type {
  AuthUserDTO,
  LoginInput,
  SignupInput,
  UserRow,
} from '../types/sleep.ts';
import { HttpError } from '../validation/sleepValidation.ts';

const SESSION_TTL_MS = 7 * 24 * 60 * 60 * 1000; // 7 days

// Precomputed dummy scrypt hash used when email is not found to keep verification timing uniform
const DUMMY_SALT = '0123456789abcdef0123456789abcdef';
const DUMMY_HASH = crypto
  .scryptSync('dummy_password_for_timing_safety', DUMMY_SALT, 64)
  .toString('hex');

export function computeUserInitials(name: string): string {
  const parts = name
    .trim()
    .split(/\s+/)
    .filter((part) => part.length > 0);

  if (parts.length === 0) return 'U';
  if (parts.length === 1) {
    return parts[0].slice(0, 1).toUpperCase();
  }
  const first = parts[0].slice(0, 1).toUpperCase();
  const last = parts[parts.length - 1].slice(0, 1).toUpperCase();
  return `${first}${last}`;
}

export function toAuthUserDTO(row: Pick<UserRow, 'id' | 'name' | 'email' | 'created_at'>): AuthUserDTO {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    initials: computeUserInitials(row.name),
    created_at: row.created_at,
  };
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, storedHash: string): boolean {
  const [salt, expectedHex] = storedHash.split(':');
  if (!salt || !expectedHex) {
    crypto.scryptSync(password, DUMMY_SALT, 64);
    return false;
  }
  const derivedBuf = crypto.scryptSync(password, salt, 64);
  const expectedBuf = Buffer.from(expectedHex, 'hex');
  if (derivedBuf.length !== expectedBuf.length) {
    return false;
  }
  return crypto.timingSafeEqual(derivedBuf, expectedBuf);
}

function hashSessionToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function createSessionForUser(userId: string): string {
  const db = getDatabase();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + SESSION_TTL_MS);

  // Clean up expired sessions opportunistically
  db.prepare(`DELETE FROM sessions WHERE expires_at <= ?`).run(
    now.toISOString()
  );

  const rawToken = crypto.randomBytes(32).toString('base64url');
  const tokenHash = hashSessionToken(rawToken);
  const sessionId = crypto.randomUUID();

  db.prepare(
    `
    INSERT INTO sessions (id, token_hash, user_id, created_at, expires_at)
    VALUES (?, ?, ?, ?, ?)
  `
  ).run(
    sessionId,
    tokenHash,
    userId,
    now.toISOString(),
    expiresAt.toISOString()
  );

  return rawToken;
}

export function getAuthBootstrapStatus(): {
  hasUsers: boolean;
  legacyRecordCount: number;
} {
  const db = getDatabase();
  const userRow = db
    .prepare(`SELECT COUNT(*) AS count FROM users`)
    .get() as { count: number };
  const hasUsers = userRow.count > 0;

  if (hasUsers) {
    return { hasUsers: true, legacyRecordCount: 0 };
  }

  const legacyRow = db
    .prepare(`SELECT COUNT(*) AS count FROM sleep_logs WHERE user_id = ?`)
    .get(ENV.DEFAULT_USER_ID) as { count: number };

  return {
    hasUsers: false,
    legacyRecordCount: legacyRow.count,
  };
}

export function signupUser(input: SignupInput): {
  user: AuthUserDTO;
  rawSessionToken: string;
  migratedRecordsCount: number;
} {
  const db = getDatabase();

  const result = db.transaction(() => {
    const existing = db
      .prepare(`SELECT id FROM users WHERE email = ?`)
      .get(input.email) as { id: string } | undefined;

    if (existing) {
      throw new HttpError(409, 'An account with this email already exists.', {
        email: 'An account with this email already exists.',
      });
    }

    const totalUsersRow = db
      .prepare(`SELECT COUNT(*) AS count FROM users`)
      .get() as { count: number };
    const isFirstAccount = totalUsersRow.count === 0;

    const userId = crypto.randomUUID();
    const createdAt = new Date().toISOString();
    const passwordHash = hashPassword(input.password);

    db.prepare(
      `
      INSERT INTO users (id, name, email, password_hash, created_at)
      VALUES (?, ?, ?, ?, ?)
    `
    ).run(userId, input.name, input.email, passwordHash, createdAt);

    let migratedRecordsCount = 0;

    // Safely migrate pre-auth legacy records & preferences ONLY to the very first registered account
    if (isFirstAccount) {
      const migrateLogsResult = db
        .prepare(`UPDATE sleep_logs SET user_id = ? WHERE user_id = ?`)
        .run(userId, ENV.DEFAULT_USER_ID);
      migratedRecordsCount = migrateLogsResult.changes;

      const legacyPrefs = db
        .prepare(
          `
          SELECT target_minutes, reminder_time, reminder_enabled, profile_role
          FROM preferences
          WHERE user_id = ?
        `
        )
        .get(ENV.DEFAULT_USER_ID) as
        | {
            target_minutes: number;
            reminder_time: string;
            reminder_enabled: number;
            profile_role: string;
          }
        | undefined;

      if (legacyPrefs) {
        db.prepare(
          `
          INSERT OR REPLACE INTO preferences (
            user_id,
            target_minutes,
            reminder_time,
            reminder_enabled,
            profile_role
          )
          VALUES (?, ?, ?, ?, ?)
        `
        ).run(
          userId,
          legacyPrefs.target_minutes,
          legacyPrefs.reminder_time,
          legacyPrefs.reminder_enabled,
          legacyPrefs.profile_role
        );
        db.prepare(`DELETE FROM preferences WHERE user_id = ?`).run(
          ENV.DEFAULT_USER_ID
        );
      }
    }

    return {
      user: toAuthUserDTO({
        id: userId,
        name: input.name,
        email: input.email,
        created_at: createdAt,
      }),
      migratedRecordsCount,
    };
  })();

  const rawSessionToken = createSessionForUser(result.user.id);

  return {
    user: result.user,
    rawSessionToken,
    migratedRecordsCount: result.migratedRecordsCount,
  };
}

export function loginUser(input: LoginInput): {
  user: AuthUserDTO;
  rawSessionToken: string;
} {
  const db = getDatabase();
  const userRow = db
    .prepare(
      `
      SELECT id, name, email, password_hash, created_at
      FROM users
      WHERE email = ?
    `
    )
    .get(input.email) as UserRow | undefined;

  if (!userRow) {
    // Perform dummy scrypt verification to prevent timing side-channel enumeration
    verifyPassword(input.password, `${DUMMY_SALT}:${DUMMY_HASH}`);
    throw new HttpError(401, 'Invalid email or password.');
  }

  const valid = verifyPassword(input.password, userRow.password_hash);
  if (!valid) {
    throw new HttpError(401, 'Invalid email or password.');
  }

  const rawSessionToken = createSessionForUser(userRow.id);

  return {
    user: toAuthUserDTO(userRow),
    rawSessionToken,
  };
}

export function getUserBySessionToken(rawToken: string): AuthUserDTO | null {
  if (!rawToken || rawToken.length < 16) {
    return null;
  }

  const db = getDatabase();
  const tokenHash = hashSessionToken(rawToken);

  const row = db
    .prepare(
      `
      SELECT
        u.id,
        u.name,
        u.email,
        u.created_at,
        s.expires_at
      FROM sessions s
      INNER JOIN users u ON s.user_id = u.id
      WHERE s.token_hash = ?
    `
    )
    .get(tokenHash) as
    | {
        id: string;
        name: string;
        email: string;
        created_at: string;
        expires_at: string;
      }
    | undefined;

  if (!row) {
    return null;
  }

  if (new Date(row.expires_at).getTime() <= Date.now()) {
    db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).run(tokenHash);
    return null;
  }

  return toAuthUserDTO(row);
}

export function revokeSessionToken(rawToken: string): void {
  if (!rawToken) return;
  const db = getDatabase();
  const tokenHash = hashSessionToken(rawToken);
  db.prepare(`DELETE FROM sessions WHERE token_hash = ?`).run(tokenHash);
}
