import { Metadata } from 'next';
import { generateFAQSchema } from '@/shared/utils/structured-data';
import { faqs } from './faqs-data';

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
  const faqSchema = generateFAQSchema(faqs);

  return (
    <>
      {/* FAQ schema - server-rendered for crawlers */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      {children}
    </>
  );
}
