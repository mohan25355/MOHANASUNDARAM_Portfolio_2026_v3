'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { ExperienceItem } from '@/types';
import { Award, Briefcase, GraduationCap, Trophy, ChevronRight } from 'lucide-react';

interface MilestoneJourneyTimelineProps {
  experience: ExperienceItem[];
}

export const MilestoneJourneyTimeline: React.FC<MilestoneJourneyTimelineProps> = ({
  experience,
}) => {
  const journeyTimeline = [...(experience || [])]
    .sort((a, b) => (a.sortOrder ?? 0) - (b.sortOrder ?? 0))
    .map((item) => ({
      id: item.id,
      year: item.year,
      title: item.role.toUpperCase(),
      role: item.role,
      organization: item.organization,
      whatIDid: item.description,
      whatILearned:
        item.technologies && item.technologies.length > 0
          ? item.technologies.join(' • ')
          : item.location || 'Production Systems & Execution',
      whatItLedTo:
        item.achievements && item.achievements.length > 0
          ? item.achievements.join(' • ')
          : `${item.type} milestone at ${item.organization}`,
      type: item.type,
    }));

  return (
    <section id="chapter-06" data-nav-theme="light" className="py-24 md:py-32 bg-white editorial-border-top relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12">
        {/* Chapter Header */}
        <div className="max-w-3xl mb-16">
          <span className="text-xs font-mono uppercase tracking-widest text-neutral-600 block mb-3">
            06 / MILESTONES &amp; JOURNEY
          </span>
          <h2 className="text-[clamp(1.85rem,4.5vw,3.75rem)] font-extrabold tracking-tight text-neutral-950 leading-[1.05] mb-6">
            &ldquo;Some moments <br className="hidden sm:inline" />
            became milestones.&rdquo;
          </h2>
          <p className="text-base sm:text-lg text-neutral-700 leading-relaxed">
            Every client delivery, internship sprint, patent application, and hackathon win contributed directly to how I write code, architect software, and approach technical problems today.
          </p>
        </div>

        {/* Vertical Journey Timeline with Continuous Scroll Node */}
        <div className="relative pl-6 md:pl-10 border-l-2 border-black/15 space-y-12 sm:space-y-16">
          {journeyTimeline.map((item, idx) => (
            <motion.div
              key={item.id || `${item.year}-${item.title}-${idx}`}
              initial={{ opacity: 0, x: -16 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 0.45, delay: idx * 0.08 }}
              className="relative group"
            >
              {/* Timeline Node Ring */}
              <div className="absolute -left-[31px] md:-left-[47px] top-1.5 w-5 h-5 rounded-full border-2 border-black bg-white group-hover:bg-black transition-colors flex items-center justify-center">
                <div className="w-1.5 h-1.5 rounded-full bg-black group-hover:bg-white" />
              </div>

              {/* Content Header */}
              <div className="mb-4">
                <div className="flex flex-wrap items-center gap-3 mb-1">
                  <span className="text-xs font-mono font-bold text-neutral-900 px-3 py-1 bg-[#F7F7F5] border border-black/10 rounded">
                    {item.year}
                  </span>
                  <span className="text-xs font-mono uppercase text-neutral-600 font-bold">
                    {item.type}
                  </span>
                </div>

                <h3 className="text-xl sm:text-2xl font-extrabold text-neutral-950">
                  {item.title}
                </h3>
                <p className="text-sm font-semibold text-neutral-600">
                  {item.role} <span className="text-neutral-500">•</span> {item.organization}
                </p>
              </div>

              {/* Story Narrative Triad: WHAT I DID → WHAT I LEARNED → WHAT IT LED TO */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-5 sm:p-6 bg-[#F7F7F5] rounded-xl border border-black/10 text-xs">
                <div>
                  <span className="font-mono font-bold uppercase text-neutral-600 block mb-1">
                    WHAT I DID
                  </span>
                  <p className="text-neutral-800 leading-relaxed">
                    {item.whatIDid}
                  </p>
                </div>

                <div>
                  <span className="font-mono font-bold uppercase text-neutral-600 block mb-1">
                    WHAT I LEARNED
                  </span>
                  <p className="text-neutral-800 leading-relaxed">
                    {item.whatILearned}
                  </p>
                </div>

                <div>
                  <span className="font-mono font-bold uppercase text-black block mb-1">
                    WHAT IT LED TO
                  </span>
                  <p className="text-neutral-950 font-semibold leading-relaxed">
                    {item.whatItLedTo}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
