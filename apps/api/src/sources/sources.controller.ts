import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import {
  createRouteSchema,
  createSourceSchema,
  type CreateRouteInput,
  type CreateSourceInput,
} from '@webhook-relay/shared';
import { AdminKeyGuard } from '../common/admin-key.guard';
import { ZodValidationPipe } from '../common/zod-validation.pipe';
import { SourcesService } from './sources.service';

@Controller('sources')
@UseGuards(AdminKeyGuard) // every route here needs the x-admin-key header
export class SourcesController {
  constructor(private readonly sources: SourcesService) {}

  @Post()
  create(@Body(new ZodValidationPipe(createSourceSchema)) body: CreateSourceInput) {
    return this.sources.createSource(body);
  }

  @Get()
  list() {
    return this.sources.listSources();
  }

  @Post(':sourceId/routes')
  createRoute(
    @Param('sourceId', ParseUUIDPipe) sourceId: string,
    @Body(new ZodValidationPipe(createRouteSchema)) body: CreateRouteInput,
  ) {
    return this.sources.createRoute(sourceId, body);
  }

  @Get(':sourceId/routes')
  listRoutes(@Param('sourceId', ParseUUIDPipe) sourceId: string) {
    return this.sources.listRoutes(sourceId);
  }
}