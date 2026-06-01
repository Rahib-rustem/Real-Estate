import type { User } from '@apartments/shared';

export interface AuthResponse {
  user: User;
  accessToken: string;
  refreshToken?: string;
}
