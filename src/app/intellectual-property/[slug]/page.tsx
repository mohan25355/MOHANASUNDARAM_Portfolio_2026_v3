import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ExternalLink, FileCheck, Layers, Users } from 'lucide-react';
import { serverDataService } from '@/lib/services/serverDataService';
import { Navbar } from '@/components/navigation/Navbar';
import { Footer } from '@/components/navigation/Footer';
import { SafeMediaImage } from '@/components/ui/SafeMediaImage';
import { getSiteUrl } from '@/lib/seo/siteUrl';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

interface IpDetailPageProps {
  params: {
    slug: string;
  };
}

export async function generateMetadata({ params }: IpDetailPageProps): Promise<Metadata> {
  const record = await serverDataService.getIPRecordBySlug(params.slug);
  if (!record || record.published === false) {
    return { title: 'Intellectual Property Record Not Found' };
  }

  const siteUrl = getSiteUrl();
  const canonicalUrl = `${siteUrl}/intellectual-property/${record.slug}`;
  const docRef = record.applicationNumber || record.designNumber || '';
  const absImg = record.coverImageUrl
    ? record.coverImageUrl.startsWith('http')
      ? record.coverImageUrl
      : `${siteUrl}${record.coverImageUrl.startsWith('/') ? '' : '/'}${record.coverImageUrl}`
    : `${siteUrl}/images/profile-photo.jpg`;

  return {
    title: `${record.title} (${record.type}${docRef ? ` ${docRef}` : ''})`,
    description: record.description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title: `${record.title} — ${record.type} | Mohanasundaram B`,
      description: record.description,
      url: canonicalUrl,
      type: 'article',
      images: [{ url: absImg, alt: record.coverImageAlt || record.title }],
    },
    twitter: {
      card: 'summary_large_image',
      title: `${record.title} — ${record.type}`,
      description: record.description,
      images: [absImg],
    },
  };
}

export default async function IntellectualPropertyDetailPage({ params }: IpDetailPageProps) {
  const record = await serverDataService.getIPRecordBySlug(params.slug);
  if (!record || record.published === false) notFound();

  const [profile, socialLinks, projects] = await Promise.all([
    serverDataService.getProfile(),
    serverDataService.getSocialLinks(true),
    serverDataService.getProjects(true),
  ]);

  const relatedProject = record.relatedProjectId
    ? projects.find((p) => p.id === record.relatedProjectId) || null
    : null;

  const siteUrl = getSiteUrl();
  const pageUrl = `${siteUrl}/intellectual-property/${record.slug}`;

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: 'Achievements & IP', item: `${siteUrl}/achievements` },
      { '@type': 'ListItem', position: 3, name: record.title, item: pageUrl },
    ],
  };

  const creativeWorkSchema = {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: record.title,
    description: record.description,
    url: pageUrl,
    author: {
      '@type': 'Person',
      name: profile.name,
      url: siteUrl,
    },
    datePublished: record.publicationDate || record.certificateIssueDate || record.registrationDate,
    identifier: record.applicationNumber || record.designNumber,
    publisher: {
      '@type': 'GovernmentOrganization',
      name: record.issuingAuthority || 'The Patent Office, Government of India',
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
        dangerouslySetInnerHTML={{ __html: JSON.stringify(creativeWorkSchema) }}
      />

      <Navbar resumeUrl={profile.resumeUrl} />

      <main id="main-content" className="pt-28 sm:pt-32 pb-24 max-w-4xl mx-auto px-4 sm:px-6 md:px-12">
        <Link
          href="/achievements#intellectual-property"
          className="inline-flex items-center gap-2 text-xs font-mono font-semibold uppercase text-neutral-600 hover:text-black mb-8 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Achievements &amp; Intellectual Property
        </Link>

        <div className="mb-10 pb-8 editorial-border-bottom">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-black text-white text-xs font-mono font-bold uppercase rounded-full">
              {record.type === 'Patent Application' ? (
                <FileCheck className="w-3.5 h-3.5" />
              ) : (
                <Layers className="w-3.5 h-3.5" />
              )}
              <span>{record.type}</span>
            </span>
            <span className="px-3 py-1 bg-neutral-100 border border-black/10 text-neutral-800 text-xs font-mono rounded-full">
              {record.statusLabel}
            </span>
            <span className="text-xs font-mono text-neutral-500">{record.country}</span>
          </div>

          <h1 className="text-3xl sm:text-5xl font-extrabold tracking-tight text-neutral-950 mb-4">
            {record.title}
          </h1>

          <p className="text-base text-neutral-700 leading-relaxed mb-6">{record.description}</p>

          {record.documentUrl && (
            <a
              href={record.documentUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-black text-white text-xs font-mono font-semibold uppercase rounded-md hover:bg-neutral-800 transition-colors"
            >
              <span>View Official Document</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          )}
        </div>

        {record.coverImageUrl && (
          <div className="mb-12 rounded-xl overflow-hidden shadow-sm relative aspect-[16/9] bg-neutral-900 border border-black/15">
            <SafeMediaImage
              src={record.coverImageUrl}
              alt={record.coverImageAlt || record.title}
              title={record.title}
              category={record.type}
              aspectRatio="aspect-[16/9]"
            />
          </div>
        )}

        <section className="p-6 sm:p-8 bg-[#F7F7F5] rounded-xl border border-black/10 mb-10">
          <h2 className="text-xs font-mono font-bold uppercase tracking-widest text-neutral-500 mb-5">
            Official Filing &amp; Registration Metadata
          </h2>
          <dl className="grid grid-cols-1 sm:grid-cols-2 gap-5 text-xs font-mono">
            <div>
              <dt className="text-neutral-500 uppercase text-[10px]">Classification / Legal Status</dt>
              <dd className="text-neutral-950 font-bold mt-1">{record.statusLabel}</dd>
            </div>
            <div>
              <dt className="text-neutral-500 uppercase text-[10px]">Issuing Authority</dt>
              <dd className="text-neutral-950 font-bold mt-1">
                {record.issuingAuthority || 'The Patent Office, Government of India'}
              </dd>
            </div>
            {record.applicationNumber && (
              <div>
                <dt className="text-neutral-500 uppercase text-[10px]">Patent Application Number</dt>
                <dd className="text-neutral-950 font-bold mt-1">{record.applicationNumber}</dd>
              </div>
            )}
            {record.designNumber && (
              <div>
                <dt className="text-neutral-500 uppercase text-[10px]">Design Registration Number</dt>
                <dd className="text-neutral-950 font-bold mt-1">{record.designNumber}</dd>
              </div>
            )}
            {record.filingDate && (
              <div>
                <dt className="text-neutral-500 uppercase text-[10px]">Filing Date</dt>
                <dd className="text-neutral-900 mt-1">{record.filingDate}</dd>
              </div>
            )}
            {record.registrationDate && (
              <div>
                <dt className="text-neutral-500 uppercase text-[10px]">Registration Date</dt>
                <dd className="text-neutral-900 mt-1">{record.registrationDate}</dd>
              </div>
            )}
            {record.publicationDate && (
              <div>
                <dt className="text-neutral-500 uppercase text-[10px]">Publication Date</dt>
                <dd className="text-neutral-900 mt-1">{record.publicationDate}</dd>
              </div>
            )}
            {record.certificateIssueDate && (
              <div>
                <dt className="text-neutral-500 uppercase text-[10px]">Certificate Issue Date</dt>
                <dd className="text-neutral-900 mt-1">{record.certificateIssueDate}</dd>
              </div>
            )}
            {record.journalNumber && (
              <div>
                <dt className="text-neutral-500 uppercase text-[10px]">Official Journal</dt>
                <dd className="text-neutral-900 mt-1">{record.journalNumber}</dd>
              </div>
            )}
            {record.classNumber && (
              <div>
                <dt className="text-neutral-500 uppercase text-[10px]">Locarno / Design Class</dt>
                <dd className="text-neutral-900 mt-1">{record.classNumber}</dd>
              </div>
            )}
            {record.applicant && (
              <div>
                <dt className="text-neutral-500 uppercase text-[10px]">Applicant / Owner</dt>
                <dd className="text-neutral-950 font-semibold mt-1">{record.applicant}</dd>
              </div>
            )}
          </dl>
        </section>

        {record.abstract && (
          <section className="mb-10 p-6 border border-black/10 rounded-xl">
            <h2 className="text-sm font-mono font-bold uppercase tracking-wider text-neutral-500 mb-3">
              Technical Scope &amp; Abstract
            </h2>
            <p className="text-sm text-neutral-800 leading-relaxed">{record.abstract}</p>
          </section>
        )}

        {record.people && record.people.length > 0 && (
          <section className="mb-10 p-6 border border-black/10 rounded-xl">
            <h2 className="text-sm font-mono font-bold uppercase tracking-wider text-neutral-500 mb-4 flex items-center gap-2">
              <Users className="w-4 h-4 text-black" />
              <span>{record.type === 'Patent Application' ? 'Listed Inventors' : 'Registered Owners / Creators'}</span>
            </h2>
            <div className="flex flex-wrap gap-2">
              {record.people.map((person) => (
                <span
                  key={person}
                  className="px-3 py-1.5 bg-[#F7F7F5] border border-black/10 rounded-md text-xs font-mono text-neutral-800"
                >
                  {person}
                </span>
              ))}
            </div>
          </section>
        )}

        {relatedProject && (
          <section className="border-t border-black/10 pt-8">
            <h2 className="text-xs font-mono font-bold uppercase tracking-widest text-neutral-500 mb-4">
              Related Engineering Project
            </h2>
            <Link
              href={`/projects/${relatedProject.slug}`}
              className="p-6 bg-[#F7F7F5] rounded-xl border border-black/10 hover:border-black transition-colors block"
            >
              <span className="text-[10px] font-mono uppercase font-bold text-neutral-500 block mb-1">
                {relatedProject.category} — {relatedProject.status}
              </span>
              <h3 className="text-lg font-bold text-neutral-950 mb-1">{relatedProject.title}</h3>
              <p className="text-xs text-neutral-600">{relatedProject.shortDescription}</p>
            </Link>
          </section>
        )}
      </main>

      <Footer profile={profile} socialLinks={socialLinks} resumeUrl={profile.resumeUrl} />
    </div>
  );
}
