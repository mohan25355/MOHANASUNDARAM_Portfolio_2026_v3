'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { SkillCategory } from '@/types';

interface SkillsSectionProps {
  categories: SkillCategory[];
}

export const SkillsSection: React.FC<SkillsSectionProps> = ({ categories }) => {
  return (
    <section className="py-24 bg-[#F7F7F5] editorial-border-top">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12">
        {/* Section Header */}
        <div className="mb-14 pb-6 editorial-border-bottom flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-neutral-600 block mb-2">
              03 / KNOWLEDGE INDEX
            </span>
            <h2 className="text-[clamp(1.85rem,4vw,3rem)] font-extrabold tracking-tight text-neutral-950">
              Technical Matrix
            </h2>
          </div>
          <p className="text-sm font-mono text-neutral-600 max-w-xs">
            Categorized technical capabilities &amp; engineering tooling
          </p>
        </div>

        {/* Technical Index Matrix (Editorial horizontal separators) */}
        <div className="divide-y divide-black/10 border-b border-black/10">
          {categories.map((cat, idx) => (
            <motion.div
              key={cat.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 0.4, delay: idx * 0.06 }}
              className="py-8 grid grid-cols-1 md:grid-cols-12 gap-6 items-start group hover:bg-white/60 transition-colors duration-200 px-3 sm:px-4 -mx-3 sm:-mx-4 rounded-lg"
            >
              {/* Category Number & Name */}
              <div className="md:col-span-4 flex items-baseline gap-4">
                <span className="text-sm font-mono font-bold text-neutral-500 group-hover:text-black transition-colors">
                  {cat.number}
                </span>
                <h3 className="text-lg md:text-xl font-bold text-neutral-950 tracking-tight">
                  {cat.categoryName}
                </h3>
              </div>

              {/* Skills Tags List */}
              <div className="md:col-span-8 space-y-3">
                <div className="flex flex-wrap gap-2.5">
                  {(cat.workingSkills || cat.skills || []).map((skill) => (
                    <span
                      key={skill}
                      className="px-3.5 py-1.5 bg-white border border-black/15 rounded-md text-xs font-mono font-medium text-neutral-800 shadow-sm hover:border-black hover:text-black transition-all duration-150"
                    >
                      {skill}
                    </span>
                  ))}
                </div>
                {cat.learningSkills && cat.learningSkills.length > 0 && (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[10px] font-mono uppercase tracking-wider text-neutral-500 mr-1">
                      Currently Learning:
                    </span>
                    {cat.learningSkills.map((skill) => (
                      <span
                        key={skill}
                        className="px-3 py-1 bg-transparent border border-dashed border-black/30 rounded-md text-xs font-mono text-neutral-700"
                      >
                        {skill}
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
