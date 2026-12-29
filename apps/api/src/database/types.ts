import type { PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import type { schema } from './schema';

// Shorthand used by services when injecting the Drizzle client.
export type Db = PostgresJsDatabase<typeof schema>;