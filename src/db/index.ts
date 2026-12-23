import fs from 'node:fs';
import path from 'node:path';
import { createClient, type Client } from '@libsql/client';
import { drizzle, type LibSQLDatabase } from 'drizzle-orm/libsql';
import * as schema from './schema';

let clientInstance: Client | null = null;
let dbInstance: LibSQLDatabase<typeof schema> | null = null;

function ensureLocalDbDir(url: string): boolean {
  if (!url.startsWith('file:') || url.includes(':memory:')) return false;
  const filePath = url.replace(/^file:(\/\/)?/, '');
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  return true;
}

export function getDbClient(): Client {
  if (!clientInstance) {
    const url = process.env.DATABASE_URL?.trim() || 'file:./data/curricle.db';
    const isLocalFile = ensureLocalDbDir(url);
    clientInstance = createClient({ url });
    if (isLocalFile) {
      // Enable WAL & busy timeout for reliable concurrent reads/writes on local SQLite
      void clientInstance.execute('PRAGMA journal_mode = WAL;').catch(() => {});
      void clientInstance.execute('PRAGMA busy_timeout = 5000;').catch(() => {});
    }
  }
  return clientInstance;
}

export function getDb(): LibSQLDatabase<typeof schema> {
  if (!dbInstance) {
    dbInstance = drizzle(getDbClient(), { schema });
  }
  return dbInstance;
}
