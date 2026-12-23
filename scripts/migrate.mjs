import fs from 'node:fs';
import path from 'node:path';
import { createClient } from '@libsql/client';
import { drizzle } from 'drizzle-orm/libsql';
import { migrate } from 'drizzle-orm/libsql/migrator';

const url = process.env.DATABASE_URL?.trim() || 'file:./data/curricle.db';
if (url.startsWith('file:') && !url.includes(':memory:')) {
  const filePath = url.replace(/^file:(\/\/)?/, '');
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
}

const client = createClient({ url });
const db = drizzle(client);

await migrate(db, { migrationsFolder: './drizzle' });
client.close();
console.log(`SQLite migrations applied (${url}).`);
