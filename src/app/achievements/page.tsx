import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { serverDataService } from '@/lib/services/serverDataService';
import { Navbar } from '@/components/navigation/Navbar';
import { Footer } from '@/components/navigation/Footer';
import { ArrowUpRight, Trophy, FileCheck, Layers, ShieldCheck, ExternalLink } from 'lucide-react';
import { SafeMediaImage } from '@/components/ui/SafeMediaImage';
import { resolveAchievementImage } from '@/lib/utils/mediaResolver';
import { getSiteUrl } from '@/lib/seo/siteUrl';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: 'Achievements, Hackathon Awards & Intellectual Property',
  description:
    'Verified hackathon prizes (VELAAN AI 2026 2nd Prize, CODEFEST \'26 3rd Prize, Puduvai Youth Fest 2026 AI Hackathon 3rd Prize), Indian Patent Application 202541061145 A, and Registered Design 466085-001.',
  alternates: {
    canonical: `${siteUrl}/achievements`,
  },
  openGraph: {
    title: 'Achievements & Intellectual Property — Mohanasundaram B',
    description:
      'Hackathon awards, EcoVision AI published patent application (202541061145 A), and Anti-Malpractice Paper Detection Device registered design (466085-001).',
    url: `${siteUrl}/achievements`,
    type: 'website',
    images: [
      {
        url: `${siteUrl}/images/projects/ecovision-real.jpg`,
        width: 1200,
        height: 675,
        alt: 'Hackathon awards and intellectual property records by Mohanasundaram B',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Achievements & Intellectual Property — Mohanasundaram B',
    description:
      'Verified hackathon awards, published Indian patent application, and registered industrial design by Mohanasundaram B.',
    images: [`${siteUrl}/images/projects/ecovision-real.jpg`],
  },
};

export default async function AchievementsPage() {
  const [profile, achievements, ipRecords, socialLinks] = await Promise.all([
    serverDataService.getProfile(),
    serverDataService.getAchievements(true),
    serverDataService.getIPRecords(true),
    serverDataService.getSocialLinks(true),
  ]);

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: 'Achievements & IP', item: `${siteUrl}/achievements` },
    ],
  };

  const collectionSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Achievements & Intellectual Property — Mohanasundaram B',
    url: `${siteUrl}/achievements`,
  };

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionSchema) }}
      />

      <Navbar resumeUrl={profile.resumeUrl} />

      <main id="main-content" className="pt-28 sm:pt-32 pb-24 max-w-7xl mx-auto px-4 sm:px-6 md:px-12 space-y-16 sm:space-y-20">
        <nav aria-label="Breadcrumb">
          <ol className="flex items-center gap-2 text-xs font-mono text-neutral-600">
            <li>
              <Link href="/" className="hover:text-black transition-colors">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-semibold text-neutral-900">
              Achievements &amp; Intellectual Property
            </li>
          </ol>
        </nav>

        {/* Page Hero */}
        <div className="max-w-3xl">
          <span className="text-xs font-mono uppercase tracking-widest text-neutral-600 block mb-3">
            EVIDENCE, HACKATHONS &amp; INTELLECTUAL PROPERTY
          </span>
          <h1 className="text-[clamp(2rem,5vw,3.75rem)] font-extrabold tracking-tight text-neutral-950 mb-6">
            Achievements &amp; Intellectual Property
          </h1>
          <p className="text-base sm:text-lg text-neutral-600 leading-relaxed">
            Verified national and international hackathon recognitions alongside formal intellectual property filings in India.
          </p>
        </div>

        {/* INTELLECTUAL PROPERTY DEDICATED SECTION */}
        {ipRecords.length > 0 && (
          <section id="intellectual-property" className="pt-12 border-t border-black/10">
            <div className="flex flex-col md:flex-row md:items-end justify-between mb-10 gap-4">
              <div>
                <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-widest text-neutral-600 mb-2">
                  <ShieldCheck className="w-4 h-4 text-black" />
                  <span>FORMAL FILINGS &amp; REGISTRATIONS</span>
                </span>
                <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-neutral-950">
                  Intellectual Property
                </h2>
              </div>
              <p className="text-xs font-mono text-neutral-600 max-w-sm">
                Clear distinction between a published patent application and a registered industrial design.
              </p>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
              {ipRecords.map((ip) => {
                const isPatentApp = ip.type === 'Patent Application';
                return (
                  <article
                    key={ip.id}
                    className="bg-[#F7F7F5] rounded-2xl overflow-hidden editorial-border flex flex-col justify-between shadow-sm hover:border-black/30 transition-all"
                  >
                    {ip.coverImageUrl && (
                      <div className="relative w-full aspect-[16/9] bg-neutral-200 border-b border-black/10">
                        <SafeMediaImage
                          src={ip.coverImageUrl}
                          alt={ip.coverImageAlt || ip.title}
                          title={ip.title}
                          category={ip.type}
                          aspectRatio="aspect-[16/9]"
                        />
                      </div>
                    )}

                    <div className="p-7 flex flex-col justify-between flex-1 space-y-5">
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 mb-3">
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-black text-white rounded-full text-[10px] font-mono font-bold uppercase">
                            {isPatentApp ? <FileCheck className="w-3 h-3" /> : <Layers className="w-3 h-3" />}
                            <span>{ip.type}</span>
                          </span>
                          <span className="text-xs font-mono text-neutral-600">
                            {ip.issuingAuthority || 'The Patent Office, India'}
                          </span>
                        </div>

                        <h3 className="text-xl sm:text-2xl font-extrabold text-neutral-950 mb-3">
                          {ip.title}
                        </h3>

                        <p className="text-xs sm:text-sm text-neutral-700 leading-relaxed mb-5">
                          {ip.description}
                        </p>

                        <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-4 bg-white border border-black/10 rounded-xl text-xs font-mono">
                          {ip.applicationNumber && (
                            <div>
                              <dt className="text-[10px] text-neutral-500 uppercase">Patent Application No.</dt>
                              <dd className="font-bold text-neutral-950 mt-0.5">{ip.applicationNumber}</dd>
                            </div>
                          )}
                          {ip.designNumber && (
                            <div>
                              <dt className="text-[10px] text-neutral-500 uppercase">Design Registration No.</dt>
                              <dd className="font-bold text-neutral-950 mt-0.5">{ip.designNumber}</dd>
                            </div>
                          )}
                          {ip.filingDate && (
                            <div>
                              <dt className="text-[10px] text-neutral-500 uppercase">Filed</dt>
                              <dd className="text-neutral-800 mt-0.5">{ip.filingDate}</dd>
                            </div>
                          )}
                          {ip.registrationDate && (
                            <div>
                              <dt className="text-[10px] text-neutral-500 uppercase">Registered</dt>
                              <dd className="text-neutral-800 mt-0.5">{ip.registrationDate}</dd>
                            </div>
                          )}
                          {ip.publicationDate && (
                            <div>
                              <dt className="text-[10px] text-neutral-500 uppercase">Published</dt>
                              <dd className="text-neutral-800 mt-0.5">{ip.publicationDate}</dd>
                            </div>
                          )}
                          {ip.certificateIssueDate && (
                            <div>
                              <dt className="text-[10px] text-neutral-500 uppercase">Certificate Issued</dt>
                              <dd className="text-neutral-800 mt-0.5">{ip.certificateIssueDate}</dd>
                            </div>
                          )}
                          {ip.journalNumber && (
                            <div>
                              <dt className="text-[10px] text-neutral-500 uppercase">Publication</dt>
                              <dd className="text-neutral-800 mt-0.5">{ip.journalNumber}</dd>
                            </div>
                          )}
                          {ip.classNumber && (
                            <div>
                              <dt className="text-[10px] text-neutral-500 uppercase">Class</dt>
                              <dd className="text-neutral-800 mt-0.5">{ip.classNumber}</dd>
                            </div>
                          )}
                          <div className="sm:col-span-2 pt-2 border-t border-black/10">
                            <dt className="text-[10px] text-neutral-500 uppercase">
                              {isPatentApp ? 'First Inventor' : 'Owner / Applicant'}
                            </dt>
                            <dd className="font-bold text-neutral-950 mt-0.5">
                              {isPatentApp ? 'Mohanasundaram B' : ip.applicant || 'Mohanasundaram B'}
                            </dd>
                          </div>
                        </dl>
                      </div>

                      <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                        <Link
                          href={`/intellectual-property/${ip.slug}`}
                          className="inline-flex items-center gap-1.5 text-xs font-mono font-bold text-black hover:underline uppercase"
                        >
                          <span>View Official Record</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                        {ip.documentUrl && (
                          <a
                            href={ip.documentUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1 text-xs font-mono text-neutral-600 hover:text-black"
                          >
                            <span>Document PDF</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        )}
                      </div>
                    </div>
                  </article>
                );
              })}
            </div>
          </section>
        )}

        {/* HACKATHONS & RECOGNITION GRID */}
        <section className="pt-12 border-t border-black/10">
          <div className="mb-10">
            <span className="text-xs font-mono uppercase tracking-widest text-neutral-600 block mb-2">
              HACKATHONS, AWARDS &amp; CREDENTIALS
            </span>
            <h2 className="text-3xl sm:text-4xl font-extrabold tracking-tight text-neutral-950">
              Competitions &amp; Certificates
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {achievements.map((item) => {
              const imageUrl = resolveAchievementImage(item);
              const altText = item.coverImageAlt || `${item.title} — ${item.organizer}`;
              return (
                <Link
                  key={item.id}
                  href={`/achievements/${item.slug}`}
                  className="group flex flex-col h-full bg-[#F7F7F5] rounded-xl overflow-hidden editorial-border hover:border-black/30 transition-all duration-300 hover:-translate-y-1 shadow-sm"
                >
                  <div className="relative w-full aspect-[16/10] overflow-hidden bg-neutral-200 border-b border-black/5">
                    <SafeMediaImage
                      src={imageUrl}
                      alt={altText}
                      title={item.title}
                      category={item.category}
                      aspectRatio="aspect-[16/10]"
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-3 left-3 z-10">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-black text-white rounded-full text-[10px] font-mono font-bold tracking-wide uppercase">
                        {item.category === 'Patents' ? (
                          <FileCheck className="w-3 h-3 text-white" />
                        ) : (
                          <Trophy className="w-3 h-3 text-amber-400" />
                        )}
                        {item.result}
                      </span>
                    </div>
                  </div>

                    <div className="p-6 flex flex-col justify-between flex-1">
                      <div>
                        <div className="flex items-center justify-between text-xs font-mono text-neutral-600 mb-2">
                          <span>{item.organizer}</span>
                          <span>{item.date}</span>
                        </div>

                      <h3 className="text-lg font-bold text-neutral-950 group-hover:text-black transition-colors mb-3 leading-snug flex items-start justify-between gap-2">
                        <span>{item.title}</span>
                        <ArrowUpRight className="w-4 h-4 opacity-40 group-hover:opacity-100 transition-all shrink-0 mt-1" />
                      </h3>

                      <p className="text-xs text-neutral-600 leading-relaxed line-clamp-3 mb-6">
                        {item.eventMemory}
                      </p>
                    </div>

                    <div className="pt-4 border-t border-black/5 flex items-center justify-between text-xs font-mono font-semibold text-neutral-900 group-hover:text-black">
                      <span>View Story</span>
                      <ArrowUpRight className="w-4 h-4" />
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      </main>

      <Footer profile={profile} socialLinks={socialLinks} resumeUrl={profile.resumeUrl} />
    </div>
  );
}
