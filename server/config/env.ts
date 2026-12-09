import path from 'node:path';
import dotenv from 'dotenv';

dotenv.config();

const WORKSPACE_ROOT = process.cwd();

function resolvePort(rawPort: string | undefined): number {
  const parsed = Number(rawPort ?? 3000);
  if (!Number.isInteger(parsed) || parsed < 1 || parsed > 65535) {
    return 3000;
  }
  return parsed;
}

function resolveDatabasePath(rawDbPath: string | undefined): string {
  const target = (rawDbPath ?? './data/sleepsync.db').trim() || './data/sleepsync.db';
  if (target === ':memory:') {
    return ':memory:';
  }
  const resolved = path.resolve(WORKSPACE_ROOT, target);
  const relative = path.relative(WORKSPACE_ROOT, resolved);
  if (relative.startsWith('..') || path.isAbsolute(relative)) {
    throw new Error(
      `Invalid DB_PATH "${target}": database path must stay inside the project workspace.`
    );
  }
  return resolved;
}

export const ENV = {
  NODE_ENV: process.env.NODE_ENV ?? 'development',
  PORT: resolvePort(process.env.PORT),
  DB_PATH: resolveDatabasePath(process.env.DB_PATH),
  DEFAULT_USER_ID: (process.env.DEFAULT_USER_ID ?? 'local_user_1').trim() || 'local_user_1',
} as const;
