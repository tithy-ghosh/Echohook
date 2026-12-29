import 'dotenv/config';
import { defineConfig } from 'drizzle-kit';

// Migrations use the SESSION pooler (DATABASE_URL_DIRECT), not the transaction pooler.
// Schema tables are added in Phase 1.
export default defineConfig({
  dialect: 'postgresql',
  schema: './src/database/schema.ts',
  out: './drizzle',
  dbCredentials: {
    url: process.env.DATABASE_URL_DIRECT!,
  },
});