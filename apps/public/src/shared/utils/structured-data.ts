/**
 * SEO Structured Data Utilities
 * Generates Schema.org JSON-LD for various page types
 *
 * @see https://schema.org/
 * @see https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data
 */

import { ListingResponse } from '@apartments/shared';

const BASE_URL = process.env.NEXT_PUBLIC_BASE_URL || 'http://localhost:3000';

/**
 * WebSite Schema - For homepage
 * Enables sitelinks search box in Google
 */
export function generateWebSiteSchema(locale: string = 'az') {
  const name = locale === 'az' ? 'Apartments.az - Əmlak Elanları' :
               locale === 'ru' ? 'Apartments.az - Объявления Недвижимости' :
               'Apartments.az - Real Estate Listings';

  const description = locale === 'az' ? 'Azərbaycanda mənzil, ev, torpaq alış-satışı və kirayə' :
                      locale === 'ru' ? 'Покупка, продажа и аренда квартир, домов, земли в Азербайджане' :
                      'Buy, sell and rent apartments, houses, land in Azerbaijan';

  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name,
    description,
    url: BASE_URL,
    potentialAction: {
      '@type': 'SearchAction',
      target: {
        '@type': 'EntryPoint',
        urlTemplate: `${BASE_URL}/?search={search_term_string}`
      },
      'query-input': 'required name=search_term_string'
    },
    inLanguage: [locale, 'az', 'en', 'ru']
  };
}

/**
 * Organization Schema - Company information
 */
export function generateOrganizationSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: 'Apartments.az',
    url: BASE_URL,
    logo: `${BASE_URL}/logo.png`,
    sameAs: [
      // Add your social media profiles here
      // 'https://facebook.com/apartments.az',
      // 'https://instagram.com/apartments.az',
    ],
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'customer support',
      availableLanguage: ['Azerbaijani', 'English', 'Russian']
    }
  };
}

/**
 * Product Schema for Real Estate Listings
 * Includes pricing, availability, and property details
 */
export function generateListingSchema(listing: ListingResponse, locale: string = 'az') {
  const offerType = listing.listingType === 'sale' ?
    'https://schema.org/SaleEvent' :
    'https://schema.org/RentAction';

  const availability = listing.status === 'published' ?
    'https://schema.org/InStock' :
    'https://schema.org/OutOfStock';

  // Property category mapping
  const propertyCategory = listing.propertyCategory === 'apartment' ? 'Apartment' :
                          listing.propertyCategory === 'house' ? 'House' :
                          listing.propertyCategory === 'land' ? 'LandParcel' :
                          'RealEstateListing';

  const schema: any = {
    '@context': 'https://schema.org',
    '@type': ['Product', 'RealEstateListing'],
    name: listing.title,
    description: listing.description,
    category: propertyCategory,

    // Images
    image: listing.media?.map(m => m.url) || [],

    // Offers (Price)
    offers: {
      '@type': 'Offer',
      price: listing.price,
      priceCurrency: 'AZN',
      availability,
      url: `${BASE_URL}/listings/${listing.id}`,
      ...(listing.expiresAt && { priceValidUntil: listing.expiresAt }),
      seller: {
        '@type': listing.owner?.userType === 'agent' ? 'RealEstateAgent' : 'Person',
        name: listing.owner?.name || 'Property Owner',
        ...(listing.owner?.phone && { telephone: listing.owner.phone })
      }
    },

    // Additional property details
    additionalProperty: [
      {
        '@type': 'PropertyValue',
        name: locale === 'az' ? 'Otaq sayı' : locale === 'ru' ? 'Количество комнат' : 'Number of Rooms',
        value: listing.roomCount?.toString() || 'N/A'
      },
      {
        '@type': 'PropertyValue',
        name: locale === 'az' ? 'Sahə' : locale === 'ru' ? 'Площадь' : 'Area',
        value: `${listing.area} m²`
      },
      ...(listing.floor ? [{
        '@type': 'PropertyValue',
        name: locale === 'az' ? 'Mərtəbə' : locale === 'ru' ? 'Этаж' : 'Floor',
        value: listing.floor.toString()
      }] : []),
      ...(listing.totalFloors ? [{
        '@type': 'PropertyValue',
        name: locale === 'az' ? 'Mərtəbə sayı' : locale === 'ru' ? 'Всего этажей' : 'Total Floors',
        value: listing.totalFloors.toString()
      }] : []),
      ...(listing.hasTitleDeed !== undefined ? [{
        '@type': 'PropertyValue',
        name: locale === 'az' ? 'Çıxarış' : locale === 'ru' ? 'Выписка' : 'Title Deed',
        value: listing.hasTitleDeed ? (locale === 'az' ? 'Var' : locale === 'ru' ? 'Есть' : 'Yes') : (locale === 'az' ? 'Yox' : locale === 'ru' ? 'Нет' : 'No')
      }] : []),
      ...(listing.hasMortgage !== undefined ? [{
        '@type': 'PropertyValue',
        name: locale === 'az' ? 'İpoteka' : locale === 'ru' ? 'Ипотека' : 'Mortgage',
        value: listing.hasMortgage ? (locale === 'az' ? 'Mümkündür' : locale === 'ru' ? 'Возможна' : 'Available') : (locale === 'az' ? 'Mümkün deyil' : locale === 'ru' ? 'Невозможна' : 'Not Available')
      }] : [])
    ],

    // Location
    ...(listing.city || listing.district ? {
      locationCreated: {
        '@type': 'Place',
        address: {
          '@type': 'PostalAddress',
          addressLocality: listing.city?.name,
          addressRegion: listing.district?.name,
          addressCountry: 'AZ'
        },
        ...(listing.latitude && listing.longitude ? {
          geo: {
            '@type': 'GeoCoordinates',
            latitude: listing.latitude,
            longitude: listing.longitude
          }
        } : {})
      }
    } : {}),

    // Dates
    ...(listing.createdAt && { datePublished: listing.createdAt }),
    ...(listing.updatedAt && { dateModified: listing.updatedAt })
  };

  return schema;
}

/**
 * RealEstateAgent Schema - For agency pages
 */
export function generateAgencySchema(agency: {
  id: string;
  name: string;
  description?: string;
  address?: string;
  phone?: string;
  workingHours?: string;
  logo?: string;
  banner?: string;
  latitude?: number;
  longitude?: number;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': ['RealEstateAgent', 'LocalBusiness'],
    name: agency.name,
    ...(agency.description && { description: agency.description }),
    url: `${BASE_URL}/agencies/${agency.id}`,
    ...(agency.logo && { logo: agency.logo }),
    ...(agency.banner && { image: agency.banner }),
    ...(agency.phone && { telephone: agency.phone }),
    ...(agency.address && {
      address: {
        '@type': 'PostalAddress',
        streetAddress: agency.address,
        addressLocality: 'Bakı',
        addressCountry: 'AZ'
      }
    }),
    ...(agency.latitude && agency.longitude && {
      geo: {
        '@type': 'GeoCoordinates',
        latitude: agency.latitude,
        longitude: agency.longitude
      }
    }),
    ...(agency.workingHours && {
      openingHours: agency.workingHours
    })
  };
}

/**
 * Person Schema - For individual agents/owners
 */
export function generatePersonSchema(person: {
  id: string;
  name: string;
  phone?: string;
  email?: string;
  userType?: string;
  agencyName?: string;
}) {
  return {
    '@context': 'https://schema.org',
    '@type': person.userType === 'agent' ? 'RealEstateAgent' : 'Person',
    name: person.name,
    url: `${BASE_URL}/profile/${person.id}`,
    ...(person.phone && { telephone: person.phone }),
    ...(person.email && { email: person.email }),
    ...(person.agencyName && person.userType === 'agent' && {
      worksFor: {
        '@type': 'Organization',
        name: person.agencyName
      }
    })
  };
}

/**
 * BreadcrumbList Schema - For breadcrumb navigation
 */
export function generateBreadcrumbSchema(items: Array<{ name: string; url: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: `${BASE_URL}${item.url}`
    }))
  };
}

/**
 * FAQPage Schema - For pages with frequently asked questions
 */
export function generateFAQSchema(faqs: Array<{ question: string; answer: string }>) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(faq => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer
      }
    }))
  };
}

/**
 * AggregateRating Schema - For listings with reviews (future feature)
 */
export function generateAggregateRatingSchema(rating: {
  ratingValue: number;
  reviewCount: number;
  bestRating?: number;
  worstRating?: number;
}) {
  return {
    '@type': 'AggregateRating',
    ratingValue: rating.ratingValue,
    reviewCount: rating.reviewCount,
    bestRating: rating.bestRating || 5,
    worstRating: rating.worstRating || 1
  };
}

/**
 * Helper to render JSON-LD script tag
 */
export function renderStructuredData(schema: object) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: JSON.stringify(schema, null, 2) }}
    />
  );
}

/**
 * Helper to generate meta description from listing
 */
export function generateListingMetaDescription(listing: ListingResponse, locale: string = 'az'): string {
  const location = [listing.district?.name, listing.city?.name].filter(Boolean).join(', ');
  const rooms = listing.roomCount ? `${listing.roomCount} ${locale === 'az' ? 'otaq' : locale === 'ru' ? 'комн.' : 'rooms'}` : '';
  const area = listing.area ? `${listing.area}m²` : '';
  const price = listing.price ? `${listing.price.toLocaleString()} AZN` : '';

  const parts = [
    listing.title,
    '-',
    price,
    rooms,
    area,
    location
  ].filter(Boolean);

  let description = parts.join(' ');

  // Add snippet from description
  if (listing.description && description.length < 120) {
    const snippetLength = 160 - description.length - 3;
    const snippet = listing.description.substring(0, snippetLength);
    description += `. ${snippet}...`;
  }

  return description.substring(0, 160);
}

/**
 * Helper to generate page title
 */
export function generateListingTitle(listing: ListingResponse, locale: string = 'az'): string {
  const location = listing.district?.name || listing.city?.name || '';
  const type = listing.listingType === 'sale' ?
    (locale === 'az' ? 'Satılır' : locale === 'ru' ? 'Продаётся' : 'For Sale') :
    (locale === 'az' ? 'Kirayə' : locale === 'ru' ? 'Аренда' : 'For Rent');

  return `${listing.title} ${location ? `- ${location}` : ''} | ${type}`;
}
