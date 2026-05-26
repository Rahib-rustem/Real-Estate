'use client';

import { useState, useMemo } from 'react';
import { Button } from '@/design-system';
import { useI18n } from '@/shared/contexts/I18nContext';

const FAQ_COUNT = 12;

interface FAQItem {
  question: string;
  answer: string;
}

function FAQAccordion({ faq, isOpen, onToggle }: { faq: FAQItem; isOpen: boolean; onToggle: () => void }) {
  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <Button
        variant="ghost"
        size="lg"
        onClick={onToggle}
        className="w-full justify-between px-6 py-4 rounded-none"
      >
        <span className="font-semibold text-gray-900">{faq.question}</span>
        <svg
          className={`w-5 h-5 text-gray-500 transition-transform shrink-0 ${isOpen ? 'rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </Button>
      {isOpen && (
        <div className="px-6 py-4 bg-gray-50 border-t border-gray-200">
          <p className="text-gray-700">{faq.answer}</p>
        </div>
      )}
    </div>
  );
}

export default function FAQPage() {
  const [openIndex, setOpenIndex] = useState<number | null>(null);
  const { t } = useI18n();

  const faqs = useMemo<FAQItem[]>(() => {
    return Array.from({ length: FAQ_COUNT }, (_, i) => ({
      question: t(`faqItems.${i}.question`),
      answer: t(`faqItems.${i}.answer`),
    }));
  }, [t]);

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-display-md font-bold text-gray-900 mb-4">{t('faq.title')}</h1>
          <p className="text-body-lg text-gray-600">
            {t('faq.subtitle')}
          </p>
        </div>

        {/* FAQ List */}
        <div className="space-y-4 mb-12">
          {faqs.map((faq, index) => (
            <FAQAccordion
              key={index}
              faq={faq}
              isOpen={openIndex === index}
              onToggle={() => setOpenIndex(openIndex === index ? null : index)}
            />
          ))}
        </div>

        {/* Contact CTA */}
        <div className="bg-primary-50 border border-primary-200 rounded-lg p-8 text-center">
          <h2 className="text-h2 font-bold text-gray-900 mb-2">{t('faq.contactCta')}</h2>
          <p className="text-gray-600 mb-4">
            {t('faq.contactCtaSubtitle')}
          </p>
          <Button href="/contact" variant="primary" size="lg">
            {t('faq.contactButton')}
          </Button>
        </div>
      </div>
    </div>
  );
}
