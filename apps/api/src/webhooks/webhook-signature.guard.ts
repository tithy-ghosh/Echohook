import {
  CanActivate,
  ExecutionContext,
  Injectable,
  Logger,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { decryptSecret } from '../common/crypto';
import { getHeader } from '../common/headers';
import { SourcesService } from '../sources/sources.service';
import { verifySignature } from './signature';
import type { IncomingWebhookRequest } from './types';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/**
 * Runs BEFORE the controller. If the signature is wrong, the request
 * never reaches the business code and nothing is saved.
 */
@Injectable()
export class WebhookSignatureGuard implements CanActivate {
  private readonly logger = new Logger(WebhookSignatureGuard.name);

  constructor(private readonly sources: SourcesService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const req = context.switchToHttp().getRequest<IncomingWebhookRequest>();
    const sourceId = req.params.sourceId;

    if (!UUID_RE.test(sourceId)) {
      throw new NotFoundException('Source not found');
    }

    const source = await this.sources.findActiveSource(sourceId);
    if (!source) {
      throw new NotFoundException('Source not found or disabled');
    }

    if (!req.rawBody) {
      // Means rawBody: true is missing in main.ts. This is a server bug, not a client error.
      throw new Error('rawBody is missing. Check NestFactory.create options.');
    }

    const result = verifySignature({
      secret: decryptSecret(source.secretEncrypted),
      timestamp: getHeader(req.headers, 'x-webhook-timestamp'),
      signature: getHeader(req.headers, source.signatureHeader),
      rawBody: req.rawBody,
    });

    if (!result.ok) {
      // Log the real reason for us, but tell the sender nothing specific.
      this.logger.warn(`Rejected webhook for source ${sourceId}: ${result.reason}`);
      throw new UnauthorizedException('Invalid webhook signature');
    }

    req.source = source;
    return true;
  }
}