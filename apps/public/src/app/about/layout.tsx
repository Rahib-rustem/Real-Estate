import { Metadata } from 'next';

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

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
