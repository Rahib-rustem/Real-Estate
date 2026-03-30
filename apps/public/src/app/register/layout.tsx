import { Metadata } from 'next';
import { publicSiteBaseUrl } from '@/config/public-urls';

const baseUrl = publicSiteBaseUrl();

export const metadata: Metadata = {
  title: 'Qeydiyyat',
  description: 'Apartments.az-da qeydiyyatdan keçin. Pulsuz hesab yaradın və elanlarınızı yerləşdirin.',
  openGraph: {
    title: 'Qeydiyyat | Apartments.az',
    description: 'Apartments.az-da qeydiyyatdan keçin.',
    url: `${baseUrl}/register`,
  },
  alternates: {
    canonical: `${baseUrl}/register`,
  },
  robots: {
    index: false,
  },
};

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return children;
}
