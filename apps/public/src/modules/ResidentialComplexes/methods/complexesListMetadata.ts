import { Metadata } from 'next';
import { publicSiteBaseUrl } from '@/config/public-urls';

const baseUrl = publicSiteBaseUrl();

export const complexesListMetadata: Metadata = {
  title: 'Yaşayış Kompleksləri',
  description:
    'Bakıda və Azərbaycanda yeni tikili yaşayış kompleksləri. Qiymətlər, planlar və ətraflı məlumat.',
  openGraph: {
    title: 'Yaşayış Kompleksləri | Apartments.az',
    description: 'Bakıda və Azərbaycanda yeni tikili yaşayış kompleksləri.',
    url: `${baseUrl}/complexes`,
  },
  alternates: {
    canonical: `${baseUrl}/complexes`,
  },
};
