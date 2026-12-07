'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { SkillCategory } from '@/types';
import { Cpu, Code2, Database, Eye, Wrench, Palette, Layers } from 'lucide-react';

interface KnowledgeConstellationProps {
  categories: SkillCategory[];
}

export const KnowledgeConstellation: React.FC<KnowledgeConstellationProps> = ({
  categories,
}) => {
  const [activeCategory, setActiveCategory] = useState<string>(categories[0]?.id || 'sk-1');

  const selectedCat = categories.find((c) => c.id === activeCategory) || categories[0];

  const categoryIcons: Record<string, any> = {
    FRONTEND: Code2,
    BACKEND: Database,
    'BACKEND / DATABASE': Database,
    PROGRAMMING: Cpu,
    'AI / MACHINE LEARNING': Eye,
    'AI / ML & VISION': Eye,
    TOOLS: Wrench,
    'TOOLS & HARDWARE': Wrench,
    'DESIGN & MEDIA': Palette,
  };

  if (!selectedCat) return null;

  const workingList = selectedCat.workingSkills || selectedCat.skills || [];
  const learningList = selectedCat.learningSkills || [];

  return (
    <section id="chapter-03" data-nav-theme="light" className="py-24 md:py-32 bg-white editorial-border-top">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12">
        {/* Chapter Header */}
        <div className="max-w-3xl mb-16">
          <span className="text-xs font-mono uppercase tracking-widest text-neutral-600 block mb-3">
            03 / LEARNING TO BUILD
          </span>
          <h2 className="text-[clamp(1.85rem,4.5vw,3.75rem)] font-extrabold tracking-tight text-neutral-950 leading-[1.05] mb-6">
            &ldquo;Learning changed when <br className="hidden sm:inline" />
            I started building.&rdquo;
          </h2>
          <p className="text-base sm:text-lg text-neutral-700 leading-relaxed">
            Instead of memorizing syntax, I acquired tools dynamically based on project challenges — from reactive web interfaces to vision inference pipelines and micro-controller C++ firmware.
          </p>
        </div>

        {/* Desktop Interactive Spatial Knowledge Map */}
        <div className="hidden lg:grid grid-cols-12 gap-8 items-center bg-[#F7F7F5] p-10 rounded-2xl border border-black/10 shadow-sm relative overflow-hidden">
          {/* Spatial Left Category Nodes */}
          <div role="tablist" aria-label="Skill categories" className="col-span-5 flex flex-col gap-3 relative z-10">
            <span className="text-[10px] font-mono uppercase font-bold text-neutral-600 mb-2">
              SELECT KNOWLEDGE DOMAIN
            </span>

            {categories.map((cat) => {
              const Icon = categoryIcons[cat.categoryName] || Layers;
              const isActive = activeCategory === cat.id;

              return (
                <button
                  key={cat.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  onClick={() => setActiveCategory(cat.id)}
                  onMouseEnter={() => setActiveCategory(cat.id)}
                  className={`w-full flex items-center justify-between p-4 rounded-xl text-left border transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black ${
                    isActive
                      ? 'bg-black text-white border-black shadow-md'
                      : 'bg-white text-neutral-900 border-black/10 hover:border-black/30'
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`text-xs font-mono font-bold ${isActive ? 'text-neutral-300' : 'text-neutral-500'}`}>
                      {cat.number}
                    </span>
                    <Icon className={`w-4 h-4 ${isActive ? 'text-white' : 'text-neutral-700'}`} aria-hidden="true" />
                    <span className="text-sm font-bold tracking-tight">
                      {cat.categoryName}
                    </span>
                  </div>

                  <span aria-hidden="true" className={`text-xs font-mono ${isActive ? 'text-white' : 'text-neutral-500'}`}>
                    →
                  </span>
                </button>
              );
            })}
          </div>

          {/* Center Graphic & Right Skills Display */}
          <div role="tabpanel" className="col-span-7 bg-white p-8 md:p-10 rounded-xl border border-black/10 shadow-sm flex flex-col justify-between min-h-[360px]">
            <div>
              <div className="flex items-center justify-between border-b border-black/10 pb-4 mb-6">
                <span className="text-xs font-mono font-bold text-neutral-600">
                  {selectedCat.number} / DOMAIN INDEX
                </span>
                <span className="text-xs font-mono font-bold text-black uppercase">
                  {selectedCat.categoryName}
                </span>
              </div>

              <h3 className="text-xl font-bold text-neutral-950 mb-5">
                Applied Technologies &amp; Tooling
              </h3>

              {/* Working Proficiency */}
              <div className="space-y-2.5 mb-5">
                <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-neutral-600 block">
                  Working Proficiency
                </span>
                <div className="flex flex-wrap gap-2.5">
                  {workingList.map((skill) => (
                    <motion.span
                      key={skill}
                      initial={{ scale: 0.96, opacity: 0 }}
                      animate={{ scale: 1, opacity: 1 }}
                      transition={{ duration: 0.2 }}
                      className="px-3.5 py-2 bg-[#F7F7F5] border border-black/15 rounded-lg text-xs sm:text-sm font-mono font-medium text-neutral-900 shadow-sm hover:border-black hover:bg-black hover:text-white transition-colors cursor-default"
                    >
                      {skill}
                    </motion.span>
                  ))}
                </div>
              </div>

              {/* Currently Learning */}
              {learningList.length > 0 && (
                <div className="space-y-2.5 pt-4 border-t border-black/10">
                  <span className="text-[10px] font-mono font-bold uppercase tracking-wider text-neutral-600 block">
                    Currently Learning &amp; Exploring
                  </span>
                  <div className="flex flex-wrap gap-2.5">
                    {learningList.map((skill) => (
                      <motion.span
                        key={skill}
                        initial={{ scale: 0.96, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        transition={{ duration: 0.2 }}
                        className="px-3.5 py-2 bg-white border border-dashed border-black/30 rounded-lg text-xs sm:text-sm font-mono font-medium text-neutral-700 cursor-default"
                      >
                        {skill}
                      </motion.span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            <div className="pt-6 border-t border-black/5 flex items-center justify-between text-xs font-mono text-neutral-600">
              <span>Engineered for performance &amp; usability</span>
              <span>Mohanasundaram B</span>
            </div>
          </div>
        </div>

        {/* Mobile Technical Index Accordion List */}
        <div className="block lg:hidden divide-y divide-black/10 border-b border-black/10">
          {categories.map((cat) => {
            const working = cat.workingSkills || cat.skills || [];
            const learning = cat.learningSkills || [];
            return (
              <div key={cat.id} className="py-6 space-y-3">
                <div className="flex items-center gap-3">
                  <span className="text-xs font-mono font-bold text-neutral-600">{cat.number}</span>
                  <h3 className="text-lg font-bold text-neutral-950">{cat.categoryName}</h3>
                </div>
                <div className="flex flex-wrap gap-2">
                  {working.map((s) => (
                    <span key={s} className="px-3 py-1 bg-[#F7F7F5] border border-black/10 rounded text-xs font-mono text-neutral-800">
                      {s}
                    </span>
                  ))}
                  {learning.map((s) => (
                    <span key={s} className="px-3 py-1 bg-white border border-dashed border-black/30 rounded text-xs font-mono text-neutral-700">
                      {s} (Learning)
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
