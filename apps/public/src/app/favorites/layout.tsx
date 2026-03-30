import { Metadata } from 'next';
import { publicSiteBaseUrl } from '@/config/public-urls';

const baseUrl = publicSiteBaseUrl();

export const metadata: Metadata = {
  title: 'Seçilmişlər',
  description: 'Seçilmiş elanlarınız. Bəyəndiyiniz mənzil, ev və torpaq elanlarını burada görə bilərsiniz.',
  openGraph: {
    title: 'Seçilmişlər | Apartments.az',
    description: 'Seçilmiş elanlarınız.',
    url: `${baseUrl}/favorites`,
  },
  alternates: {
    canonical: `${baseUrl}/favorites`,
  },
  robots: {
    index: false,
  },
};

export default function FavoritesLayout({ children }: { children: React.ReactNode }) {
  return children;
}
