import { Metadata } from 'next';
import { publicSiteBaseUrl } from '@/config/public-urls';

const baseUrl = publicSiteBaseUrl();

export const metadata: Metadata = {
  title: 'Paketlər',
  description: 'Apartments.az promosyon paketləri. Elanınızı vurğulayın, seçilmiş edin və ya ən yuxarı yerləşdirin.',
  openGraph: {
    title: 'Paketlər | Apartments.az',
    description: 'Apartments.az promosyon paketləri.',
    url: `${baseUrl}/packages`,
  },
  alternates: {
    canonical: `${baseUrl}/packages`,
  },
};

export default function PackagesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
