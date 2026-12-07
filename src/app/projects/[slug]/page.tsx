import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { serverDataService } from '@/lib/services/serverDataService';
import { Navbar } from '@/components/navigation/Navbar';
import { Footer } from '@/components/navigation/Footer';
import { ArrowLeft, ExternalLink, Github, CheckCircle2, Award, Cpu, ShieldAlert, Workflow, FileCheck } from 'lucide-react';
import { SafeMediaImage } from '@/components/ui/SafeMediaImage';
import { resolveProjectImage } from '@/lib/utils/mediaResolver';
import { getSiteUrl } from '@/lib/seo/siteUrl';

export const dynamic = 'force-dynamic';
export const revalidate = 0;

interface ProjectDetailPageProps {
  params: {
    slug: string;
  };
}

export async function generateMetadata({ params }: ProjectDetailPageProps): Promise<Metadata> {
  const project = await serverDataService.getProjectBySlug(params.slug);
  if (!project || project.published === false) return { title: 'Project Not Found' };

  const siteUrl = getSiteUrl();
  const canonicalUrl = `${siteUrl}/projects/${project.slug}`;
  const title = project.seoTitle || `${project.title} — ${project.category} Project Case Study`;
  const description = project.seoDescription || project.shortDescription;
  const imageUrl = resolveProjectImage(project);
  const absImage = imageUrl
    ? imageUrl.startsWith('http')
      ? imageUrl
      : `${siteUrl}${imageUrl.startsWith('/') ? '' : '/'}${imageUrl}`
    : undefined;

  return {
    title,
    description,
    alternates: { canonical: canonicalUrl },
    openGraph: {
      title,
      description,
      url: canonicalUrl,
      type: 'article',
      ...(absImage ? { images: [{ url: absImage, alt: project.coverImageAlt || project.title }] } : {}),
    },
    twitter: {
      card: 'summary_large_image',
      title,
      description,
      ...(absImage ? { images: [absImage] } : {}),
    },
  };
}

export default async function ProjectDetailPage({ params }: ProjectDetailPageProps) {
  const project = await serverDataService.getProjectBySlug(params.slug);
  if (!project || project.published === false) notFound();

  const [profile, socialLinks, achievements, ipRecords] = await Promise.all([
    serverDataService.getProfile(),
    serverDataService.getSocialLinks(true),
    serverDataService.getAchievements(true),
    serverDataService.getIPRecords(true),
  ]);

  const linkedAchievements = achievements.filter(
    (a) =>
      a.associatedProjectId === project.id ||
      (project.associatedAchievementIds && project.associatedAchievementIds.includes(a.id))
  );
  const linkedIpRecords = ipRecords.filter((ip) => ip.relatedProjectId === project.id);

  const siteUrl = getSiteUrl();
  const pageUrl = `${siteUrl}/projects/${project.slug}`;
  const coverImage = resolveProjectImage(project);
  const galleryImages = Array.isArray(project.gallery) ? project.gallery.filter(Boolean) : [];

  const breadcrumbSchema = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: siteUrl },
      { '@type': 'ListItem', position: 2, name: 'Projects', item: `${siteUrl}/projects` },
      { '@type': 'ListItem', position: 3, name: project.title, item: pageUrl },
    ],
  };

  const projectSchema = {
    '@context': 'https://schema.org',
    '@type': 'CreativeWork',
    name: project.title,
    description: project.seoDescription || project.shortDescription,
    url: pageUrl,
    keywords: project.technologies.join(', '),
    author: {
      '@type': 'Person',
      name: profile.name,
      url: siteUrl,
    },
    ...(project.githubUrl ? { codeRepository: project.githubUrl } : {}),
  };

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(breadcrumbSchema) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(projectSchema) }}
      />

      <Navbar resumeUrl={profile.resumeUrl} />

      <main id="main-content" className="pt-28 sm:pt-32 pb-24 max-w-5xl mx-auto px-4 sm:px-6 md:px-12">
        {/* Back Link */}
        <Link
          href="/projects"
          className="inline-flex items-center gap-2 text-xs font-mono font-semibold uppercase text-neutral-600 hover:text-black mb-8 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Projects
        </Link>

        {/* Project Header */}
        <div className="mb-12 pb-8 editorial-border-bottom">
          <div className="flex flex-wrap items-center gap-3 mb-4">
            <span className="px-3 py-1 bg-black text-white text-xs font-mono font-bold uppercase rounded-full">
              {project.category}
            </span>
            <span className="px-3 py-1 bg-neutral-100 border border-black/10 text-neutral-800 text-xs font-mono rounded-full">
              {project.status}
            </span>
            <span className="text-xs font-mono text-neutral-500">{project.year}</span>
          </div>

          <h1 className="text-[clamp(1.85rem,5vw,3.75rem)] font-extrabold tracking-tight text-neutral-950 mb-6">
            {project.title}
          </h1>

          <p className="text-lg text-neutral-700 leading-relaxed mb-6">{project.shortDescription}</p>

          {project.fullDescription && (
            <p className="text-base text-neutral-600 leading-relaxed mb-8 whitespace-pre-line">
              {project.fullDescription}
            </p>
          )}

          {/* Action Links & Metadata Grid */}
          <div className="flex flex-wrap items-center gap-4 mb-8">
            {project.liveDemoUrl && (
              <a
                href={project.liveDemoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-black text-white text-xs font-mono font-semibold tracking-wide uppercase rounded-md hover:bg-neutral-800 transition-colors shadow-sm"
              >
                <span>Live Demo</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            {project.githubUrl && (
              <a
                href={project.githubUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 border border-black/20 text-neutral-900 text-xs font-mono font-semibold tracking-wide uppercase rounded-md hover:bg-neutral-50 transition-colors"
              >
                <Github className="w-3.5 h-3.5" />
                <span>Source Code</span>
              </a>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 p-4 bg-[#F7F7F5] rounded-lg border border-black/5 text-xs font-mono">
            <div>
              <span className="text-neutral-500 block uppercase text-[10px]">Role</span>
              <span className="font-bold text-neutral-900">{project.role}</span>
            </div>
            <div>
              <span className="text-neutral-500 block uppercase text-[10px]">Team</span>
              <span className="font-bold text-neutral-900">{project.team || 'Solo Build'}</span>
            </div>
            <div>
              <span className="text-neutral-500 block uppercase text-[10px]">Timeline</span>
              <span className="font-bold text-neutral-900">{project.year}</span>
            </div>
            <div>
              <span className="text-neutral-500 block uppercase text-[10px]">Status</span>
              <span className="font-bold text-neutral-900">{project.status}</span>
            </div>
          </div>
        </div>

        {/* Cover Graphic / Image */}
        <div className="mb-16 rounded-xl overflow-hidden shadow-sm relative aspect-[16/9] bg-neutral-900 border border-black/15">
          <SafeMediaImage
            src={coverImage}
            alt={project.coverImageAlt || `${project.title} showcase by Mohanasundaram B`}
            title={project.title}
            category={project.category}
            aspectRatio="aspect-[16/9]"
            priority
          />
        </div>

        {/* Deep Dive Case Study Content */}
        <div className="space-y-16">
          {(project.problem || project.idea) && (
            <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="p-8 bg-[#F7F7F5] rounded-xl border border-black/5">
                <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-neutral-600 mb-3">
                  <ShieldAlert className="w-4 h-4 text-black" />
                  <span>01. The Problem</span>
                </div>
                <p className="text-sm text-neutral-800 leading-relaxed">{project.problem}</p>
              </div>

              <div className="p-8 bg-[#F7F7F5] rounded-xl border border-black/5">
                <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-neutral-600 mb-3">
                  <Cpu className="w-4 h-4 text-black" />
                  <span>02. The Idea</span>
                </div>
                <p className="text-sm text-neutral-800 leading-relaxed">{project.idea}</p>
              </div>
            </section>
          )}

          {project.solution && (
            <section className="py-8 border-t border-black/10">
              <h2 className="text-2xl font-extrabold text-neutral-950 mb-4">The Solution</h2>
              <p className="text-base text-neutral-700 leading-relaxed max-w-3xl">{project.solution}</p>
            </section>
          )}

          <section className="py-8 border-t border-black/10">
            <h2 className="text-2xl font-extrabold text-neutral-950 mb-4">
              My Specific Role &amp; Engineering Contribution
            </h2>
            {project.myContribution && (
              <p className="text-base text-neutral-700 leading-relaxed max-w-3xl mb-6">
                {project.myContribution}
              </p>
            )}

            <div className="flex flex-wrap gap-2">
              {project.technologies.map((tech) => (
                <span
                  key={tech}
                  className="px-3 py-1 bg-[#F7F7F5] border border-black/10 rounded-md text-xs font-mono font-semibold text-neutral-800"
                >
                  {tech}
                </span>
              ))}
            </div>
          </section>

          {project.architectureWorkflow && (
            <section className="py-8 border-t border-black/10">
              <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-neutral-600 mb-4">
                <Workflow className="w-4 h-4 text-black" />
                <span>System Architecture &amp; Data Pipeline</span>
              </div>

              <div className="p-6 bg-neutral-900 text-white rounded-xl font-mono text-xs leading-loose overflow-x-auto shadow-inner">
                <code>{project.architectureWorkflow}</code>
              </div>
            </section>
          )}

          {(project.challenges || project.solutionProcess) && (
            <section className="grid grid-cols-1 md:grid-cols-2 gap-8 py-8 border-t border-black/10">
              <div>
                <h3 className="text-lg font-bold text-neutral-950 mb-3">Technical Challenges</h3>
                <p className="text-sm text-neutral-700 leading-relaxed">{project.challenges}</p>
              </div>

              <div>
                <h3 className="text-lg font-bold text-neutral-950 mb-3">
                  Solution Process &amp; Engineering Resolution
                </h3>
                <p className="text-sm text-neutral-700 leading-relaxed">{project.solutionProcess}</p>
              </div>
            </section>
          )}

          {(project.outcome || project.learnings) && (
            <section className="py-8 border-t border-black/10 grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="p-6 bg-emerald-50/60 border border-emerald-200/70 rounded-xl">
                <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-emerald-900 mb-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  <span>Outcome &amp; Results</span>
                </div>
                <p className="text-sm text-neutral-800 leading-relaxed">{project.outcome}</p>
              </div>

              <div className="p-6 bg-[#F7F7F5] border border-black/5 rounded-xl">
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-600 block mb-2">
                  Key Engineering Learnings
                </span>
                <p className="text-sm text-neutral-800 leading-relaxed">{project.learnings}</p>
              </div>
            </section>
          )}

          {/* PROJECT GALLERY IMAGES */}
          {galleryImages.length > 0 && (
            <section className="py-8 border-t border-black/10">
              <h2 className="text-2xl font-extrabold text-neutral-950 mb-6">Project Gallery</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {galleryImages.map((imgUrl, idx) => (
                  <div
                    key={`${imgUrl}-${idx}`}
                    className="relative aspect-[16/10] rounded-xl overflow-hidden bg-neutral-100 border border-black/10"
                  >
                    <SafeMediaImage
                      src={imgUrl}
                      alt={`${project.title} interface screenshot ${idx + 1}`}
                      title={project.title}
                      category={project.category}
                      aspectRatio="aspect-[16/10]"
                    />
                  </div>
                ))}
              </div>
            </section>
          )}

          {/* LINKED IP RECORDS */}
          {linkedIpRecords.length > 0 && (
            <section className="py-8 border-t border-black/10">
              <h2 className="text-2xl font-extrabold text-neutral-950 mb-6 flex items-center gap-2">
                <FileCheck className="w-6 h-6 text-black" />
                <span>Related Intellectual Property</span>
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {linkedIpRecords.map((ip) => (
                  <Link
                    key={ip.id}
                    href={`/intellectual-property/${ip.slug}`}
                    className="p-6 bg-[#F7F7F5] rounded-xl border border-black/10 hover:border-black transition-colors block"
                  >
                    <span className="text-[10px] font-mono uppercase font-bold text-neutral-500 block mb-1">
                      {ip.type} — {ip.applicationNumber || ip.designNumber}
                    </span>
                    <h3 className="text-base font-bold text-neutral-950 mb-2">{ip.title}</h3>
                    <p className="text-xs text-neutral-600 line-clamp-2">{ip.description}</p>
                  </Link>
                ))}
              </div>
            </section>
          )}

          {/* CONNECTED ACHIEVEMENTS & RECOGNITION */}
          {linkedAchievements.length > 0 && (
            <section className="py-8 border-t border-black/10">
              <h2 className="text-2xl font-extrabold text-neutral-950 mb-6 flex items-center gap-2">
                <Award className="w-6 h-6 text-black" />
                <span>Associated Achievements &amp; Recognition</span>
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                {linkedAchievements.map((ach) => (
                  <Link
                    key={ach.id}
                    href={`/achievements/${ach.slug}`}
                    className="p-6 bg-[#F7F7F5] rounded-xl border border-black/10 hover:border-black transition-colors block group"
                  >
                    <span className="text-[10px] font-mono uppercase font-bold text-neutral-500 block mb-1">
                      {ach.category} — {ach.result}
                    </span>
                    <h3 className="text-base font-bold text-neutral-950 group-hover:text-black mb-2">
                      {ach.title}
                    </h3>
                    <p className="text-xs text-neutral-600 line-clamp-2">{ach.eventMemory}</p>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>

      <Footer profile={profile} socialLinks={socialLinks} resumeUrl={profile.resumeUrl} />
    </div>
  );
}
