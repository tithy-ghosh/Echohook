import { Global, Module } from '@nestjs/common';
import { drizzle, PostgresJsDatabase } from 'drizzle-orm/postgres-js';
import postgres, { Sql } from 'postgres';
import { requireEnv } from '../config/env';
import { schema } from './schema';

// Injection tokens (Symbols avoid name clashes)
export const PG_CLIENT = Symbol('PG_CLIENT');
export const DRIZZLE = Symbol('DRIZZLE');

@Global()
@Module({
  providers: [
    {
      provide: PG_CLIENT,
      useFactory: (): Sql =>
        postgres(requireEnv('DATABASE_URL'), {
          ssl: 'require',  // Supabase requires SSL
          prepare: false,  // REQUIRED for Supabase transaction pooler (port 6543)
        }),
    },
    {
      provide: DRIZZLE,
      inject: [PG_CLIENT],
      useFactory: (client: Sql): PostgresJsDatabase<typeof schema> =>
        drizzle(client, { schema }),
    },
  ],
  exports: [PG_CLIENT, DRIZZLE],
})
export class DatabaseModule {}