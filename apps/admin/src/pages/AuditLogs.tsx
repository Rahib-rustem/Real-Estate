// Thin wrapper page - actual logic is in modules/audit/views/AuditLogsView
import { AuditLogsView } from '../modules/audit';

export function AuditLogs() {
  return <AuditLogsView />;
}
