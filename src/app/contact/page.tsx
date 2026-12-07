import React from 'react';
import { Metadata } from 'next';
import { serverDataService } from '@/lib/services/serverDataService';
import { ContactClient, EmailJsPublicConfig } from '@/components/contact/ContactClient';
import { getSiteUrl } from '@/lib/seo/siteUrl';

export const dynamic = 'force-dynamic';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: 'Contact Mohanasundaram B — Software & AI Collaborations',
  description:
    'Get in touch with Mohanasundaram B for software engineering internships, AI and full-stack development projects, or technical collaborations.',
  alternates: {
    canonical: `${siteUrl}/contact`,
  },
  openGraph: {
    title: 'Contact Mohanasundaram B',
    description:
      'Direct email contact form, WhatsApp, LinkedIn, and GitHub for Mohanasundaram B.',
    url: `${siteUrl}/contact`,
    type: 'website',
    images: [
      {
        url: `${siteUrl}/images/profile-photo.jpg`,
        width: 800,
        height: 800,
        alt: 'Contact Mohanasundaram B — Software Engineer & AI Developer',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Contact Mohanasundaram B',
    description: 'Reach Mohanasundaram B for software engineering and AI projects.',
    images: [`${siteUrl}/images/profile-photo.jpg`],
  },
};

function readEmailJsRuntimeConfig(): EmailJsPublicConfig {
  const serviceId = (
    process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID ||
    process.env.EMAILJS_SERVICE_ID ||
    ''
  ).trim();
  const templateId = (
    process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID ||
    process.env.EMAILJS_TEMPLATE_ID ||
    ''
  ).trim();
  const publicKey = (
    process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY ||
    process.env.EMAILJS_PUBLIC_KEY ||
    ''
  ).trim();

  const missing: string[] = [];
  if (!serviceId) missing.push('NEXT_PUBLIC_EMAILJS_SERVICE_ID');
  if (!templateId) missing.push('NEXT_PUBLIC_EMAILJS_TEMPLATE_ID');
  if (!publicKey) missing.push('NEXT_PUBLIC_EMAILJS_PUBLIC_KEY');

  if (missing.length > 0) {
    console.warn(`[Contact SSR] Missing EmailJS env variables: ${missing.join(', ')}`);
  }

  return { serviceId, templateId, publicKey };
}

export default async function ContactPage() {
  const profile = await serverDataService.getProfile();
  const emailConfig = readEmailJsRuntimeConfig();

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: 'Contact', item: `${siteUrl}/contact` },
    ],
  };

  const contactPageSchema = {
    '@context': 'https://schema.org',
    '@type': 'ContactPage',
    name: `Contact ${profile.name}`,
    url: `${siteUrl}/contact`,
    mainEntity: {
      '@type': 'Person',
      name: profile.name,
      email: `mailto:${profile.contact.email}`,
      telephone: profile.contact.phone,
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(contactPageSchema) }}
      />
      <ContactClient initialProfile={profile} emailConfig={emailConfig} />
    </>
  );
}
