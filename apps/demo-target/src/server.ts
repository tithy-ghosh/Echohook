import 'dotenv/config';
import { createServer } from 'node:http';
import { timingSafeEqual } from 'node:crypto';
import { computeSignature } from '@webhook-relay/shared';

const PORT = Number(process.env.DEMO_PORT ?? 4000);
const SECRET = process.env.TARGET_SECRET ?? '';
const FAIL_MODE = process.env.FAIL_MODE === 'true';
const MAX_SKEW_SECONDS = 300;

if (!SECRET) {
  throw new Error('TARGET_SECRET is required in apps/demo-target/.env');
}

const server = createServer((req, res) => {
  const chunks: Buffer[] = [];
  req.on('data', (chunk: Buffer) => chunks.push(chunk));

  req.on('end', () => {
    const rawBody = Buffer.concat(chunks);
    const timestamp = String(req.headers['x-relay-timestamp'] ?? '');
    const received = String(req.headers['x-relay-signature'] ?? '');

    const now = Math.floor(Date.now() / 1000);
    const fresh = Math.abs(now - Number(timestamp)) <= MAX_SKEW_SECONDS;

    const expected = Buffer.from(computeSignature(SECRET, timestamp, rawBody));
    const actual = Buffer.from(received);
    const valid = fresh && expected.length === actual.length && timingSafeEqual(expected, actual);

    console.log(
      `[${new Date().toISOString()}] id=${req.headers['x-relay-id']} valid=${valid} body=${rawBody.toString('utf8')}`,
    );

    if (!valid) {
      res.writeHead(401, { 'content-type': 'text/plain' });
      res.end('invalid signature');
      return;
    }

    if (FAIL_MODE) {
      res.writeHead(500, { 'content-type': 'text/plain' });
      res.end('simulated failure');
      return;
    }

    res.writeHead(200, { 'content-type': 'application/json' });
    res.end(JSON.stringify({ ok: true }));
  });
});

server.listen(PORT, () => {
  console.log(`Demo target listening on http://localhost:${PORT}/hook`);
});