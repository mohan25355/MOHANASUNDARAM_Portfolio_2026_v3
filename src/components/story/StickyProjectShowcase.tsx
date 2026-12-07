'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { Project, HomepageSectionConfig } from '@/types';
import { ImagePlaceholder } from '@/components/ui/ImagePlaceholder';
import { resolveContentUrl } from '@/lib/utils/urlResolver';
import { resolveProjectImage } from '@/lib/utils/mediaResolver';

interface StickyProjectShowcaseProps {
  projects: Project[];
  sectionConfig?: HomepageSectionConfig;
}

export const StickyProjectShowcase: React.FC<StickyProjectShowcaseProps> = ({
  projects,
  sectionConfig,
}) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  // Filter projects for homepage display and sort by homepageOrder
  const featured = projects
    .filter((p) => p.published !== false && p.showOnHomepage !== false)
    .sort((a, b) => (a.homepageOrder ?? a.sortOrder ?? 99) - (b.homepageOrder ?? b.sortOrder ?? 99));

  if (sectionConfig && sectionConfig.enabled === false) {
    return null;
  }

  if (featured.length === 0) {
    return null;
  }

  const currentActive = featured[activeIdx] || featured[0];
  const activeImageUrl = resolveProjectImage(currentActive);
  const activeImageAlt = currentActive.homepageImageAlt || currentActive.coverImageAlt || currentActive.title;
  const activeTitle = currentActive.homepageShortTitle || currentActive.title;
  const activeDesc = currentActive.homepageDescription || currentActive.shortDescription;
  const activeBadge = currentActive.homepageBadge || currentActive.status;
  const activeTargetUrl = resolveContentUrl(currentActive);

  return (
    <section id="chapter-04" data-nav-theme="light" className="py-24 md:py-32 bg-[#F7F7F5] editorial-border-top relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12">
        {/* Chapter Header */}
        <div className="max-w-3xl mb-16">
          <span className="text-xs font-mono uppercase tracking-widest text-neutral-600 block mb-3">
            {sectionConfig?.eyebrow || '04 / BUILDING REAL THINGS'}
          </span>
          <h2 className="text-[clamp(1.85rem,4.5vw,3.75rem)] font-extrabold tracking-tight text-neutral-950 leading-[1.05] mb-6 whitespace-pre-line">
            &ldquo;{sectionConfig?.heading || 'Then ideas became products.'}&rdquo;
          </h2>
          <p className="text-base sm:text-lg text-neutral-700 leading-relaxed">
            {sectionConfig?.description ||
              'From deep learning agricultural diagnostic platforms to smart load forecasting models and hardware IoT micro-controllers, here is the proof of engineering execution.'}
          </p>
        </div>

        {/* Desktop Interactive Showcase */}
        <div className="hidden lg:grid grid-cols-12 gap-12 items-start">
          {/* Left Side Project Selector List */}
          <div className="col-span-5 flex flex-col gap-6 sticky top-28">
            <span className="text-[10px] font-mono font-bold uppercase tracking-widest text-neutral-600">
              {sectionConfig?.featuredLabel || 'FEATURED PRODUCT CASE STUDIES'} ({featured.length})
            </span>

            {featured.map((proj, idx) => {
              const isActive = activeIdx === idx;
              const titleText = proj.homepageShortTitle || proj.title;
              const descText = proj.homepageDescription || proj.shortDescription;
              const badgeText = proj.homepageBadge || proj.status;
              const targetUrl = resolveContentUrl(proj);

              return (
                <div
                  key={proj.id}
                  onMouseEnter={() => setActiveIdx(idx)}
                  className={`w-full text-left p-6 rounded-xl border transition-all duration-300 ${
                    isActive
                      ? 'bg-white border-black shadow-md'
                      : 'bg-transparent border-black/10 hover:border-black/30'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => setActiveIdx(idx)}
                    aria-expanded={isActive}
                    className="w-full text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black rounded"
                  >
                    <div className="flex items-center justify-between text-xs font-mono mb-2">
                      <span className={`font-bold ${isActive ? 'text-black' : 'text-neutral-600'}`}>
                        0{idx + 1} / {proj.category}
                      </span>
                      <span className="text-neutral-600">{proj.year}</span>
                    </div>

                    <h3 className={`text-xl font-extrabold tracking-tight ${isActive ? 'text-black mb-2' : 'text-neutral-800'}`}>
                      {titleText}
                    </h3>
                  </button>

                  {isActive && (
                    <motion.div
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.2 }}
                      className="space-y-4 pt-2"
                    >
                      <p className="text-xs text-neutral-600 leading-relaxed">
                        {descText}
                      </p>

                      <div className="flex items-center justify-between pt-3 border-t border-black/10">
                        <span className="text-[10px] font-mono font-bold uppercase text-neutral-600">
                          {badgeText}
                        </span>
                        <Link
                          href={targetUrl}
                          className="inline-flex items-center gap-1.5 text-xs font-bold text-black hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black rounded"
                        >
                          <span>{proj.homepageCtaLabel || 'Explore Case Study'}</span>
                          <ArrowUpRight className="w-3.5 h-3.5" />
                        </Link>
                      </div>
                    </motion.div>
                  )}
                </div>
              );
            })}
          </div>

          {/* Right Side Sticky Large Visual Preview */}
          <div className="col-span-7 sticky top-28">
            <motion.div
              key={currentActive.id}
              initial={{ opacity: 0, scale: 0.98 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4 }}
              className="bg-white rounded-2xl overflow-hidden border border-black/15 shadow-xl p-4 flex flex-col"
            >
              <div className="relative w-full aspect-[16/10] overflow-hidden rounded-xl bg-neutral-900 mb-6 group">
                {activeImageUrl && !brokenImages[currentActive.id] ? (
                  <>
                    <Image
                      src={activeImageUrl}
                      alt={activeImageAlt}
                      fill
                      unoptimized={Boolean(activeImageUrl.startsWith('/api/'))}
                      sizes="(max-width: 768px) 100vw, 50vw"
                      onError={() =>
                        setBrokenImages((prev) => ({ ...prev, [currentActive.id]: true }))
                      }
                      className="object-cover object-center transition-transform duration-700 group-hover:scale-[1.025]"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent pointer-events-none" />
                  </>
                ) : (
                  <ImagePlaceholder
                    title={activeTitle}
                    category={currentActive.category}
                    aspectRatio="aspect-[16/10]"
                  />
                )}
                <div className="absolute top-4 left-4 z-10">
                  <span className="px-3 py-1 bg-black/90 text-white text-[10px] font-mono font-bold uppercase rounded-full border border-white/20 backdrop-blur-md">
                    {activeBadge}
                  </span>
                </div>
              </div>

              <div className="px-4 pb-4">
                <div className="flex items-center justify-between mb-2">
                  <span className="text-xs font-mono font-bold text-neutral-400 uppercase">
                    TECHNOLOGY STACK
                  </span>
                  <span className="text-xs font-mono text-neutral-500">
                    Role: {currentActive.role}
                  </span>
                </div>

                <div className="flex flex-wrap gap-2 mb-4">
                  {currentActive.technologies.map((t) => (
                    <span key={t} className="px-3 py-1 bg-[#F7F7F5] border border-black/10 rounded-md text-xs font-mono text-neutral-800">
                      {t}
                    </span>
                  ))}
                </div>

                <Link
                  href={activeTargetUrl}
                  className="w-full py-3 bg-black text-white text-xs font-mono font-bold uppercase rounded-lg hover:bg-neutral-800 transition-colors flex items-center justify-center gap-2 shadow-sm"
                >
                  <span>{currentActive.homepageCtaLabel || 'Read Full Technical Breakdown'}</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Link>
              </div>
            </motion.div>
          </div>
        </div>

        {/* Mobile View Projects Cards */}
        <div className="block lg:hidden space-y-6">
          {featured.map((proj, idx) => {
            const imgUrl = resolveProjectImage(proj);
            const targetUrl = resolveContentUrl(proj);
            return (
              <div key={proj.id} className="bg-white rounded-xl border border-black/10 shadow-sm overflow-hidden">
                {imgUrl && !brokenImages[proj.id] ? (
                  <div className="relative w-full aspect-[16/10] bg-neutral-900">
                    <Image
                      src={imgUrl}
                      alt={proj.homepageImageAlt || proj.coverImageAlt || proj.title}
                      fill
                      sizes="(max-width: 1024px) 100vw, 50vw"
                      unoptimized={Boolean(imgUrl.startsWith('/api/'))}
                      onError={() => setBrokenImages((prev) => ({ ...prev, [proj.id]: true }))}
                      className="object-cover"
                    />
                  </div>
                ) : (
                  <ImagePlaceholder
                    title={proj.homepageShortTitle || proj.title}
                    category={proj.category}
                    aspectRatio="aspect-[16/10]"
                  />
                )}
                <div className="p-6">
                  <span className="text-xs font-mono font-bold text-neutral-600 block mb-1">0{idx + 1} / {proj.category}</span>
                  <h3 className="text-xl font-extrabold text-neutral-950 mb-2">{proj.homepageShortTitle || proj.title}</h3>
                  <p className="text-xs text-neutral-600 mb-4">{proj.homepageDescription || proj.shortDescription}</p>
                  <Link href={targetUrl} className="text-xs font-bold text-black underline inline-flex items-center gap-1 py-1">
                    <span>{proj.homepageCtaLabel || 'View Project Details'}</span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
