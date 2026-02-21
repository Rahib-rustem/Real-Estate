'use client';

import { useState } from 'react';
import Link from 'next/link';
import { generateFAQSchema } from '@/shared/utils/structured-data';

interface FAQItem {
  question: string;
  answer: string;
}

const faqs: FAQItem[] = [
  {
    question: 'Elan necə yerləşdirə bilərəm?',
    answer:
      'Elan yerləşdirmək üçün saytda qeydiyyatdan keçin, "Elan yerləşdir" düyməsini klikləyin və formanı doldurun. Elanınız yoxlanıldıqdan sonra saytda dərc olunacaq.',
  },
  {
    question: 'Elanın qiyməti nə qədərdir?',
    answer:
      'Adi elanlar pulsuz yerləşdirilir və 60 gün müddətində aktiv qalır. Premium xidmətlər (vurğulama, seçilmiş elan, ən yuxarı yerləşdirmə) əlavə ödənişlidir.',
  },
  {
    question: 'Elanım nə vaxt dərc olunacaq?',
    answer:
      'Elanlar avtomatik yoxlama sistemindən keçdikdən sonra dərhal dərc olunur. Bəzi hallarda manual yoxlama tələb oluna bilər ki, bu da 2-24 saat arası çəkə bilər.',
  },
  {
    question: 'Elanımı necə redaktə edə bilərəm?',
    answer:
      'Kabinetinizə daxil olun, "Elanlarım" bölməsinə keçin və redaktə etmək istədiyiniz elanın yanındakı "Redaktə et" düyməsini klikləyin.',
  },
  {
    question: 'Elanımı necə silə bilərəm?',
    answer:
      'Kabinetinizdə "Elanlarım" bölməsində elanın yanındakı "Sil" düyməsini istifadə edə bilərsiniz. Silinmiş elanlar bərpa edilə bilməz.',
  },
  {
    question: 'Promosyon xidmətləri nədir?',
    answer:
      'Promosyon xidmətləri elanınızın daha çox görünməsinə kömək edir: Vurğulama (3 AZN/həftə), Seçilmiş elan (5 AZN/həftə), Ən yuxarı yerləşdirmə (10 AZN/həftə).',
  },
  {
    question: 'Ödəniş üsulları hansılardır?',
    answer:
      'Bank kartları (Visa, Mastercard) ilə Kapital Bank vasitəsilə təhlükəsiz ödəniş edə bilərsiniz. Həmçinin şəxsi hesab balansından və Portmanat ilə ödəniş mümkündür.',
  },
  {
    question: 'Agentlik hesabı necə yaradılır?',
    answer:
      'Agentlik hesabı yaratmaq üçün bizimlə əlaqə saxlayın. Agentliklər öz agentlərini əlavə edə və elanları idarə edə bilərlər.',
  },
  {
    question: 'Elan müddəti bitdikdə nə olur?',
    answer:
      'Elan müddəti (60 gün) bitdikdə avtomatik olaraq arxivləşir. Elanı kabinetinizdən yeniləyə bilərsiniz.',
  },
  {
    question: 'Telefon nömrəmi necə gizlədə bilərəm?',
    answer:
      'Hal-hazırda telefon nömrəsi gizlətmə funksiyası yoxdur. Bütün elanlar əlaqə məlumatı ilə dərc olunur.',
  },
  {
    question: 'Elanımda problem var, nə etməliyəm?',
    answer:
      'Hər hansı problem yaşasanız, "Əlaqə" səhifəsindən bizimlə əlaqə saxlayın və ya support@apartments.az ünvanına email göndərin.',
  },
  {
    question: 'Spam/yanlış elan necə şikayət edə bilərəm?',
    answer:
      'Hər bir elanın səhifəsində "Şikayət et" düyməsi var. Şikayətlər 24 saat ərzində yoxlanılır.',
  },
];

function FAQAccordion({ faq, isOpen, onToggle }: { faq: FAQItem; isOpen: boolean; onToggle: () => void }) {
  return (
    <div className="border border-gray-200 rounded-lg overflow-hidden">
      <button
        onClick={onToggle}
        className="w-full px-6 py-4 text-left flex items-center justify-between hover:bg-gray-50 transition-colors"
      >
        <span className="font-semibold text-gray-900">{faq.question}</span>
        <svg
          className={`w-5 h-5 text-gray-500 transition-transform ${isOpen ? 'transform rotate-180' : ''}`}
          fill="none"
          stroke="currentColor"
          viewBox="0 0 24 24"
        >
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" />
        </svg>
      </button>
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

  const faqSchema = generateFAQSchema(faqs);

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="text-center mb-12">
          <h1 className="text-4xl font-bold text-gray-900 mb-4">Tez-tez verilən suallar</h1>
          <p className="text-lg text-gray-600">
            Platformamız haqqında ən çox soruşulan sualların cavabları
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
        <div className="bg-blue-50 border border-blue-200 rounded-lg p-8 text-center">
          <h2 className="text-2xl font-bold text-gray-900 mb-2">Cavabını tapa bilmədiniz?</h2>
          <p className="text-gray-600 mb-4">
            Sualınız varsa, bizimlə əlaqə saxlayın və ən qısa zamanda cavab verəcəyik.
          </p>
          <Link
            href="/contact"
            className="inline-block px-6 py-3 bg-blue-600 text-white font-semibold rounded-lg hover:bg-blue-700 transition-colors"
          >
            Bizimlə əlaqə saxlayın
          </Link>
        </div>
      </div>
    </div>
  );
}
