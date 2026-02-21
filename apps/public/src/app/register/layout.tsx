import { Metadata } from 'next';

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

export const metadata: Metadata = {
  title: 'Qeydiyyat',
  description: 'Apartments.az-da qeydiyyatdan keçin. Pulsuz hesab yaradın və elanlarınızı yerləşdirin.',
  openGraph: {
    title: 'Qeydiyyat | Apartments.az',
    description: 'Apartments.az-da qeydiyyatdan keçin.',
    url: `${baseUrl}/register`,
  },
  alternates: {
    canonical: `${baseUrl}/register`,
  },
  robots: {
    index: false,
  },
};

export default function RegisterLayout({ children }: { children: React.ReactNode }) {
  return children;
}
