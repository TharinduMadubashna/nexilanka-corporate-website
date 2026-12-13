import Database from 'better-sqlite3';
import { drizzle } from 'drizzle-orm/better-sqlite3';
import path from 'path';
import fs from 'fs';
import * as schema from './schema';

const DB_DIR = path.join(process.cwd(), 'data');
const DB_PATH = path.join(DB_DIR, 'nexilanka_cms.db');

if (!fs.existsSync(DB_DIR)) {
  fs.mkdirSync(DB_DIR, { recursive: true });
}

export function createDatabaseConnection(dbPath: string = DB_PATH, readonly: boolean = false) {
  const sqlite = new Database(dbPath, {
    readonly,
    timeout: 5000, // 5000ms busy_timeout
  });

  if (!readonly) {
    // Pragmas for production safety and concurrency
    sqlite.pragma('journal_mode = WAL');
    sqlite.pragma('foreign_keys = ON');
    sqlite.pragma('busy_timeout = 5000');
    sqlite.pragma('synchronous = NORMAL');
  } else {
    sqlite.pragma('busy_timeout = 5000');
  }

  return sqlite;
}

// Singleton live database instance
const globalForDb = globalThis as unknown as {
  sqliteInstance: Database.Database | undefined;
  drizzleInstance: ReturnType<typeof drizzle<typeof schema>> | undefined;
};

export const sqlite = globalForDb.sqliteInstance ?? createDatabaseConnection();
export const db = globalForDb.drizzleInstance ?? drizzle(sqlite, { schema });

if (process.env.NODE_ENV !== 'production') {
  globalForDb.sqliteInstance = sqlite;
  globalForDb.drizzleInstance = db;
}
