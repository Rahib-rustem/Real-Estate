import { Metadata } from 'next';

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

export const metadata: Metadata = {
  title: 'Daxil ol',
  description: 'Apartments.az hesabınıza daxil olun. Elanlarınızı idarə edin və yeni elanlar yerləşdirin.',
  openGraph: {
    title: 'Daxil ol | Apartments.az',
    description: 'Apartments.az hesabınıza daxil olun.',
    url: `${baseUrl}/login`,
  },
  alternates: {
    canonical: `${baseUrl}/login`,
  },
  robots: {
    index: false,
  },
};

export default function LoginLayout({ children }: { children: React.ReactNode }) {
  return children;
}
