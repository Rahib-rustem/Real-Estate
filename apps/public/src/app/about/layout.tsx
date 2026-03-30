import { Metadata } from 'next';
import { publicSiteBaseUrl } from '@/config/public-urls';

const baseUrl = publicSiteBaseUrl();

export const metadata: Metadata = {
  title: 'Haqqımızda',
  description: 'Apartments.az - Azərbaycanın ən böyük daşınmaz əmlak platforması haqqında məlumat.',
  openGraph: {
    title: 'Haqqımızda | Apartments.az',
    description: 'Apartments.az - Azərbaycanın ən böyük daşınmaz əmlak platforması haqqında məlumat.',
    url: `${baseUrl}/about`,
  },
  alternates: {
    canonical: `${baseUrl}/about`,
  },
};

export default function AboutLayout({ children }: { children: React.ReactNode }) {
  return children;
}
