import { Module } from '@nestjs/common';
import { AdminKeyGuard } from '../common/admin-key.guard';
import { SourcesController } from './sources.controller';
import { SourcesService } from './sources.service';

@Module({
  controllers: [SourcesController],
  providers: [SourcesService, AdminKeyGuard],
  exports: [SourcesService], // webhooks module needs this for the signature guard
})
export class SourcesModule {}