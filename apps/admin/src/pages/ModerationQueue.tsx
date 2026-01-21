// Thin wrapper page - actual logic is in modules/moderation/views/ModerationQueueView
import { ModerationQueueView } from '../modules/moderation';

export function ModerationQueue() {
  return <ModerationQueueView />;
}
