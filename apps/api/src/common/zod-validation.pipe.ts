import { BadRequestException, PipeTransform } from '@nestjs/common';

// Accepts any object with a zod-like safeParse method, so the api does not
// need to depend on zod directly (zod lives in the shared package).
interface SchemaLike<T> {
  safeParse(value: unknown):
    | { success: true; data: T }
    | { success: false; error: { flatten(): unknown } };
}

export class ZodValidationPipe<T> implements PipeTransform {
  constructor(private readonly schema: SchemaLike<T>) {}

  transform(value: unknown): T {
    const result = this.schema.safeParse(value);
    if (!result.success) {
      throw new BadRequestException(result.error.flatten());
    }
    return result.data;
  }
}