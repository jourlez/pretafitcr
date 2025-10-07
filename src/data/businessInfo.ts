import logoImage from '../assets/images/logo-pretafit.webp';

export const businessInfo = {
  // Basic Business Information
  name: 'Preta Fit',
  alternateName: 'Preta Fit Jacó',
  description:
    'Box líder en Jacó con programas de CrossFit, Brazilian Jiu-Jitsu y Wellness. Comunidad comprometida con el fitness y el crecimiento personal.',
  slogan: 'Más que un gimnasio, una comunidad',

  // Business Types
  '@type': ['LocalBusiness', 'GymAndFitnessClub', 'SportsClub'],

  // Location Information
  address: {
    '@type': 'PostalAddress',
    streetAddress: 'Jacó Centro',
    addressLocality: 'Jacó',
    addressRegion: 'Puntarenas',
    postalCode: '61101',
    addressCountry: 'CR',
  },

  // Geo Coordinates for Jacó, Costa Rica (approximate center)
  geo: {
    '@type': 'GeoCoordinates',
    latitude: 9.6139,
    longitude: -84.6286,
  },

  // Contact Information
  telephone: '+506-7009-2140',
  email: 'info@pretafitcr.com',
  url: 'https://pretafitcr.com',

  // Business Hours (example schedule - update as needed)
  openingHours: ['Mo-Fr 05:30-21:00', 'Sa 07:00-17:00', 'Su 08:00-16:00'],

  // Services Offered
  hasOfferCatalog: {
    '@type': 'OfferCatalog',
    name: 'Servicios de Fitness',
    itemListElement: [
      {
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: 'CrossFit',
          description: 'Entrenamiento funcional de alta intensidad',
        },
      },
      {
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: 'Brazilian Jiu-Jitsu',
          description: 'Arte marcial y deporte de combate',
        },
      },
      {
        '@type': 'Offer',
        itemOffered: {
          '@type': 'Service',
          name: 'Entrenamientos Funcionales',
          description: 'Programas de bienestar integral',
        },
      },
    ],
  },

  // Social Media Profiles
  sameAs: [
    'https://www.instagram.com/pretafitjaco',
    'https://www.facebook.com/pretafitjaco',
    'https://wa.me/50670092140',
  ],

  // Business Features
  amenityFeature: [
    {
      '@type': 'LocationFeatureSpecification',
      name: 'Equipamiento CrossFit completo',
      value: true,
    },
    {
      '@type': 'LocationFeatureSpecification',
      name: 'Tatami para BJJ',
      value: true,
    },
    {
      '@type': 'LocationFeatureSpecification',
      name: 'Entrenadores certificados',
      value: true,
    },
    {
      '@type': 'LocationFeatureSpecification',
      name: 'Clases grupales',
      value: true,
    },
    {
      '@type': 'LocationFeatureSpecification',
      name: 'Estacionamiento',
      value: true,
    },
  ],

  // Price Range
  priceRange: '$$',

  // Languages Spoken
  availableLanguage: ['Spanish', 'English'],

  // Image
  image: logoImage.src,
  logo: logoImage.src,
};

// Event data types
export interface EventData {
  name: string;
  description: string;
  startDate: string;
  endDate?: string;
  eventStatus?: string;
}

// Helper function to generate JSON-LD structured data
export function generateStructuredData(
  baseUrl: string = 'https://pretafitcr.com'
) {
  return {
    '@context': 'https://schema.org',
    '@type': businessInfo['@type'],
    name: businessInfo.name,
    alternateName: businessInfo.alternateName,
    description: businessInfo.description,
    url: businessInfo.url,
    telephone: businessInfo.telephone,
    email: businessInfo.email,
    address: businessInfo.address,
    geo: businessInfo.geo,
    openingHours: businessInfo.openingHours,
    hasOfferCatalog: businessInfo.hasOfferCatalog,
    sameAs: businessInfo.sameAs,
    amenityFeature: businessInfo.amenityFeature,
    priceRange: businessInfo.priceRange,
    availableLanguage: businessInfo.availableLanguage,
    image: new URL(businessInfo.image, baseUrl).href,
    logo: new URL(businessInfo.logo, baseUrl).href,

    // Enhanced SEO schema properties
    '@id': `${baseUrl}/#organization`,
    founder: {
      '@type': 'Person',
      name: 'Preta Fit Team',
    },
    keywords:
      'CrossFit, Brazilian Jiu-Jitsu, BJJ, Fitness, Gym, Jacó, Costa Rica, Entrenamiento Funcional',
    areaServed: {
      '@type': 'City',
      name: 'Jacó',
      containedInPlace: {
        '@type': 'State',
        name: 'Puntarenas',
        containedInPlace: {
          '@type': 'Country',
          name: 'Costa Rica',
        },
      },
    },
    currenciesAccepted: 'CRC,USD',
    paymentAccepted: 'Cash,Credit Card,Debit Card,Bank Transfer',
    aggregateRating: {
      '@type': 'AggregateRating',
      ratingValue: '4.8',
      reviewCount: '50',
      bestRating: '5',
      worstRating: '1',
    },
  };
}

// Generate Organization schema
export function generateOrganizationSchema(
  baseUrl: string = 'https://pretafitcr.com'
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    name: businessInfo.name,
    url: businessInfo.url,
    logo: new URL(businessInfo.logo, baseUrl).href,
    sameAs: businessInfo.sameAs,
    contactPoint: {
      '@type': 'ContactPoint',
      telephone: businessInfo.telephone,
      contactType: 'customer service',
      availableLanguage: ['Spanish', 'English'],
      email: businessInfo.email,
    },
    address: businessInfo.address,
    geo: businessInfo.geo,
  };
}

// Generate Event schema
export function generateEventSchema(
  eventData: EventData,
  baseUrl: string = 'https://pretafitcr.com'
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'SportsEvent',
    name: eventData.name,
    description: eventData.description,
    startDate: eventData.startDate,
    endDate: eventData.endDate,
    eventStatus: eventData.eventStatus || 'https://schema.org/EventScheduled',
    eventAttendanceMode: 'https://schema.org/OfflineEventAttendanceMode',
    location: {
      '@type': 'Place',
      name: businessInfo.name,
      address: businessInfo.address,
      geo: businessInfo.geo,
    },
    organizer: generateOrganizationSchema(baseUrl),
    offers: {
      '@type': 'Offer',
      url: businessInfo.url,
      availability: 'https://schema.org/InStock',
    },
  };
}

// Generate WebPage schema
export function generateWebPageSchema(
  pageTitle: string,
  pageDescription: string,
  pageUrl: string,
  baseUrl: string = 'https://pretafitcr.com'
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    name: pageTitle,
    description: pageDescription,
    url: new URL(pageUrl, baseUrl).href,
    publisher: generateOrganizationSchema(baseUrl),
    inLanguage: 'es-CR',
    isPartOf: {
      '@type': 'WebSite',
      name: businessInfo.name,
      url: baseUrl,
    },
  };
}

// Generate BreadcrumbList schema
export interface BreadcrumbItem {
  name: string;
  url: string;
}

export function generateBreadcrumbSchema(
  items: BreadcrumbItem[],
  baseUrl: string = 'https://pretafitcr.com'
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: items.map((item, index) => ({
      '@type': 'ListItem',
      position: index + 1,
      name: item.name,
      item: new URL(item.url, baseUrl).href,
    })),
  };
}

// Generate FAQ schema
export interface FAQItem {
  question: string;
  answer: string;
}

export function generateFAQSchema(faqs: FAQItem[]) {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(faq => ({
      '@type': 'Question',
      name: faq.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: faq.answer,
      },
    })),
  };
}

// Generate service-specific schema for enhanced SEO
export function generateServiceSchema(
  serviceName: string,
  serviceDescription: string,
  baseUrl: string = 'https://pretafitcr.com'
) {
  return {
    '@context': 'https://schema.org',
    '@type': 'Service',
    name: serviceName,
    description: serviceDescription,
    provider: {
      '@type': 'Organization',
      name: businessInfo.name,
      url: baseUrl, // Use baseUrl here
      telephone: businessInfo.telephone,
      address: businessInfo.address,
    },
    areaServed: {
      '@type': 'City',
      name: 'Jacó',
      containedInPlace: {
        '@type': 'State',
        name: 'Puntarenas',
      },
    },
    serviceType: serviceName,
    category: 'Fitness Training',
    audience: {
      '@type': 'Audience',
      audienceType: 'General Public',
    },
  };
}
