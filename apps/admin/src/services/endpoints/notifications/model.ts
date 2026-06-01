

export interface Notification {
  id: string;
  type: 'info' | 'success' | 'warning' | 'error';
  category?: 'listing' | 'user' | 'system' | 'moderation' | 'transaction';
  title: string;
  message: string;
  read: boolean;
  createdAt: string;
  link?: string;
  metadata?: Record<string, unknown>;
}
