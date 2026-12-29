import {
  CanActivate,
  ExecutionContext,
  Injectable,
  UnauthorizedException,
} from '@nestjs/common';
import { timingSafeEqual } from 'crypto';
import { requireEnv } from '../config/env';
import { getHeader, HeaderMap } from './headers';

// Protects source and route management. Only you should be able to create sources.
@Injectable()
export class AdminKeyGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest<{ headers: HeaderMap }>();
    const provided = getHeader(req.headers, 'x-admin-key');
    const expected = requireEnv('ADMIN_API_KEY');

    if (!provided) {
      throw new UnauthorizedException();
    }

    const a = Buffer.from(provided);
    const b = Buffer.from(expected);
    if (a.length !== b.length || !timingSafeEqual(a, b)) {
      throw new UnauthorizedException();
    }
    return true;
  }
}