import { Metadata } from 'next';

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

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
