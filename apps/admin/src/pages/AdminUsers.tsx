// Thin wrapper page - actual logic is in modules/users/views/AdminUsersView
import { AdminUsersView } from '../modules/users/views/AdminUsersView';

export function AdminUsers() {
  return <AdminUsersView />;
}
