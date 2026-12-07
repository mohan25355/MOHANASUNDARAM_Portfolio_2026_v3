'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { Trophy, ArrowUpRight } from 'lucide-react';
import { Achievement, HomepageSectionConfig } from '@/types';
import { resolveContentUrl } from '@/lib/utils/urlResolver';
import { resolveAchievementImage } from '@/lib/utils/mediaResolver';

interface CompetitionDarkChapterProps {
  achievements: Achievement[];
  sectionConfig?: HomepageSectionConfig;
}

export const CompetitionDarkChapter: React.FC<CompetitionDarkChapterProps> = ({
  achievements,
  sectionConfig,
}) => {
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  if (sectionConfig && sectionConfig.enabled === false) {
    return null;
  }

  // Filter achievements for homepage display and sort by homepageOrder
  const hackathons = achievements
    .filter((a) => a.published !== false && a.showOnHomepage !== false)
    .sort((a, b) => (a.homepageOrder ?? a.sortOrder ?? 99) - (b.homepageOrder ?? b.sortOrder ?? 99))
    .slice(0, sectionConfig?.maxItems || 6);

  if (hackathons.length === 0) {
    return null;
  }

  return (
    <section
      id="chapter-05"
      data-nav-theme="dark"
      className="py-28 md:py-36 bg-[#080808] text-white relative overflow-hidden border-t border-white/10 select-none"
    >
      {/* Subtle Background Radial Grid */}
      <div className="absolute inset-0 opacity-[0.1] bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:32px_32px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6 md:px-12 relative z-10">
        {/* Chapter Header */}
        <div className="max-w-4xl mb-16">
          <span className="text-xs font-mono uppercase tracking-widest text-neutral-400 block mb-3 border border-white/20 px-3 py-1 rounded-full w-fit">
            {sectionConfig?.eyebrow || '05 / TESTING MYSELF UNDER PRESSURE'}
          </span>

          <h2 className="text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-white leading-[1.05] mb-6 whitespace-pre-line">
            &ldquo;{sectionConfig?.heading || 'Building taught me skills.\nCompetition taught me pressure.'}&rdquo;
          </h2>

          <div className="py-6 my-6 border-y border-white/15">
            <span className="text-3xl sm:text-5xl lg:text-6xl font-mono font-extrabold text-neutral-400 block tracking-tight whitespace-pre-line">
              {sectionConfig?.statement || '24 HOURS. ONE IDEA. A WORKING SOLUTION.'}
            </span>
          </div>

          <p className="text-base sm:text-lg text-neutral-400 leading-relaxed">
            {sectionConfig?.description ||
              'Hackathons forced me to convert software concepts into working code against strict countdown clocks. Rapid decision-making, core feature scoping, and teamwork under stress defined these milestones.'}
          </p>
        </div>

        {/* Hackathon Micro-Stories Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {hackathons.map((item, idx) => {
            const cardTitle = item.homepageTitle || item.title;
            const cardDesc = item.homepageDescription || item.eventMemory;
            const badgeText = item.homepageBadgeText || item.result;
            const ctaLabel = item.homepageCtaLabel || 'Read Event Story';
            const imageUrl = resolveAchievementImage(item);
            const targetUrl = resolveContentUrl(item);

            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
              >
                <Link
                  href={targetUrl}
                  className="group flex flex-col justify-between h-full bg-[#141414] border border-[#2A2A2A] rounded-xl overflow-hidden hover:border-white/40 transition-all duration-300 shadow-xl"
                >
                  <div>
                    {imageUrl && !brokenImages[item.id] && (
                      <div className="relative w-full aspect-[16/9] bg-neutral-900 overflow-hidden">
                        <Image
                          src={imageUrl}
                          alt={cardTitle}
                          fill
                          unoptimized={Boolean(imageUrl.startsWith('/api/'))}
                          sizes="(max-width: 768px) 100vw, 33vw"
                          onError={() =>
                            setBrokenImages((prev) => ({ ...prev, [item.id]: true }))
                          }
                          className="object-cover transition-transform duration-500 group-hover:scale-105"
                        />
                        <div className="absolute inset-0 bg-gradient-to-t from-[#141414] via-transparent to-transparent" />
                      </div>
                    )}

                    <div className="p-8">
                      <div className="flex items-center justify-between text-xs font-mono text-neutral-400 mb-4">
                        <span>{item.date}</span>
                        <span className="px-2.5 py-1 bg-white text-black font-bold uppercase rounded-full text-[10px]">
                          {badgeText}
                        </span>
                      </div>

                      <h3 className="text-xl font-bold text-white group-hover:text-neutral-200 transition-colors mb-2 leading-snug">
                        {cardTitle}
                      </h3>

                      <span className="text-xs font-mono text-neutral-500 block mb-4">
                        Organized by {item.organizer}
                      </span>

                      <p className="text-xs text-neutral-400 leading-relaxed line-clamp-4 italic mb-6">
                        &ldquo;{cardDesc}&rdquo;
                      </p>
                    </div>
                  </div>

                  <div className="px-8 pb-8 pt-4 border-t border-white/10 flex items-center justify-between text-xs font-mono text-white group-hover:text-neutral-300">
                    <span>{ctaLabel}</span>
                    <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
                </Link>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
