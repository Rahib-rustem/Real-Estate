import { Metadata } from 'next';
import { publicSiteBaseUrl } from '@/config/public-urls';

const baseUrl = publicSiteBaseUrl();

export const metadata: Metadata = {
  title: 'Daxil ol',
  description: 'Apartments.az hesabınıza daxil olun. Elanlarınızı idarə edin və yeni elanlar yerləşdirin.',
  openGraph: {
    title: 'Daxil ol | Apartments.az',
    description: 'Apartments.az hesabınıza daxil olun.',
    url: `${baseUrl}/login`,
  },
  alternates: {
    canonical: `${baseUrl}/login`,
  },
  robots: {
    index: false,
  },
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
