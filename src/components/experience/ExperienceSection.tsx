'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { ExperienceItem } from '@/types';

interface ExperienceSectionProps {
  experience: ExperienceItem[];
}

export const ExperienceSection: React.FC<ExperienceSectionProps> = ({
  experience,
}) => {
  return (
    <section className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12">
        {/* Section Header */}
        <div className="mb-14 pb-6 editorial-border-bottom flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-neutral-600 block mb-2">
              04 / TIMELINE
            </span>
            <h2 className="text-[clamp(1.85rem,4vw,3rem)] font-extrabold tracking-tight text-neutral-950">
              Experience &amp; Journey
            </h2>
          </div>
          <p className="text-sm font-mono text-neutral-600 max-w-xs">
            Practical development roles, academic progress, &amp; hackathon milestones
          </p>
        </div>

        {/* Editorial Timeline (No rounded cards, clean horizontal grid) */}
        <div className="divide-y divide-black/10 border-b border-black/10">
          {experience.map((item, idx) => (
            <motion.div
              key={item.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 0.4, delay: idx * 0.06 }}
              className="py-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-start"
            >
              {/* Year Column */}
              <div className="md:col-span-3">
                <span className="inline-block text-sm font-mono font-bold text-neutral-900 px-3 py-1 bg-[#F7F7F5] border border-black/10 rounded-md">
                  {item.year}
                </span>
                {item.location && (
                  <span className="block text-xs font-mono text-neutral-600 mt-2">
                    {item.location}
                  </span>
                )}
              </div>

              {/* Role & Organization Column */}
              <div className="md:col-span-4">
                <h3 className="text-lg md:text-xl font-bold text-neutral-950 tracking-tight">
                  {item.role}
                </h3>
                <span className="text-sm font-medium text-neutral-600 block mt-1">
                  {item.organization}
                </span>
              </div>

              {/* Description Column */}
              <div className="md:col-span-5 flex flex-col gap-3">
                <p className="text-sm text-neutral-700 leading-relaxed">
                  {item.description}
                </p>

                {item.technologies && item.technologies.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {item.technologies.map((tech) => (
                      <span
                        key={tech}
                        className="text-[10px] font-mono px-2 py-0.5 bg-neutral-100 text-neutral-600 rounded"
                      >
                        {tech}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
