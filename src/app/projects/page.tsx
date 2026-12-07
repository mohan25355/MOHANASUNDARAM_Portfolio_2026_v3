import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { serverDataService } from '@/lib/services/serverDataService';
import { Navbar } from '@/components/navigation/Navbar';
import { Footer } from '@/components/navigation/Footer';
import { ArrowUpRight } from 'lucide-react';
import { SafeMediaImage } from '@/components/ui/SafeMediaImage';
import { resolveProjectImage } from '@/lib/utils/mediaResolver';
import { getSiteUrl } from '@/lib/seo/siteUrl';

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: 'Projects — Software Engineering, AI & IoT Portfolio',
  description:
    'Explore full-stack web applications, CNN computer vision platforms, machine learning tools, and IoT prototypes built by Mohanasundaram B.',
  alternates: {
    canonical: `${siteUrl}/projects`,
  },
  openGraph: {
    title: 'Projects by Mohanasundaram B — Software, AI & Full-Stack Systems',
    description:
      'Case studies across EcoVision AI, Electricity Load Forecasting, Crop Disease Prediction, Smart 4-DOF Crane, and web applications.',
    url: `${siteUrl}/projects`,
    type: 'website',
    images: [
      {
        url: `${siteUrl}/images/projects/ecovision-real.jpg`,
        width: 1200,
        height: 675,
        alt: 'EcoVision AI and software engineering projects by Mohanasundaram B',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Projects — Mohanasundaram B',
    description:
      'Software engineering, AI/ML computer vision, and full-stack web projects by Mohanasundaram B.',
    images: [`${siteUrl}/images/projects/ecovision-real.jpg`],
  },
};

export default async function ProjectsPage() {
  const [profile, projects, socialLinks] = await Promise.all([
    serverDataService.getProfile(),
    serverDataService.getProjects(true),
    serverDataService.getSocialLinks(true),
  ]);

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: 'Projects', item: `${siteUrl}/projects` },
    ],
  };

  const collectionSchema = {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    name: 'Projects by Mohanasundaram B',
    url: `${siteUrl}/projects`,
    mainEntity: {
      '@type': 'ItemList',
      itemListElement: projects.map((p, idx) => ({
        '@type': 'ListItem',
        position: idx + 1,
        url: `${siteUrl}/projects/${p.slug}`,
        name: p.title,
      })),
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
        dangerouslySetInnerHTML={{ __html: JSON.stringify(collectionSchema) }}
      />

      <Navbar resumeUrl={profile.resumeUrl} />

      <main id="main-content" className="pt-28 sm:pt-32 pb-24 max-w-7xl mx-auto px-4 sm:px-6 md:px-12">
        <nav aria-label="Breadcrumb" className="mb-8">
          <ol className="flex items-center gap-2 text-xs font-mono text-neutral-600">
            <li>
              <Link href="/" className="hover:text-black transition-colors">
                Home
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-semibold text-neutral-900">
              Projects
            </li>
          </ol>
        </nav>

        {/* Page Hero */}
        <div className="max-w-3xl mb-16">
          <span className="text-xs font-mono uppercase tracking-widest text-neutral-600 block mb-3">
            PORTFOLIO ARCHIVE
          </span>
          <h1 className="text-[clamp(2rem,5vw,3.75rem)] font-extrabold tracking-tight text-neutral-950 mb-6">
            Projects &amp; Prototypes
          </h1>
          <p className="text-base sm:text-lg text-neutral-600 leading-relaxed">
            A comprehensive collection of software applications, AI computer vision systems, IoT prototypes, and web platforms built by Mohanasundaram B.
          </p>
        </div>

        {/* Projects Grid */}
        {projects.length === 0 ? (
          <div className="p-12 bg-[#F7F7F5] rounded-xl border border-black/10 text-center font-mono text-xs text-neutral-600">
            No published projects available right now.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
            {projects.map((project) => {
              const imageUrl = resolveProjectImage(project);
              const altText = project.coverImageAlt || `${project.title} — ${project.category} project by Mohanasundaram B`;

              return (
                <Link
                  key={project.id}
                  href={`/projects/${project.slug}`}
                  className="group flex flex-col h-full bg-[#F7F7F5] rounded-xl overflow-hidden editorial-border hover:border-black/30 transition-all duration-300 hover:-translate-y-1 shadow-sm"
                >
                  <div className="relative w-full aspect-[16/10] overflow-hidden bg-neutral-200 border-b border-black/5">
                    <SafeMediaImage
                      src={imageUrl}
                      alt={altText}
                      title={project.title}
                      category={project.category}
                      aspectRatio="aspect-[16/10]"
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                    <div className="absolute top-3 left-3 z-10">
                      <span className="px-2.5 py-1 bg-white/95 backdrop-blur-sm border border-black/10 rounded-full text-[10px] font-mono font-semibold uppercase text-neutral-900">
                        {project.status}
                      </span>
                    </div>
                  </div>

                  <div className="p-6 flex flex-col justify-between flex-1">
                    <div>
                      <div className="flex items-center justify-between text-xs font-mono text-neutral-600 mb-2">
                        <span>{project.category}</span>
                        <span>{project.year}</span>
                      </div>

                      <h2 className="text-xl font-bold text-neutral-950 group-hover:text-black transition-colors mb-3 flex items-center justify-between">
                        <span>{project.title}</span>
                        <ArrowUpRight className="w-4 h-4 opacity-40 group-hover:opacity-100 transition-all shrink-0" />
                      </h2>

                      <p className="text-xs text-neutral-600 leading-relaxed line-clamp-3 mb-6">
                        {project.shortDescription}
                      </p>
                    </div>

                    <div className="flex flex-wrap gap-1.5 pt-4 border-t border-black/5">
                      {project.technologies.slice(0, 4).map((t) => (
                        <span key={t} className="px-2 py-0.5 bg-white border border-black/5 rounded text-[10px] font-mono text-neutral-700">
                          {t}
                        </span>
                      ))}
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </main>

      <Footer profile={profile} socialLinks={socialLinks} resumeUrl={profile.resumeUrl} />
    </div>
  );
}
