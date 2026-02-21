import { Metadata } from 'next';

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

export const metadata: Metadata = {
  title: 'Elan Yerləşdir',
  description: 'Apartments.az-da pulsuz elan yerləşdirin. Mənzil, ev, torpaq satış və kirayə elanlarınızı dərc edin.',
  openGraph: {
    title: 'Elan Yerləşdir | Apartments.az',
    description: 'Apartments.az-da pulsuz elan yerləşdirin.',
    url: `${baseUrl}/create`,
  },
  alternates: {
    canonical: `${baseUrl}/create`,
  },
};

export default function CreateLayout({ children }: { children: React.ReactNode }) {
  return children;
}
