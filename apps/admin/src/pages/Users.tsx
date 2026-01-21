// Thin wrapper page - actual logic is in modules/users/views/UsersView
import { UsersView } from '../modules/users/views/UsersView';

export function Users() {
  return <UsersView />;
}
