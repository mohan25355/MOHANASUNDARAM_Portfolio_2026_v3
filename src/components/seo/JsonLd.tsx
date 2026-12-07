import React from 'react';
import { Profile, SocialLink, Project, Achievement, IntellectualPropertyRecord } from '@/types';
import { getSiteUrl } from '@/lib/seo/siteUrl';

interface JsonLdProps {
  profile: Profile;
  socialLinks: SocialLink[];
  projects?: Project[];
  achievements?: Achievement[];
  ipRecords?: IntellectualPropertyRecord[];
  siteUrl?: string;
}

export const JsonLd: React.FC<JsonLdProps> = ({
  profile,
  socialLinks,
  projects = [],
  ipRecords = [],
  siteUrl = getSiteUrl(),
}) => {
  const contact = profile.contact;
  const sameAsUrls = [
    contact.socials.linkedin,
    contact.socials.github,
    contact.socials.instagram,
    ...socialLinks
      .filter((s) => s.visible && s.url && !s.url.startsWith('mailto:'))
      .map((s) => s.url),
  ].filter((url, i, arr) => Boolean(url) && arr.indexOf(url) === i);

  const imageUrl = profile.portraitUrl
    ? profile.portraitUrl.startsWith('http')
      ? profile.portraitUrl
      : `${siteUrl}${profile.portraitUrl.startsWith('/') ? '' : '/'}${profile.portraitUrl}`
    : `${siteUrl}/images/profile-photo.jpg`;

  const personId = `${siteUrl}/#person`;

  const personSchema = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    '@id': personId,
    name: profile.name,
    alternateName: ['Mohanasundaram', 'Mohanasundaram B', profile.shortName],
    url: siteUrl,
    image: imageUrl,
    jobTitle: profile.currentRole,
    description: profile.headline,
    email: `mailto:${contact.email}`,
    telephone: contact.phone,
    alumniOf: {
      '@type': 'CollegeOrUniversity',
      name: profile.college,
    },
    knowsAbout: [
      'Software Engineering',
      'Full-Stack Web Development',
      'Artificial Intelligence',
      'Machine Learning',
      'CNN Image Classification',
      'Computer Vision',
      'React',
      'Next.js',
      'TypeScript',
      'Python',
      'MongoDB',
    ],
    address: {
      '@type': 'PostalAddress',
      addressLocality: profile.location,
      addressCountry: 'IN',
    },
    sameAs: sameAsUrls,
  };

  const profilePageSchema = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    '@id': `${siteUrl}/#profilepage`,
    url: siteUrl,
    name: `${profile.name} — Software Engineer & AI Developer`,
    mainEntity: { '@id': personId },
    significantLink: [
      `${siteUrl}/projects`,
      `${siteUrl}/achievements`,
      `${siteUrl}/about`,
      `${siteUrl}/contact`,
      ...ipRecords.filter((ip) => ip.published !== false).map((ip) => `${siteUrl}/intellectual-property/${ip.slug}`),
    ],
  };

  const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${siteUrl}/#website`,
    name: `${profile.name} Portfolio`,
    url: siteUrl,
    author: { '@id': personId },
  };

  const featuredProjectsSchema =
    projects.length > 0
      ? {
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: 'Featured Projects by Mohanasundaram B',
          itemListElement: projects
            .filter((p) => p.published !== false && p.showOnHomepage !== false)
            .slice(0, 6)
            .map((p, idx) => ({
              '@type': 'ListItem',
              position: idx + 1,
              url: `${siteUrl}/projects/${p.slug}`,
              name: p.title,
            })),
        }
      : null;

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(profilePageSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
      />
      {featuredProjectsSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(featuredProjectsSchema) }}
        />
      )}
    </>
  );
};
