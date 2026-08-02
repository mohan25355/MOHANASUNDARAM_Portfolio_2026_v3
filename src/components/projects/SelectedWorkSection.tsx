'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowUpRight, Cpu, Layers } from 'lucide-react';
import { Project } from '@/types';
import { ImagePlaceholder } from '@/components/ui/ImagePlaceholder';

interface SelectedWorkSectionProps {
  projects: Project[];
}

export const SelectedWorkSection: React.FC<SelectedWorkSectionProps> = ({
  projects,
}) => {
  const featuredProjects = projects.slice(0, 4);

  return (
    <section id="featured-work" className="py-20 md:py-28 bg-[#F7F7F5] editorial-border-top">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 pb-6 editorial-border-bottom gap-4">
          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-neutral-500 block mb-2">
              01 / DISCOVERY
            </span>
            <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight text-neutral-950">
              Featured Projects
            </h2>
          </div>

          <Link
            href="/projects"
            className="inline-flex items-center gap-2 text-sm font-semibold text-neutral-900 hover:text-black group self-start md:self-auto"
          >
            <span>View All Projects</span>
            <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>

        {/* Projects Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
          {featuredProjects.map((project, idx) => (
            <motion.div
              key={project.id}
              initial={{ opacity: 0, y: 24 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: idx * 0.1 }}
            >
              <Link
                href={`/projects/${project.slug}`}
                className="group block bg-white rounded-xl overflow-hidden editorial-border hover:border-black/30 transition-all duration-300 hover:-translate-y-1 shadow-2xs hover:shadow-md"
              >
                {/* 65% Image Showcase */}
                <div className="relative w-full aspect-[16/10] overflow-hidden bg-neutral-100 border-b border-black/5">
                  <ImagePlaceholder
                    title={project.title}
                    category={project.category}
                    aspectRatio="aspect-[16/10]"
                  />
                  {/* Status Badge */}
                  <div className="absolute top-4 left-4 z-10">
                    <span className="inline-block px-3 py-1 bg-white/90 backdrop-blur-xs border border-black/10 rounded-full text-[10px] font-mono font-semibold uppercase tracking-wider text-neutral-800 shadow-2xs">
                      {project.status}
                    </span>
                  </div>
                </div>

                {/* 35% Information Content */}
                <div className="p-6 md:p-8 flex flex-col justify-between">
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="text-xs font-mono font-semibold uppercase tracking-wider text-neutral-500">
                        {project.category}
                      </span>
                      <span className="text-xs font-mono text-neutral-400">
                        {project.year}
                      </span>
                    </div>

                    <h3 className="text-xl md:text-2xl font-bold text-neutral-950 group-hover:text-black transition-colors mb-3 flex items-center justify-between">
                      <span>{project.title}</span>
                      <ArrowUpRight className="w-5 h-5 opacity-40 group-hover:opacity-100 transition-all duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                    </h3>

                    <p className="text-sm text-neutral-600 leading-relaxed mb-6 line-clamp-2">
                      {project.shortDescription}
                    </p>
                  </div>

                  {/* Technology Tags */}
                  <div className="flex flex-wrap items-center gap-2 pt-4 border-t border-black/5">
                    {project.technologies.slice(0, 4).map((tech) => (
                      <span
                        key={tech}
                        className="px-2.5 py-1 bg-neutral-100 text-neutral-700 text-[11px] font-mono rounded-md"
                      >
                        {tech}
                      </span>
                    ))}
                    {project.technologies.length > 4 && (
                      <span className="text-[11px] font-mono text-neutral-400">
                        +{project.technologies.length - 4} more
                      </span>
                    )}
                  </div>
                </div>
              </Link>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
