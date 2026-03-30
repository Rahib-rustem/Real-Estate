import { Metadata } from 'next';
import { publicSiteBaseUrl } from '@/config/public-urls';

const baseUrl = publicSiteBaseUrl();

export const metadata: Metadata = {
  title: 'İstifadə Şərtləri',
  description: 'Apartments.az platformasının istifadə şərtləri və qaydaları.',
  openGraph: {
    title: 'İstifadə Şərtləri | Apartments.az',
    description: 'Apartments.az platformasının istifadə şərtləri.',
    url: `${baseUrl}/terms`,
  },
  alternates: {
    canonical: `${baseUrl}/terms`,
  },
};

export default function TermsLayout({ children }: { children: React.ReactNode }) {
  return children;
}
