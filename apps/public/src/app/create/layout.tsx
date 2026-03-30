import { Metadata } from 'next';
import { publicSiteBaseUrl } from '@/config/public-urls';

const baseUrl = publicSiteBaseUrl();

export const metadata: Metadata = {
  title: 'Elan Yerləşdir',
  description: 'Apartments.az-da pulsuz elan yerləşdirin. Mənzil, ev, torpaq satış və kirayə elanlarınızı dərc edin.',
  openGraph: {
    title: 'Elan Yerləşdir | Apartments.az',
    description: 'Apartments.az-da pulsuz elan yerləşdirin.',
    url: `${baseUrl}/create`,
  },
  alternates: {
    canonical: `${baseUrl}/create`,
  },
};

export default function CreateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
