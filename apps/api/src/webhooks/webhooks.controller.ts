import { Controller, HttpCode, HttpStatus, Param, Post, Req, UseGuards } from '@nestjs/common';
import { WebhookSignatureGuard } from './webhook-signature.guard';
import { WebhooksService } from './webhooks.service';
import type { IncomingWebhookRequest } from './types';

@Controller('webhooks')
@UseGuards(WebhookSignatureGuard)
export class WebhooksController {
  constructor(private readonly webhooks: WebhooksService) {}

  @Post(':sourceId')
  @HttpCode(HttpStatus.ACCEPTED) // 202: "received, processing happens later"
  async receive(@Param('sourceId') sourceId: string, @Req() req: IncomingWebhookRequest) {
    // The guard already checked rawBody exists, so the non-null assertion is safe.
    return this.webhooks.ingest({
      sourceId,
      rawBody: req.rawBody!,
      headers: req.headers,
    });
  }
}