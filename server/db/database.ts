import fs from 'node:fs';
import path from 'node:path';
import Database from 'better-sqlite3';
import { ENV } from '../config/env.ts';

let dbInstance: Database.Database | null = null;

/**
 * Initializes the SQLite database connection and creates required tables if missing:
 * - sleep_logs(id, user_id, bed_at, wake_at, quality, note)
 * - preferences(user_id, target_minutes, reminder_time, reminder_enabled, profile_role)
 */
export function initializeDatabase(dbPath: string = ENV.DB_PATH): Database.Database {
  if (dbPath !== ':memory:') {
    const dir = path.dirname(dbPath);
    fs.mkdirSync(dir, { recursive: true });
  }

  const db = new Database(dbPath);
  db.pragma('journal_mode = WAL');
  db.pragma('foreign_keys = ON');

  db.exec(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      name TEXT NOT NULL,
      email TEXT NOT NULL UNIQUE,
      password_hash TEXT NOT NULL,
      created_at TEXT NOT NULL
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email
      ON users (email);

    CREATE TABLE IF NOT EXISTS sessions (
      id TEXT PRIMARY KEY,
      token_hash TEXT NOT NULL UNIQUE,
      user_id TEXT NOT NULL,
      created_at TEXT NOT NULL,
      expires_at TEXT NOT NULL,
      FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
    );

    CREATE INDEX IF NOT EXISTS idx_sessions_token_hash
      ON sessions (token_hash);

    CREATE INDEX IF NOT EXISTS idx_sessions_user_id
      ON sessions (user_id);

    CREATE TABLE IF NOT EXISTS sleep_logs (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL,
      bed_at TEXT NOT NULL,
      wake_at TEXT NOT NULL,
      quality INTEGER NOT NULL CHECK (quality BETWEEN 1 AND 5),
      note TEXT NOT NULL DEFAULT ''
    );

    CREATE INDEX IF NOT EXISTS idx_sleep_logs_user_wake
      ON sleep_logs (user_id, wake_at DESC);

    CREATE TABLE IF NOT EXISTS preferences (
      user_id TEXT PRIMARY KEY,
      target_minutes INTEGER NOT NULL CHECK (target_minutes BETWEEN 240 AND 720),
      reminder_time TEXT NOT NULL,
      reminder_enabled INTEGER NOT NULL DEFAULT 1,
      profile_role TEXT NOT NULL DEFAULT 'Student'
    );
  `);

  return db;
}

export function getDatabase(): Database.Database {
  if (!dbInstance) {
    dbInstance = initializeDatabase(ENV.DB_PATH);
  }
  return dbInstance;
}

export function closeDatabase(): void {
  if (dbInstance) {
    dbInstance.close();
    dbInstance = null;
  }
}

export function getDatabaseFileStats(): {
  dbPath: string;
  sizeBytes: number;
} {
  if (ENV.DB_PATH === ':memory:') {
    return { dbPath: ':memory:', sizeBytes: 0 };
  }
  try {
    const stat = fs.statSync(ENV.DB_PATH);
    return { dbPath: ENV.DB_PATH, sizeBytes: stat.size };
  } catch {
    return { dbPath: ENV.DB_PATH, sizeBytes: 0 };
  }
}
