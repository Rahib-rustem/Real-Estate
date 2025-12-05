import { createParamDecorator, ExecutionContext } from '@nestjs/common';
import { Customer, AdminUser } from '@apartments/database';

export const CurrentUser = createParamDecorator(
  (data: unknown, ctx: ExecutionContext): Customer | AdminUser => {
    const request = ctx.switchToHttp().getRequest();
    return request.user;
  },
);

