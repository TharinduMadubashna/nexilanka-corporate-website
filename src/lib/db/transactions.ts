import { db, sqlite } from './client';

/**
 * Executes a database transaction in BEGIN IMMEDIATE mode.
 * 
 * In SQLite WAL mode:
 * - BEGIN IMMEDIATE acquires the RESERVED (write) lock immediately at transaction start.
 * - Readers are NEVER blocked: concurrent readers read from WAL frames and -shm unimpeded.
 * - Concurrent writers wait up to busy_timeout (5000ms), eliminating lock-upgrade deadlocks.
 */
export function runImmediateTransaction<T>(
  callback: (tx: Parameters<Parameters<typeof db.transaction>[0]>[0]) => T
): T {
  try {
    return db.transaction(callback, { behavior: 'immediate' });
  } catch (err: any) {
    // Robust fallback if driver behavior argument varies
    if (err.message && err.message.includes('behavior')) {
      const nativeTx = sqlite.transaction(() => {
        return callback(db as any);
      });
      return nativeTx.immediate();
    }
    throw err;
  }
}
