// Thin wrapper page - actual logic is in modules/users/views/UserManagementView
import { UserManagementView } from '../modules/users/views/UserManagementView';

export function UserManagement() {
  return <UserManagementView />;
}
