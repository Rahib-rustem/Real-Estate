import { Metadata } from 'next';

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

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
