import { person } from './content.js';

export function tags({ title, description, origin = '', path = '/', type = 'website', image = '/og.jpg' }) {
  const full = title ? `${title} | ${person.name}` : `${person.name} | ${person.role}`;
  return [
    { title: full },
    { name: 'description', content: description },
    { property: 'og:type', content: type },
    { property: 'og:title', content: full },
    { property: 'og:description', content: description },
    { property: 'og:url', content: origin + path },
    { property: 'og:image', content: origin + image },
    { property: 'og:image:width', content: '1200' },
    { property: 'og:image:height', content: '630' },
    { name: 'twitter:card', content: 'summary_large_image' },
  ];
}

export const personData = origin => ({
  'script:ld+json': {
    '@context': 'https://schema.org', '@type': 'Person', name: person.name, url: `${origin}/`, image: `${origin}/media/miraz-ibn-amin.webp`,
    jobTitle: person.role, nationality: 'Bangladeshi',
    affiliation: { '@type': 'CollegeOrUniversity', name: 'Sher-e-Bangla Agricultural University', url: 'https://sau.edu.bd/' },
    address: { '@type': 'PostalAddress', addressLocality: 'Dhaka', addressCountry: 'BD' }, sameAs: person.links.map(l => l.url),
  },
});
