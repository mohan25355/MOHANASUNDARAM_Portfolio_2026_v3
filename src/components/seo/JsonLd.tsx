import React from 'react';
import { Profile, SocialLink } from '@/types';

interface JsonLdProps {
  profile: Profile;
  socialLinks: SocialLink[];
  siteUrl?: string;
}

export const JsonLd: React.FC<JsonLdProps> = ({
  profile,
  socialLinks,
  siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'https://mohanasundaram.site',
}) => {
  const contact = profile.contact;
  const sameAsUrls = [
    contact.socials.linkedin,
    contact.socials.github,
    contact.socials.instagram,
    ...socialLinks.filter((s) => s.visible && s.url).map((s) => s.url),
  ].filter((url, i, arr) => Boolean(url) && arr.indexOf(url) === i);

  const imageUrl = profile.portraitUrl
    ? profile.portraitUrl.startsWith('http')
      ? profile.portraitUrl
      : `${siteUrl}${profile.portraitUrl.startsWith('/') ? '' : '/'}${profile.portraitUrl}`
    : `${siteUrl}/og-image.png`;

  const personSchema = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: profile.name,
    alternateName: profile.shortName,
    url: siteUrl,
    image: imageUrl,
    jobTitle: profile.currentRole,
    description: profile.headline,
    email: `mailto:${contact.email}`,
    telephone: contact.phone,
    alumniOf: {
      '@type': 'EducationalOrganization',
      name: profile.college,
    },
    knowsAbout: [
      'Full-Stack Web Development',
      'Computer Science Engineering',
      'Artificial Intelligence',
      'Computer Vision',
      'Internet of Things (IoT)',
    ],
    address: {
      '@type': 'PostalAddress',
      addressLocality: profile.location,
    },
    sameAs: sameAsUrls,
  };

  const websiteSchema = {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    name: `${profile.name} — Personal Portfolio`,
    url: siteUrl,
    author: {
      '@type': 'Person',
      name: profile.name,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(personSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(websiteSchema) }}
      />
    </>
  );
};
