import { drizzle } from 'drizzle-orm/libsql';
import { createClient } from '@libsql/client';
import * as schema from './schema';

// Create the libsql client
const client = createClient({
  url: import.meta.env.TURSO_DATABASE_URL ?? process.env.TURSO_DATABASE_URL!,
  authToken: import.meta.env.TURSO_AUTH_TOKEN ?? process.env.TURSO_AUTH_TOKEN,
});

// Create the drizzle database instance
export const db = drizzle(client, { schema });

// Re-export schema for convenience
export * from './schema';
