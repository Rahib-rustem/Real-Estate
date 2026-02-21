import { Metadata } from 'next';

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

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
