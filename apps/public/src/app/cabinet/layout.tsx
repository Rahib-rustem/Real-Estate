import { Metadata } from 'next';
import { publicSiteBaseUrl } from '@/config/public-urls';

const baseUrl = publicSiteBaseUrl();

export const metadata: Metadata = {
  title: 'Kabinet',
  description: 'Şəxsi kabinetiniz. Elanlarınızı idarə edin, profilinizi yeniləyin və balansınızı artırın.',
  openGraph: {
    title: 'Kabinet | Apartments.az',
    description: 'Şəxsi kabinetiniz.',
    url: `${baseUrl}/cabinet`,
  },
  alternates: {
    canonical: `${baseUrl}/cabinet`,
  },
  robots: {
    index: false,
  },
};

export default function CabinetLayout({ children }: { children: React.ReactNode }) {
  return children;
}
