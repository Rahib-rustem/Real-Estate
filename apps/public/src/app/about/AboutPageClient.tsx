'use client';

import { Container } from '@/design-system/layouts';
import { Card } from '@/design-system/components/Card';
import { Alert } from '@/design-system/components/Alert';
import { useI18n } from '@/shared/contexts/I18nContext';

export default function AboutPageClient() {
  const { t } = useI18n();

  return (
    <div className="min-h-screen bg-gray-50 py-12">
      <Container size="sm" padding="default">
        <Card className="p-8" variant="elevated">
          <h1 className="text-4xl font-bold text-gray-900 mb-6">{t('about.title')}</h1>

          <div className="prose prose-blue max-w-none space-y-6 text-gray-700">
            <p className="text-lg">{t('about.welcome')}</p>

            <h2 className="text-2xl font-bold text-gray-900 mt-8">{t('about.mission')}</h2>
            <p>{t('about.missionText')}</p>

            <h2 className="text-2xl font-bold text-gray-900 mt-8">{t('about.vision')}</h2>
            <p>{t('about.visionText')}</p>

            <h2 className="text-2xl font-bold text-gray-900 mt-8">{t('about.advantages')}</h2>
            <ul className="list-disc pl-6 space-y-2">
              <li>
                <strong>{t('about.advantage1Title')}:</strong> {t('about.advantage1Text')}
              </li>
              <li>
                <strong>{t('about.advantage2Title')}:</strong> {t('about.advantage2Text')}
              </li>
              <li>
                <strong>{t('about.advantage3Title')}:</strong> {t('about.advantage3Text')}
              </li>
              <li>
                <strong>{t('about.advantage4Title')}:</strong> {t('about.advantage4Text')}
              </li>
              <li>
                <strong>{t('about.advantage5Title')}:</strong> {t('about.advantage5Text')}
              </li>
              <li>
                <strong>{t('about.advantage6Title')}:</strong> {t('about.advantage6Text')}
              </li>
            </ul>

            <h2 className="text-2xl font-bold text-gray-900 mt-8">{t('about.whyChooseUs')}</h2>
            <Alert variant="info" className="my-4">
              <p className="font-semibold mb-2">{t('about.freeListing')}</p>
              <p>{t('about.freeListingText')}</p>
            </Alert>

            <Alert variant="success" className="my-4">
              <p className="font-semibold mb-2">{t('about.verifiedAgencies')}</p>
              <p>{t('about.verifiedAgenciesText')}</p>
            </Alert>

            <Alert variant="info" className="my-4">
              <p className="font-semibold mb-2">{t('about.transparentPrices')}</p>
              <p>{t('about.transparentPricesText')}</p>
            </Alert>

            <h2 className="text-2xl font-bold text-gray-900 mt-8">{t('about.stats')}</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 my-6">
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <div className="text-3xl font-bold text-primary-600">10,000+</div>
                <div className="text-sm text-gray-600 mt-1">{t('about.activeListings')}</div>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <div className="text-3xl font-bold text-success-600">5,000+</div>
                <div className="text-sm text-gray-600 mt-1">{t('about.users')}</div>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <div className="text-3xl font-bold text-purple-600">200+</div>
                <div className="text-sm text-gray-600 mt-1">{t('about.agencies')}</div>
              </div>
              <div className="text-center p-4 bg-gray-50 rounded-lg">
                <div className="text-3xl font-bold text-orange-600">50+</div>
                <div className="text-sm text-gray-600 mt-1">{t('about.cities')}</div>
              </div>
            </div>

            <h2 className="text-2xl font-bold text-gray-900 mt-8">{t('about.contactUs')}</h2>
            <p>{t('about.contactText')}</p>
            <p className="mt-2">
              {t('about.email')}:{' '}
              <a href="mailto:info@apartments.az" className="text-primary-600 hover:underline">
                info@apartments.az
              </a>
              <br />
              {t('about.phone')}: +994 XX XXX XX XX
            </p>
          </div>
        </Card>
      </Container>
    </div>
  );
}
