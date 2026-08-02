import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import Image from 'next/image';
import { serverDataService } from '@/lib/services/serverDataService';
import { Navbar } from '@/components/navigation/Navbar';
import { Footer } from '@/components/navigation/Footer';
import { ArrowUpRight } from 'lucide-react';
import { ImagePlaceholder } from '@/components/ui/ImagePlaceholder';
import { resolveProjectImage } from '@/lib/utils/mediaResolver';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'Projects — MOHANASUNDARAM B',
  description:
    'A collection of projects reflecting how Mohanasundaram B thinks, builds, experiments, and solves problems across Web Development, AI/ML, IoT, and Computer Vision.',
};

export default async function ProjectsPage() {
  const profile = await serverDataService.getProfile();
  const projects = await serverDataService.getProjects(true);
  const socialLinks = await serverDataService.getSocialLinks(true);

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <Navbar resumeUrl={profile.resumeUrl} />

      <main className="pt-32 pb-24 max-w-7xl mx-auto px-6 md:px-12">
        {/* Page Hero */}
        <div className="max-w-3xl mb-16">
          <span className="text-xs font-mono uppercase tracking-widest text-neutral-500 block mb-3">
            PORTFOLIO ARCHIVE
          </span>
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-neutral-950 mb-6">
            Projects &amp; Prototypes
          </h1>
          <p className="text-base sm:text-lg text-neutral-600 leading-relaxed">
            A comprehensive collection of software applications, artificial intelligence vision systems, IoT prototypes, and digital tools built by Mohanasundaram B.
          </p>
        </div>

        {/* Projects Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {projects.map((project) => {
            const imageUrl = resolveProjectImage(project);
            const altText = project.coverImageAlt || project.title;

            return (
              <Link
                key={project.id}
                href={`/projects/${project.slug}`}
                className="group flex flex-col h-full bg-[#F7F7F5] rounded-xl overflow-hidden editorial-border hover:border-black/30 transition-all duration-300 hover:-translate-y-1 shadow-2xs"
              >
                <div className="relative w-full aspect-[16/10] overflow-hidden bg-neutral-200 border-b border-black/5">
                  {imageUrl ? (
                    <Image
                      src={imageUrl}
                      alt={altText}
                      fill
                      unoptimized={Boolean(imageUrl.startsWith('/api/'))}
                      className="object-cover group-hover:scale-105 transition-transform duration-500"
                    />
                  ) : (
                    <ImagePlaceholder
                      title={project.title}
                      category={project.category}
                      aspectRatio="aspect-[16/10]"
                    />
                  )}
                  <div className="absolute top-3 left-3 z-10">
                    <span className="px-2.5 py-1 bg-white/90 backdrop-blur-xs border border-black/10 rounded-full text-[10px] font-mono font-semibold uppercase text-neutral-800">
                      {project.status}
                    </span>
                  </div>
                </div>

                <div className="p-6 flex flex-col justify-between flex-1">
                  <div>
                    <div className="flex items-center justify-between text-xs font-mono text-neutral-400 mb-2">
                      <span>{project.category}</span>
                      <span>{project.year}</span>
                    </div>

                    <h2 className="text-xl font-bold text-neutral-950 group-hover:text-black transition-colors mb-3 flex items-center justify-between">
                      <span>{project.title}</span>
                      <ArrowUpRight className="w-4 h-4 opacity-40 group-hover:opacity-100 transition-all" />
                    </h2>

                    <p className="text-xs text-neutral-600 leading-relaxed line-clamp-3 mb-6">
                      {project.shortDescription}
                    </p>
                  </div>

                  <div className="flex flex-wrap gap-1.5 pt-4 border-t border-black/5">
                    {project.technologies.slice(0, 3).map((t) => (
                      <span key={t} className="px-2 py-0.5 bg-white border border-black/5 rounded text-[10px] font-mono text-neutral-600">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      </main>

      <Footer socialLinks={socialLinks} resumeUrl={profile.resumeUrl} />
    </div>
  );
}
