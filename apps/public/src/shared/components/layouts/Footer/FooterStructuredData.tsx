'use client';

import { generateOrganizationSchema, renderStructuredData } from '@/shared/utils/structured-data';

export function FooterStructuredData() {
  const organizationSchema = {
    ...generateOrganizationSchema(),
    telephone: '+994125269494',
    email: 'info@apartments.az',
    address: {
      '@type': 'PostalAddress',
      addressLocality: 'Bakı',
      addressCountry: 'AZ',
      addressRegion: 'Bakı'
    },
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: '+994125269494',
      contactType: 'customer service',
      email: 'info@apartments.az',
      availableLanguage: ['Azerbaijani', 'English', 'Russian'],
      areaServed: 'AZ',
      hoursAvailable: {
        '@type': 'OpeningHoursSpecification',
        dayOfWeek: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'],
        opens: '09:00',
        closes: '18:00'
      }
    },
    sameAs: [
      'https://www.facebook.com/apartments.az',
      'https://www.instagram.com/apartments.az',
      'https://www.linkedin.com/company/apartments.az'
    ]
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: renderStructuredData(organizationSchema)
      }}
    />
  );
}

