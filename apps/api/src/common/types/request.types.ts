/**
 * Request types - extended Express Request with auth context.
 */
import type { Request } from 'express';
import type { AuthenticatedUser } from './api.types';

/** Request with optional user (from JWT/auth guard) */
export interface AuthenticatedRequest extends Request {
  user?: AuthenticatedUser;
}

/** Request with correlation/request ID (from middleware) */
export interface RequestWithCorrelationId extends Request {
  correlationId?: string;
  requestId?: string;
}
