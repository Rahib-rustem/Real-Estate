/**
 * SEO Structured Data Utilities
 * Generates Schema.org JSON-LD for various page types
 *
 * @see https://schema.org/
 * @see https://developers.google.com/search/docs/appearance/structured-data/intro-structured-data
 */

import { publicSiteBaseUrl } from '@/config/public-urls';
import { ListingResponse, PropertyCategory } from '@/lib/apartments-shared';

const BASE_URL = publicSiteBaseUrl();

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
  const propertyCategory = listing.propertyCategory === PropertyCategory.APARTMENTS ? 'Apartment' :
                          listing.propertyCategory === PropertyCategory.HOUSES ? 'House' :
                          listing.propertyCategory === PropertyCategory.LAND ? 'LandParcel' :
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
        name: listing.owner?.profileData?.firstName
          ? `${listing.owner.profileData.firstName} ${listing.owner.profileData.lastName || ''}`.trim()
          : 'Property Owner',
        ...(listing.owner?.mobileNumber && { telephone: listing.owner.mobileNumber })
      }
    },

    // Additional property details
    additionalProperty: [
      {
        '@type': 'PropertyValue',
        name: locale === 'az' ? 'Otaq sayı' : locale === 'ru' ? 'Количество комнат' : 'Number of Rooms',
        value: listing.propertyDetails?.roomCount?.toString() || 'N/A'
      },
      {
        '@type': 'PropertyValue',
        name: locale === 'az' ? 'Sahə' : locale === 'ru' ? 'Площадь' : 'Area',
        value: `${listing.propertyDetails?.area || 0} m²`
      },
      ...(listing.propertyDetails?.floor ? [{
        '@type': 'PropertyValue',
        name: locale === 'az' ? 'Mərtəbə' : locale === 'ru' ? 'Этаж' : 'Floor',
        value: listing.propertyDetails.floor.toString()
      }] : []),
      ...(listing.propertyDetails?.totalFloors ? [{
        '@type': 'PropertyValue',
        name: locale === 'az' ? 'Mərtəbə sayı' : locale === 'ru' ? 'Всего этажей' : 'Total Floors',
        value: listing.propertyDetails.totalFloors.toString()
      }] : []),
      ...(listing.propertyDetails?.hasTitleDeed !== undefined ? [{
        '@type': 'PropertyValue',
        name: locale === 'az' ? 'Çıxarış' : locale === 'ru' ? 'Выписка' : 'Title Deed',
        value: listing.propertyDetails.hasTitleDeed ? (locale === 'az' ? 'Var' : locale === 'ru' ? 'Есть' : 'Yes') : (locale === 'az' ? 'Yox' : locale === 'ru' ? 'Нет' : 'No')
      }] : []),
      ...(listing.propertyDetails?.hasMortgage !== undefined ? [{
        '@type': 'PropertyValue',
        name: locale === 'az' ? 'İpoteka' : locale === 'ru' ? 'Ипотека' : 'Mortgage',
        value: listing.propertyDetails.hasMortgage ? (locale === 'az' ? 'Mümkündür' : locale === 'ru' ? 'Возможна' : 'Available') : (locale === 'az' ? 'Mümkün deyil' : locale === 'ru' ? 'Невозможна' : 'Not Available')
      }] : [])
    ],

    // Location
    ...(listing.address?.city || listing.address?.district ? {
      locationCreated: {
        '@type': 'Place',
        address: {
          '@type': 'PostalAddress',
          addressLocality: listing.address?.city,
          addressRegion: listing.address?.district,
          addressCountry: 'AZ'
        },
        ...(listing.address?.lat && listing.address?.lng ? {
          geo: {
            '@type': 'GeoCoordinates',
            latitude: listing.address.lat,
            longitude: listing.address.lng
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
 * ResidentialComplex Schema - For complex detail pages
 */
export function generateResidentialComplexSchema(complex: {
  id: string;
  name: string;
  nameAz?: string;
  descriptionAz?: string;
  description?: string;
  coverImageUrl?: string;
  images?: string[];
  city?: string;
  district?: string;
  address?: string;
  lat?: number;
  lng?: number;
  developerName?: string;
  priceRangeMin?: number;
  priceRangeMax?: number;
  totalApartments?: number;
  completionYear?: number;
  contactPhone?: string;
}) {
  const name = complex.nameAz || complex.name;
  const allImages = complex.coverImageUrl
    ? [complex.coverImageUrl, ...(complex.images || [])]
    : complex.images || [];

  return {
    '@context': 'https://schema.org',
    '@type': 'Residence',
    name,
    ...(complex.descriptionAz && { description: complex.descriptionAz }),
    ...((complex.description && !complex.descriptionAz) && { description: complex.description }),
    url: `${BASE_URL}/complexes/${complex.id}`,
    ...(allImages.length > 0 && { image: allImages }),
    ...(complex.address && {
      address: {
        '@type': 'PostalAddress',
        streetAddress: complex.address,
        ...(complex.city && { addressLocality: complex.city }),
        ...(complex.district && { addressRegion: complex.district }),
        addressCountry: 'AZ',
      },
    }),
    ...(complex.lat && complex.lng && {
      geo: {
        '@type': 'GeoCoordinates',
        latitude: complex.lat,
        longitude: complex.lng,
      },
    }),
    ...(complex.developerName && {
      developer: {
        '@type': 'Organization',
        name: complex.developerName,
      },
    }),
    ...(complex.contactPhone && { telephone: complex.contactPhone }),
    ...(complex.totalApartments && {
      numberOfRooms: complex.totalApartments,
    }),
    ...(complex.completionYear && {
      yearBuilt: complex.completionYear,
    }),
    ...(complex.priceRangeMin && {
      offers: {
        '@type': 'AggregateOffer',
        priceCurrency: 'AZN',
        lowPrice: complex.priceRangeMin,
        ...(complex.priceRangeMax && { highPrice: complex.priceRangeMax }),
      },
    }),
  };
}

/**
 * ContactPage Schema - For contact pages
 */
export function generateContactPageSchema() {
  return {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: 'Bizimlə əlaqə - Apartments.az',
    url: `${BASE_URL}/contact`,
    mainEntity: {
      '@type': 'Organization',
      name: 'Apartments.az',
      url: BASE_URL,
      email: 'support@apartments.az',
      contactPoint: {
        '@type': 'ContactPoint',
        contactType: 'customer support',
        availableLanguage: ['Azerbaijani', 'English', 'Russian'],
      },
    },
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
 * Returns a stringified JSON for use in dangerouslySetInnerHTML
 */
export function renderStructuredData(schema: object): string {
  return JSON.stringify(schema, null, 2);
}

/**
 * Helper to generate meta description from listing
 */
export function generateListingMetaDescription(listing: ListingResponse, locale: string = 'az'): string {
  const location = [listing.address?.district, listing.address?.city].filter(Boolean).join(', ');
  const rooms = listing.propertyDetails?.roomCount ? `${listing.propertyDetails.roomCount} ${locale === 'az' ? 'otaq' : locale === 'ru' ? 'комн.' : 'rooms'}` : '';
  const area = listing.propertyDetails?.area ? `${listing.propertyDetails.area}m²` : '';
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
  const location = listing.address?.district || listing.address?.city || '';
  const type = listing.listingType === 'sale' ?
    (locale === 'az' ? 'Satılır' : locale === 'ru' ? 'Продаётся' : 'For Sale') :
    (locale === 'az' ? 'Kirayə' : locale === 'ru' ? 'Аренда' : 'For Rent');

  return `${listing.title} ${location ? `- ${location}` : ''} | ${type}`;
}
