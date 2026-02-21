import { Metadata } from 'next';

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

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
