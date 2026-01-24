// Thin wrapper page - actual logic is in modules/transactions/views/TransactionsView
import { TransactionsView } from '../modules/transactions';

export function Transactions() {
  return <TransactionsView />;
}

export default Transactions;
