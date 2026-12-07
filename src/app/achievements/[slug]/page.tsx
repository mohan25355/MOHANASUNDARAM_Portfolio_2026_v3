import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { serverDataService } from '@/lib/services/serverDataService';
import { Navbar } from '@/components/navigation/Navbar';
import { Footer } from '@/components/navigation/Footer';
import { ArrowLeft, ExternalLink, BookOpen, Layers } from 'lucide-react';
import { SafeMediaImage } from '@/components/ui/SafeMediaImage';
import { resolveAchievementImage } from '@/lib/utils/mediaResolver';
import { getSiteUrl } from '@/lib/seo/siteUrl';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

interface AchievementDetailPageProps {
  params: {
    slug: string;
  };
}

export async function generateMetadata({ params }: AchievementDetailPageProps): Promise<Metadata> {
  const achievement = await serverDataService.getAchievementBySlug(params.slug);
  if (!achievement || achievement.published === false) return { title: 'Achievement Not Found' };

  const siteUrl = getSiteUrl();
  const canonicalUrl = `${siteUrl}/achievements/${achievement.slug}`;
  const rawImg = resolveAchievementImage(achievement);
  const absImg = rawImg
    ? rawImg.startsWith('http')
      ? rawImg
      : `${siteUrl}${rawImg.startsWith('/') ? '' : '/'}${rawImg}`
    : `${siteUrl}/images/profile-photo.jpg`;

  return {
    title: `${achievement.title} (${achievement.organizer})`,
    description: achievement.eventMemory,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title: `${achievement.title} | Mohanasundaram B`,
      description: achievement.eventMemory,
      url: canonicalUrl,
      type: 'article',
      images: [{ url: absImg, alt: achievement.coverImageAlt || achievement.title }],
    },
    twitter: {
      card: 'summary_large_image',
      title: achievement.title,
      description: achievement.eventMemory,
      images: [absImg],
    },
  };
}

export default async function AchievementDetailPage({ params }: AchievementDetailPageProps) {
  const achievement = await serverDataService.getAchievementBySlug(params.slug);
  if (!achievement || achievement.published === false) notFound();

  const [profile, socialLinks, projects] = await Promise.all([
    serverDataService.getProfile(),
    serverDataService.getSocialLinks(true),
    serverDataService.getProjects(false),
  ]);

  const targetProjectId = achievement.relatedProjectId || achievement.associatedProjectId;
  const associatedProject = targetProjectId
    ? projects.find((p) => p.id === targetProjectId) || null
    : null;

  const coverUrl = resolveAchievementImage(achievement);
  const siteUrl = getSiteUrl();
  const pageUrl = `${siteUrl}/achievements/${achievement.slug}`;

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: 'Achievements & IP', item: `${siteUrl}/achievements` },
      { '@type': 'ListItem', position: 3, name: achievement.title, item: pageUrl },
    ],
  };

  const articleSchema = {
    '@context': 'https://schema.org',
    '@type': 'Article',
    headline: achievement.title,
    description: achievement.eventMemory,
    url: pageUrl,
    author: {
      '@type': 'Person',
      name: profile.name,
      url: siteUrl,
    },
  };

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(articleSchema) }}
      />

      <Navbar resumeUrl={profile.resumeUrl} />

      <main id="main-content" className="pt-28 sm:pt-32 pb-24 max-w-4xl mx-auto px-4 sm:px-6 md:px-12">
        <Link
          href="/achievements"
          className="inline-flex items-center gap-2 text-xs font-mono font-semibold uppercase text-neutral-600 hover:text-black mb-8 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Achievements &amp; Intellectual Property
        </Link>

        {/* Achievement Header */}
        <div className="mb-12 pb-8 editorial-border-bottom">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <span className="px-3 py-1 bg-black text-white text-xs font-mono font-bold uppercase rounded-full">
              {achievement.category}
            </span>
            <span className="px-3 py-1 bg-amber-100 text-amber-900 border border-amber-300 text-xs font-mono font-bold rounded-full">
              {achievement.result}
            </span>
            <span className="text-xs font-mono text-neutral-500">{achievement.date}</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-neutral-950 mb-4">
            {achievement.title}
          </h1>

          <p className="text-sm font-mono text-neutral-600 mb-6">
            Organized by {achievement.organizer} {achievement.location ? `• ${achievement.location}` : ''}
          </p>

          <div className="flex flex-wrap items-center gap-4 pt-4 border-t border-black/10">
            {achievement.patentNumber && (
              <div className="px-3.5 py-1.5 bg-[#F7F7F5] border border-black/15 rounded text-xs font-mono font-bold text-neutral-900">
                Patent Application No: {achievement.patentNumber}
              </div>
            )}
            {achievement.credentialId && (
              <div className="px-3.5 py-1.5 bg-[#F7F7F5] border border-black/15 rounded text-xs font-mono text-neutral-800">
                Credential ID: {achievement.credentialId}
              </div>
            )}
            {achievement.certificateUrl && (
              <a
                href={achievement.certificateUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-1.5 bg-black text-white rounded text-xs font-mono font-semibold uppercase hover:bg-neutral-800 transition-colors"
              >
                <span>VIEW CERTIFICATE ↗</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
            {achievement.credentialUrl && !achievement.certificateUrl && (
              <a
                href={achievement.credentialUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-1.5 bg-black text-white rounded text-xs font-mono font-semibold uppercase hover:bg-neutral-800 transition-colors"
              >
                <span>Verify Credential</span>
                <ExternalLink className="w-3 h-3" />
              </a>
            )}
          </div>
        </div>

        {/* Certificate / Event Image */}
        <div className="mb-12 rounded-xl overflow-hidden shadow-sm relative aspect-[16/9] bg-neutral-900 border border-black/15">
          <SafeMediaImage
            src={coverUrl}
            alt={achievement.coverImageAlt || `${achievement.title} by Mohanasundaram B`}
            title={achievement.title}
            category={achievement.category}
            aspectRatio="aspect-[16/9]"
            priority
          />
        </div>

        <div className="space-y-12">
          <section className="p-8 bg-[#F7F7F5] rounded-xl border border-black/5">
            <h2 className="text-xs font-mono font-bold uppercase tracking-widest text-neutral-500 mb-3 flex items-center gap-2">
              <BookOpen className="w-4 h-4 text-black" />
              <span>Event Memory &amp; Background Story</span>
            </h2>
            <p className="text-base text-neutral-800 leading-relaxed italic">
              &ldquo;{achievement.eventMemory}&rdquo;
            </p>
          </section>

          {(achievement.challengeNarrative || achievement.whatWeBuilt) && (
            <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
              {achievement.challengeNarrative && (
                <div className="p-6 border border-black/10 rounded-xl">
                  <h3 className="text-sm font-mono font-bold uppercase tracking-wider text-neutral-500 mb-2">
                    The Hackathon Challenge
                  </h3>
                  <p className="text-sm text-neutral-700 leading-relaxed">
                    {achievement.challengeNarrative}
                  </p>
                </div>
              )}

              {achievement.whatWeBuilt && (
                <div className="p-6 border border-black/10 rounded-xl">
                  <h3 className="text-sm font-mono font-bold uppercase tracking-wider text-neutral-500 mb-2">
                    What We Built
                  </h3>
                  <p className="text-sm text-neutral-700 leading-relaxed">
                    {achievement.whatWeBuilt}
                  </p>
                </div>
              )}
            </section>
          )}

          {(achievement.myContribution || achievement.learnings) && (
            <section className="grid grid-cols-1 md:grid-cols-2 gap-8 border-t border-black/10 pt-8">
              {achievement.myContribution && (
                <div>
                  <h3 className="text-base font-bold text-neutral-950 mb-2">
                    My Specific Contribution
                  </h3>
                  <p className="text-sm text-neutral-700 leading-relaxed">
                    {achievement.myContribution}
                  </p>
                </div>
              )}

              {achievement.learnings && (
                <div>
                  <h3 className="text-base font-bold text-neutral-950 mb-2">
                    Key Learnings &amp; Takeaways
                  </h3>
                  <p className="text-sm text-neutral-700 leading-relaxed">
                    {achievement.learnings}
                  </p>
                </div>
              )}
            </section>
          )}

          {associatedProject && (
            <section className="border-t border-black/10 pt-8">
              <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-neutral-500 mb-4 flex items-center gap-2">
                <Layers className="w-4 h-4 text-black" />
                <span>Related Portfolio Project</span>
              </h3>

              <Link
                href={`/projects/${associatedProject.slug}`}
                className="p-6 bg-[#F7F7F5] rounded-xl border border-black/10 hover:border-black transition-colors block group"
              >
                <span className="text-[10px] font-mono uppercase font-bold text-neutral-500 block mb-1">
                  {associatedProject.category} — {associatedProject.status}
                </span>
                <h3 className="text-lg font-bold text-neutral-950 group-hover:text-black mb-2">
                  {associatedProject.title}
                </h3>
                <p className="text-xs text-neutral-600 line-clamp-2">
                  {associatedProject.shortDescription}
                </p>
              </Link>
            </section>
          )}
        </div>
      </main>

      <Footer profile={profile} socialLinks={socialLinks} resumeUrl={profile.resumeUrl} />
    </div>
  );
}
