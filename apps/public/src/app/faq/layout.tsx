import { Metadata } from 'next';

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

export const metadata: Metadata = {
  title: 'Tez-tez Verilən Suallar',
  description: 'Apartments.az platforması haqqında ən çox soruşulan suallar və cavablar. Elan yerləşdirmə, ödəniş, agentlik hesabı və digər mövzular.',
  openGraph: {
    title: 'Tez-tez Verilən Suallar | Apartments.az',
    description: 'Apartments.az platforması haqqında ən çox soruşulan suallar və cavablar.',
    url: `${baseUrl}/faq`,
  },
  alternates: {
    canonical: `${baseUrl}/faq`,
  },
};

export default function FAQLayout({ children }: { children: React.ReactNode }) {
  return children;
}
