type AdminAction = {
  id: string;
  type: string;
  method: string;
  url: string;
  status?: number;
  timestamp: number;
  meta?: Record<string, unknown>;
};

const actionLog: AdminAction[] = [];
const errorGroups = new Map<string, { count: number; lastSeen: number }>();

function isDev() {
  return typeof import.meta !== 'undefined' && Boolean(import.meta.env?.DEV);
}

export function trackAdminAction(action: Omit<AdminAction, 'id' | 'timestamp'>) {
  const entry: AdminAction = {
    ...action,
    id: `${Date.now()}-${Math.random().toString(16).slice(2)}`,
    timestamp: Date.now(),
  };
  actionLog.push(entry);
  if (typeof window !== 'undefined') {
    (window as any).__adminActionLog__ = actionLog;
  }
  if (isDev()) {
    console.info('[admin-action]', entry.type, entry.method, entry.url, entry.status ?? '');
  }
}

export function logApiEvent(event: {
  phase: 'request' | 'response' | 'error';
  method?: string;
  url?: string;
  status?: number;
  durationMs?: number;
}) {
  if (!isDev()) return;
  const parts = [
    event.phase.toUpperCase(),
    event.method?.toUpperCase() || '',
    event.url || '',
    event.status ? `(${event.status})` : '',
    event.durationMs ? `${event.durationMs}ms` : '',
  ].filter(Boolean);
  console.debug('[api]', parts.join(' '));
}

export function logErrorGroup(error: Error, componentStack?: string, context?: string) {
  const signature = `${context || 'app'}:${error.name}:${error.message}`;
  const existing = errorGroups.get(signature);
  const next = {
    count: existing ? existing.count + 1 : 1,
    lastSeen: Date.now(),
  };
  errorGroups.set(signature, next);
  if (typeof window !== 'undefined') {
    (window as any).__adminErrorGroups__ = Array.from(errorGroups.entries());
  }
  if (isDev()) {
    console.error('[error-group]', signature, `count=${next.count}`, componentStack || '');
  }
}
