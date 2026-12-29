import { Inject, Injectable, NotFoundException } from '@nestjs/common';
import { and, eq } from 'drizzle-orm';
import { randomBytes } from 'crypto';
import type { CreateRouteInput, CreateSourceInput } from '@webhook-relay/shared';
import { DRIZZLE } from '../database/database.module';
import type { Db } from '../database/types';
import { routes, sources } from '../database/schema';
import { encryptSecret } from '../common/crypto';

// Columns we are allowed to return to API clients. Secrets are never listed here.
const publicSourceColumns = {
  id: sources.id,
  name: sources.name,
  signatureHeader: sources.signatureHeader,
  isActive: sources.isActive,
  createdAt: sources.createdAt,
};

const publicRouteColumns = {
  id: routes.id,
  sourceId: routes.sourceId,
  eventType: routes.eventType,
  targetUrl: routes.targetUrl,
  maxAttempts: routes.maxAttempts,
  isActive: routes.isActive,
  createdAt: routes.createdAt,
};

@Injectable()
export class SourcesService {
  constructor(@Inject(DRIZZLE) private readonly db: Db) {}

  async createSource(input: CreateSourceInput) {
    // We generate the secret, so it is strong. The sender gets it once, here.
    const secret = randomBytes(32).toString('hex');

    const [row] = await this.db
      .insert(sources)
      .values({
        name: input.name,
        signatureHeader: input.signatureHeader,
        secretEncrypted: encryptSecret(secret),
      })
      .returning(publicSourceColumns);

    return { ...row, secret }; // shown only once
  }

  async listSources() {
    return this.db.select(publicSourceColumns).from(sources);
  }

  /** Used by the webhook guard. Returns the full row, including the encrypted secret. */
  async findActiveSource(id: string) {
    const [row] = await this.db
      .select()
      .from(sources)
      .where(and(eq(sources.id, id), eq(sources.isActive, true)))
      .limit(1);
    return row ?? null;
  }

  async createRoute(sourceId: string, input: CreateRouteInput) {
    await this.requireSource(sourceId);

    const [row] = await this.db
      .insert(routes)
      .values({
        sourceId,
        eventType: input.eventType ?? null,
        targetUrl: input.targetUrl,
        targetSecretEncrypted: encryptSecret(input.targetSecret),
        maxAttempts: input.maxAttempts,
      })
      .returning(publicRouteColumns);

    return row;
  }

  async listRoutes(sourceId: string) {
    await this.requireSource(sourceId);
    return this.db
      .select(publicRouteColumns)
      .from(routes)
      .where(eq(routes.sourceId, sourceId));
  }

  private async requireSource(id: string) {
    const [row] = await this.db
      .select({ id: sources.id })
      .from(sources)
      .where(eq(sources.id, id))
      .limit(1);
    if (!row) {
      throw new NotFoundException('Source not found');
    }
    return row;
  }
}