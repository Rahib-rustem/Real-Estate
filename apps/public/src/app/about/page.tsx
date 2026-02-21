import { Metadata } from 'next';
import { generateOrganizationSchema, generateBreadcrumbSchema } from '@/shared/utils/structured-data';
import { Container } from '@/design-system/layouts';
import { Card } from '@/design-system/components/Card';
import { Alert } from '@/design-system/components/Alert';

export const metadata: Metadata = {
  title: 'Haqqımızda | Apartments.az',
  description: 'Apartments.az - Azərbaycanın ən böyük və etibarlı daşınmaz əmlak platforması. Missiyamız, viziyamız və üstünlüklərimiz haqqında məlumat.',
  openGraph: {
    title: 'Haqqımızda | Apartments.az',
    description: 'Azərbaycanın ən böyük və etibarlı daşınmaz əmlak platforması haqqında məlumat.',
    type: 'website',
  },
};

export default function AboutPage() {
  const organizationSchema = generateOrganizationSchema();
  const breadcrumbSchema = generateBreadcrumbSchema([
    { name: 'Ana səhifə', url: '/' },
    { name: 'Haqqımızda', url: '/about' },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(organizationSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <div className="min-h-screen bg-gray-50 py-12">
        <Container size="sm" padding="default">
          <Card className="p-8" variant="elevated">
            <h1 className="text-4xl font-bold text-gray-900 mb-6">Haqqımızda</h1>

            <div className="prose prose-blue max-w-none space-y-6 text-gray-700">
              <p className="text-lg">
                Azərbaycanın ən böyük və etibarlı daşınmaz əmlak platformasına xoş gəlmisiniz!
              </p>

              <h2 className="text-2xl font-bold text-gray-900 mt-8">Missiyamız</h2>
              <p>
                Missiyamız Azərbaycanda daşınmaz əmlak alqı-satqısını və icarəsini asanlaşdırmaq, şəffaf və
                təhlükəsiz mühit yaratmaqdır. Biz hər kəsin arzularındakı mənzili və ya əmlakı tapa bilməsi
                üçün müasir texnologiyalardan istifadə edirik.
              </p>

              <h2 className="text-2xl font-bold text-gray-900 mt-8">Viziyamız</h2>
              <p>
                Azərbaycanda daşınmaz əmlak bazarında rəqəmsal transformasiyanın lider platforması olmaq və
                hər bir ailənin ev sahibi olmaq arzusunun həyata keçməsinə kömək etmək.
              </p>

              <h2 className="text-2xl font-bold text-gray-900 mt-8">Üstünlüklərimiz</h2>
              <ul className="list-disc pl-6 space-y-2">
                <li>
                  <strong>Geniş seçim:</strong> Minlərlə mənzil, ev, torpaq və kommersiya obyektləri
                </li>
                <li>
                  <strong>Təhlükəsiz platform:</strong> Müasir təhlükəsizlik texnologiyaları
                </li>
                <li>
                  <strong>Rahat axtarış:</strong> Qabaqcıl filtrlər və xəritə axtarışı
                </li>
                <li>
                  <strong>Yoxlanmış elanlar:</strong> Hər elan avtomatik və manual yoxlamadan keçir
                </li>
                <li>
                  <strong>Mobil tətbiq:</strong> İstənilən yerdən əlçatan
                </li>
                <li>
                  <strong>Peşəkar dəstək:</strong> 7/24 müştəri xidməti
                </li>
              </ul>

              <h2 className="text-2xl font-bold text-gray-900 mt-8">Niyə bizi seçməlisiniz?</h2>
              <Alert variant="info" className="my-4">
              <p className="font-semibold mb-2">Pulsuz elan yerləşdirmə</p>
              <p>60 günlük pulsuz elan müddəti və əlavə promosyon xidmətləri</p>
            </Alert>

              <Alert variant="success" className="my-4">
                <p className="font-semibold mb-2">Yoxlanmış agentliklər</p>
                <p>Yalnız təsdiqlənmiş və etibarlı agentliklərlə əməkdaşlıq</p>
              </Alert>

              <Alert variant="info" className="my-4">
                <p className="font-semibold mb-2">Şəffaf qiymətlər</p>
                <p>Gizli ödənişlər yoxdur, bütün qiymətlər aydın göstərilir</p>
              </Alert>

              <h2 className="text-2xl font-bold text-gray-900 mt-8">Statistika</h2>
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 my-6">
                <div className="text-center p-4 bg-gray-50 rounded-lg">
                  <div className="text-3xl font-bold text-blue-600">10,000+</div>
                  <div className="text-sm text-gray-600 mt-1">Aktiv elan</div>
                </div>
                <div className="text-center p-4 bg-gray-50 rounded-lg">
                  <div className="text-3xl font-bold text-green-600">5,000+</div>
                  <div className="text-sm text-gray-600 mt-1">İstifadəçi</div>
                </div>
                <div className="text-center p-4 bg-gray-50 rounded-lg">
                  <div className="text-3xl font-bold text-purple-600">200+</div>
                  <div className="text-sm text-gray-600 mt-1">Agentlik</div>
                </div>
                <div className="text-center p-4 bg-gray-50 rounded-lg">
                  <div className="text-3xl font-bold text-orange-600">50+</div>
                  <div className="text-sm text-gray-600 mt-1">Şəhər</div>
                </div>
              </div>

              <h2 className="text-2xl font-bold text-gray-900 mt-8">Bizimlə əlaqə</h2>
              <p>
                Sualınız və ya təklifiniz varsa, bizimlə əlaqə saxlamaqdan çəkinməyin:
              </p>
              <p className="mt-2">
                E-poçt:{' '}
                <a href="mailto:info@apartments.az" className="text-blue-600 hover:underline">
                  info@apartments.az
                </a>
                <br />
                Telefon: +994 XX XXX XX XX
              </p>
            </div>
          </Card>
        </Container>
      </div>
    </>
  );
}
