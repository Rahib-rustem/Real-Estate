/**
 * FAQ data - shared for page content and server-rendered schema
 */
export interface FAQItem {
  question: string;
  answer: string;
}

export const faqs: FAQItem[] = [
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
