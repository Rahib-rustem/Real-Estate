import { Metadata } from 'next';
import { publicSiteBaseUrl } from '@/config/public-urls';

const baseUrl = publicSiteBaseUrl();

export const metadata: Metadata = {
  title: 'Məxfilik Siyasəti',
  description: 'Apartments.az platformasının məxfilik siyasəti. Şəxsi məlumatlarınızın qorunması haqqında.',
  openGraph: {
    title: 'Məxfilik Siyasəti | Apartments.az',
    description: 'Apartments.az platformasının məxfilik siyasəti.',
    url: `${baseUrl}/privacy`,
  },
  alternates: {
    canonical: `${baseUrl}/privacy`,
  },
};

export default function PrivacyLayout({ children }: { children: React.ReactNode }) {
  return children;
}
