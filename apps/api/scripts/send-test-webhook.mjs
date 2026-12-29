// Usage:
//   node scripts/send-test-webhook.mjs <sourceId> <secret>            -> valid request
//   node scripts/send-test-webhook.mjs <sourceId> <secret> <eventId>  -> use a fixed event id (for duplicate test)
//   add --tamper  -> body changed after signing (should get 401)
//   add --stale   -> timestamp one hour old (should get 401)

import { createHmac, randomUUID } from 'node:crypto';

const [sourceId, secret, eventIdArg] = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const flags = process.argv.slice(2);

if (!sourceId || !secret) {
  console.error('Usage: node scripts/send-test-webhook.mjs <sourceId> <secret> [eventId]');
  process.exit(1);
}

const base = process.env.API_URL ?? 'http://localhost:3000';
const eventId = eventIdArg ?? `evt_${randomUUID()}`;

const body = JSON.stringify({ type: 'payment.success', amount: 500, currency: 'BDT' });
const nowSeconds = Math.floor(Date.now() / 1000);
const timestamp = String(flags.includes('--stale') ? nowSeconds - 3600 : nowSeconds);

// Sign the ORIGINAL body
const signature = createHmac('sha256', secret)
  .update(`${timestamp}.${body}`)
  .digest('hex');

// Optionally send a modified body (signature will no longer match)
const sentBody = flags.includes('--tamper') ? body.replace('500', '999') : body;

const res = await fetch(`${base}/webhooks/${sourceId}`, {
  method: 'POST',
  headers: {
    'content-type': 'application/json',
    'x-webhook-id': eventId,
    'x-webhook-timestamp': timestamp,
    'x-webhook-signature': `sha256=${signature}`,
  },
  body: sentBody,
});

console.log(`Event id: ${eventId}`);
console.log(`Status:   ${res.status}`);
console.log(`Response: ${await res.text()}`);