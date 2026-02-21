import { Metadata } from 'next';

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

export const metadata: Metadata = {
  title: 'Əlaqə',
  description: 'Apartments.az ilə əlaqə saxlayın. Suallarınız, təklifləriniz və şikayətləriniz üçün bizimlə əlaqə saxlayın.',
  openGraph: {
    title: 'Əlaqə | Apartments.az',
    description: 'Apartments.az ilə əlaqə saxlayın.',
    url: `${baseUrl}/contact`,
  },
  alternates: {
    canonical: `${baseUrl}/contact`,
  },
};

export default function ContactLayout({ children }: { children: React.ReactNode }) {
  return children;
}
