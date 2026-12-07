import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import { serverDataService } from '@/lib/services/serverDataService';
import { Navbar } from '@/components/navigation/Navbar';
import { AboutSection } from '@/components/about/AboutSection';
import { buildAboutFaqItems } from '@/lib/seo/aboutFaq';
import { SkillsSection } from '@/components/skills/SkillsSection';
import { ExperienceSection } from '@/components/experience/ExperienceSection';
import { Footer } from '@/components/navigation/Footer';
import { getSiteUrl } from '@/lib/seo/siteUrl';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: 'About Mohanasundaram B — Biography, Tech Stack & FAQ',
  description:
    'Learn who Mohanasundaram B is, his specializations in software engineering, AI and full-stack development, hackathon awards, EcoVision AI patent application (202541061145 A), and Registered Design (466085-001).',
  alternates: {
    canonical: `${siteUrl}/about`,
  },
  openGraph: {
    title: 'About Mohanasundaram B — Software Engineer & AI Developer',
    description:
      'Verified biography, education at Mailam Engineering College, technical stack, projects, hackathon placements, and intellectual property records.',
    url: `${siteUrl}/about`,
    type: 'profile',
    images: [
      {
        url: `${siteUrl}/images/profile-photo.jpg`,
        width: 800,
        height: 800,
        alt: 'Mohanasundaram B — Software Engineer & AI Developer',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'About Mohanasundaram B',
    description:
      'Software Engineer, AI Developer & Full-Stack Builder — factual biography, projects, awards, and IP summary.',
    images: [`${siteUrl}/images/profile-photo.jpg`],
  },
};

export default async function AboutPage() {
  const [profile, skills, experience, projects, achievements, ipRecords, socialLinks] =
    await Promise.all([
      serverDataService.getProfile(),
      serverDataService.getSkillCategories(),
      serverDataService.getExperience(),
      serverDataService.getProjects(true),
      serverDataService.getAchievements(true),
      serverDataService.getIPRecords(true),
      serverDataService.getSocialLinks(true),
    ]);

  const faqItems = buildAboutFaqItems({
    profile,
    skills,
    projects,
    achievements,
    ipRecords,
  });

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: 'About', item: `${siteUrl}/about` },
    ],
  };

  const profilePageSchema = {
    '@context': 'https://schema.org',
    '@type': 'ProfilePage',
    url: `${siteUrl}/about`,
    mainEntity: {
      '@type': 'Person',
      name: profile.name,
      url: siteUrl,
      jobTitle: profile.currentRole,
      alumniOf: {
        '@type': 'CollegeOrUniversity',
        name: profile.college,
      },
      email: `mailto:${profile.contact.email}`,
      sameAs: [
        profile.contact.socials.linkedin,
        profile.contact.socials.github,
        profile.contact.socials.instagram,
      ].filter(Boolean),
    },
  };

  const faqSchema = {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqItems.map((item) => ({
      '@type': 'Question',
      name: item.question,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.answer,
      },
    })),
  };

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(profilePageSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqSchema) }}
      />

      <Navbar resumeUrl={profile.resumeUrl} />

      <main id="main-content" className="pt-28">
        <nav aria-label="Breadcrumb" className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12 pt-4">
          <ol className="flex items-center gap-2 text-xs font-mono text-neutral-600">
            <li>
              <Link href="/" className="hover:text-black transition-colors">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-semibold text-neutral-900">
              About
            </li>
          </ol>
        </nav>
        <AboutSection
          profile={profile}
          faqItems={faqItems}
        />
        <SkillsSection categories={skills} />
        <ExperienceSection experience={experience} />
      </main>

      <Footer profile={profile} socialLinks={socialLinks} resumeUrl={profile.resumeUrl} />
    </div>
  );
}
