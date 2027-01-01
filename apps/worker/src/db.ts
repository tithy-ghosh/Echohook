import postgres from 'postgres';
import { requireEnv } from './config';

// Worker uses raw SQL through postgres.js. It does not import the api's Drizzle schema.
// (See ADR 005. Later we can move the schema into a shared db package.)
export const sql = postgres(requireEnv('DATABASE_URL'), {
  ssl: 'require',
  prepare: false, // required for the Supabase transaction pooler
});