// Thin wrapper page - actual logic is in modules/newsletter/views/NewsletterSubscribersView
import { NewsletterSubscribersView } from '../modules/newsletter';

export function NewsletterSubscribers() {
  return <NewsletterSubscribersView />;
}
