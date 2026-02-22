import { Metadata } from 'next';
import { generateFAQSchema } from '@/shared/utils/structured-data';
import { getTranslation } from '@/lib/apartments-shared';

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

const FAQ_COUNT = 12;

function getFAQsForSchema() {
  const translations = getTranslation('az');
  const faqItems = (translations as any).faqItems;
  if (!faqItems) return [];
  return Array.from({ length: FAQ_COUNT }, (_, i) => ({
    question: faqItems[i]?.question || '',
    answer: faqItems[i]?.answer || '',
  })).filter((faq) => faq.question && faq.answer);
}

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
  const faqs = getFAQsForSchema();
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
