'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { Award, ArrowUpRight, Trophy, FileCheck } from 'lucide-react';
import { Achievement } from '@/types';
import { SafeMediaImage } from '@/components/ui/SafeMediaImage';
import { resolveAchievementImage } from '@/lib/utils/mediaResolver';

interface AchievementsSectionProps {
  achievements: Achievement[];
}

export const AchievementsSection: React.FC<AchievementsSectionProps> = ({
  achievements,
}) => {
  const featured = achievements.slice(0, 3);

  return (
    <section className="py-24 bg-[#F7F7F5] editorial-border-top">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-12 pb-6 editorial-border-bottom gap-4">
          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-neutral-500 block mb-2">
              05 / RECOGNITION
            </span>
            <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight text-neutral-950">
              Selected Achievements
            </h2>
          </div>

          <Link
            href="/achievements"
            className="inline-flex items-center gap-2 text-sm font-semibold text-neutral-900 hover:text-black group self-start md:self-auto"
          >
            <span>Explore All Achievements</span>
            <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
        </div>

        {/* Achievements Cards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
          {featured.map((item, idx) => {
            const imageUrl = resolveAchievementImage(item);
            return (
              <motion.div
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: idx * 0.1 }}
              >
                <Link
                  href={`/achievements/${item.slug}`}
                  className="group flex flex-col h-full bg-white rounded-xl overflow-hidden editorial-border hover:border-black/30 transition-all duration-300 hover:-translate-y-1 shadow-2xs hover:shadow-md"
                >
                  {/* Visual Header */}
                  <div className="relative w-full aspect-[16/10] overflow-hidden bg-neutral-100 border-b border-black/5">
                    <SafeMediaImage
                      src={imageUrl}
                      alt={item.coverImageAlt || item.title}
                      title={item.title}
                      category={item.category}
                      aspectRatio="aspect-[16/10]"
                    />
                  <div className="absolute top-3 left-3 z-10 flex items-center gap-2">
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

                {/* Content */}
                <div className="p-6 flex flex-col justify-between flex-1">
                  <div>
                    <div className="flex items-center justify-between text-xs font-mono text-neutral-400 mb-2">
                      <span>{item.organizer}</span>
                      <span>{item.date}</span>
                    </div>

                    <h3 className="text-lg font-bold text-neutral-950 group-hover:text-black transition-colors mb-3 leading-snug">
                      {item.title}
                    </h3>

                    <p className="text-xs text-neutral-600 leading-relaxed line-clamp-3 mb-6">
                      {item.eventMemory}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-black/5 flex items-center justify-between text-xs font-mono font-semibold text-neutral-900 group-hover:text-black">
                    <span>Read Story</span>
                    <ArrowUpRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </div>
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
