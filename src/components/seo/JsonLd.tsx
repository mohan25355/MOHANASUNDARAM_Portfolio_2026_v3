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
  siteUrl = 'https://mohanasundaram.dev',
}) => {
  const contact = profile.contact;
  const sameAsUrls = [
    contact.socials.linkedin,
    contact.socials.github,
    contact.socials.instagram,
  ];

  const personSchema = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: profile.name,
    alternateName: profile.shortName,
    url: siteUrl,
    image: `${siteUrl}${profile.portraitUrl}`,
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
