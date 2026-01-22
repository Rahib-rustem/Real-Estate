import { Module, Global } from '@nestjs/common';
import { APP_INTERCEPTOR } from '@nestjs/core';
import { SanitizeService } from './sanitize.service';
import { SanitizeInterceptor } from './sanitize.interceptor';

@Global()
@Module({
  providers: [
    SanitizeService,
    {
      provide: APP_INTERCEPTOR,
      useClass: SanitizeInterceptor,
    },
  ],
  exports: [SanitizeService],
})
export class SanitizeModule {}
