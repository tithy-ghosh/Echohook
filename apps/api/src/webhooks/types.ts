import type { HeaderMap } from '../common/headers';

// The shape of the request as it reaches our guard and controller.
export interface IncomingWebhookRequest {
  params: Record<string, string>;
  headers: HeaderMap;
  rawBody?: Buffer;
  source?: { id: string; signatureHeader: string; secretEncrypted: string };
}