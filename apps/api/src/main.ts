import 'dotenv/config'; // must be first: loads .env before any module reads process.env
import { NestFactory } from '@nestjs/core';
import { AppModule } from './app.module';

async function bootstrap() {
  // rawBody: true keeps the unparsed request body, needed for HMAC verification in Phase 1
  const app = await NestFactory.create(AppModule, { rawBody: true });

  const port = Number(process.env.PORT ?? 3000);
  await app.listen(port);
  console.log(`API running on http://localhost:${port}`);
}

bootstrap();