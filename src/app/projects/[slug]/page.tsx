import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { serverDataService } from '@/lib/services/serverDataService';
import { Navbar } from '@/components/navigation/Navbar';
import { Footer } from '@/components/navigation/Footer';
import { ArrowLeft, ExternalLink, Github, CheckCircle2, Award, Cpu, ShieldAlert, Workflow } from 'lucide-react';
import { ImagePlaceholder } from '@/components/ui/ImagePlaceholder';
import { resolveProjectImage } from '@/lib/utils/mediaResolver';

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

  return {
    title: `${project.title} — Project Case Study | MOHANASUNDARAM B`,
    description: project.shortDescription,
  };
}

export default async function ProjectDetailPage({ params }: ProjectDetailPageProps) {
  const project = await serverDataService.getProjectBySlug(params.slug);
  if (!project || project.published === false) notFound();

  const profile = await serverDataService.getProfile();
  const socialLinks = await serverDataService.getSocialLinks(true);
  const achievements = await serverDataService.getAchievements(true);

  // Filter linked achievements
  const linkedAchievements = achievements.filter(
    (a) => a.associatedProjectId === project.id || (project.associatedAchievementIds && project.associatedAchievementIds.includes(a.id))
  );

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <Navbar resumeUrl={profile.resumeUrl} />

      <main className="pt-32 pb-24 max-w-5xl mx-auto px-6 md:px-12">
        {/* Back Link */}
        <Link
          href="/projects"
          className="inline-flex items-center gap-2 text-xs font-mono font-semibold uppercase text-neutral-500 hover:text-black mb-8 transition-colors"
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
            <span className="text-xs font-mono text-neutral-400">
              {project.year}
            </span>
          </div>

          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-neutral-950 mb-6">
            {project.title}
          </h1>

          <p className="text-lg text-neutral-600 leading-relaxed mb-8">
            {project.shortDescription}
          </p>

          {/* Action Links & Metadata Grid */}
          <div className="flex flex-wrap items-center gap-4 mb-8">
            {project.liveDemoUrl && (
              <a
                href={project.liveDemoUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-black text-white text-xs font-mono font-semibold tracking-wide uppercase rounded-md hover:bg-neutral-800 transition-colors shadow-2xs"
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

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 p-4 bg-[#F7F7F5] rounded-lg border border-black/5 text-xs font-mono">
            <div>
              <span className="text-neutral-400 block uppercase text-[10px]">Role</span>
              <span className="font-bold text-neutral-900">{project.role}</span>
            </div>
            <div>
              <span className="text-neutral-400 block uppercase text-[10px]">Team</span>
              <span className="font-bold text-neutral-900">{project.team || 'Solo Build'}</span>
            </div>
            <div>
              <span className="text-neutral-400 block uppercase text-[10px]">Timeline</span>
              <span className="font-bold text-neutral-900">{project.year}</span>
            </div>
            <div>
              <span className="text-neutral-400 block uppercase text-[10px]">Status</span>
              <span className="font-bold text-neutral-900">{project.status}</span>
            </div>
          </div>
        </div>

        {/* Cover Graphic / Image */}
        <div className="mb-16 rounded-xl overflow-hidden shadow-xs relative aspect-[16/9] bg-neutral-900 border border-black/15">
          {resolveProjectImage(project) ? (
            <img
              src={resolveProjectImage(project)!}
              alt={project.coverImageAlt || project.title}
              className="w-full h-full object-cover"
            />
          ) : (
            <ImagePlaceholder
              title={project.title}
              category={project.category}
              aspectRatio="aspect-[16/9]"
            />
          )}
        </div>

        {/* Deep Dive Case Study Content */}
        <div className="space-y-16">
          {/* THE PROBLEM & IDEA */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="p-8 bg-[#F7F7F5] rounded-xl border border-black/5">
              <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-neutral-500 mb-3">
                <ShieldAlert className="w-4 h-4 text-black" />
                <span>01. The Problem</span>
              </div>
              <p className="text-sm text-neutral-800 leading-relaxed">
                {project.problem}
              </p>
            </div>

            <div className="p-8 bg-[#F7F7F5] rounded-xl border border-black/5">
              <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-neutral-500 mb-3">
                <Cpu className="w-4 h-4 text-black" />
                <span>02. The Idea</span>
              </div>
              <p className="text-sm text-neutral-800 leading-relaxed">
                {project.idea}
              </p>
            </div>
          </section>

          {/* THE SOLUTION */}
          <section className="py-8 border-t border-black/10">
            <h2 className="text-2xl font-extrabold text-neutral-950 mb-4">
              The Solution
            </h2>
            <p className="text-base text-neutral-700 leading-relaxed max-w-3xl">
              {project.solution}
            </p>
          </section>

          {/* MY ROLE & CONTRIBUTIONS */}
          <section className="py-8 border-t border-black/10">
            <h2 className="text-2xl font-extrabold text-neutral-950 mb-4">
              My Specific Role &amp; Engineering Contribution
            </h2>
            <p className="text-base text-neutral-700 leading-relaxed max-w-3xl mb-6">
              {project.myContribution}
            </p>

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

          {/* SYSTEM ARCHITECTURE & WORKFLOW */}
          {project.architectureWorkflow && (
            <section className="py-8 border-t border-black/10">
              <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-neutral-500 mb-4">
                <Workflow className="w-4 h-4 text-black" />
                <span>System Architecture &amp; Data Pipeline</span>
              </div>

              <div className="p-6 bg-neutral-900 text-white rounded-xl font-mono text-xs leading-loose overflow-x-auto shadow-inner">
                <code>{project.architectureWorkflow}</code>
              </div>
            </section>
          )}

          {/* CHALLENGES & SOLUTION PROCESS */}
          <section className="grid grid-cols-1 md:grid-cols-2 gap-8 py-8 border-t border-black/10">
            <div>
              <h3 className="text-lg font-bold text-neutral-950 mb-3">
                Technical Challenges
              </h3>
              <p className="text-sm text-neutral-700 leading-relaxed">
                {project.challenges}
              </p>
            </div>

            <div>
              <h3 className="text-lg font-bold text-neutral-950 mb-3">
                Solution Process &amp; Engineering Resolution
              </h3>
              <p className="text-sm text-neutral-700 leading-relaxed">
                {project.solutionProcess}
              </p>
            </div>
          </section>

          {/* OUTCOME & LEARNINGS */}
          <section className="py-8 border-t border-black/10 grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="p-6 bg-emerald-50/50 border border-emerald-200/60 rounded-xl">
              <div className="flex items-center gap-2 text-xs font-mono font-bold uppercase tracking-wider text-emerald-900 mb-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Outcome &amp; Results</span>
              </div>
              <p className="text-sm text-neutral-800 leading-relaxed">
                {project.outcome}
              </p>
            </div>

            <div className="p-6 bg-[#F7F7F5] border border-black/5 rounded-xl">
              <span className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-500 block mb-2">
                Key Engineering Learnings
              </span>
              <p className="text-sm text-neutral-800 leading-relaxed">
                {project.learnings}
              </p>
            </div>
          </section>

          {/* CONNECTED ACHIEVEMENTS & PATENTS */}
          {linkedAchievements.length > 0 && (
            <section className="py-8 border-t border-black/10">
              <h2 className="text-2xl font-extrabold text-neutral-950 mb-6 flex items-center gap-2">
                <Award className="w-6 h-6 text-black" />
                <span>Associated Achievements &amp; Patent Recognition</span>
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
                    <h4 className="text-base font-bold text-neutral-950 group-hover:text-black mb-2">
                      {ach.title}
                    </h4>
                    <p className="text-xs text-neutral-600 line-clamp-2">
                      {ach.eventMemory}
                    </p>
                  </Link>
                ))}
              </div>
            </section>
          )}
        </div>
      </main>

      <Footer socialLinks={socialLinks} resumeUrl={profile.resumeUrl} />
    </div>
  );
}
