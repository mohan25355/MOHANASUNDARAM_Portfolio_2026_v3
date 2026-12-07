'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { GraduationCap } from 'lucide-react';
import { Profile } from '@/types';

interface OriginSectionProps {
  profile: Profile;
}

export const OriginSection: React.FC<OriginSectionProps> = ({ profile }) => {
  const steps = [
    { number: '01', title: 'CURIOUS', desc: 'Dissecting web interfaces & system mechanics' },
    { number: '02', title: 'LEARN', desc: 'Mastering algorithms, data structures & modern stacks' },
    { number: '03', title: 'BUILD', desc: 'Creating prototypes, vision models & IoT circuits' },
    { number: '04', title: 'SHIP', desc: 'Deploying client tools & publishing patents' },
  ];

  return (
    <section id="chapter-02" data-nav-theme="light" className="py-24 md:py-32 bg-[#F7F7F5] editorial-border-top relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12">
        {/* Chapter Header */}
        <div className="max-w-3xl mb-16">
          <span className="text-xs font-mono uppercase tracking-widest text-neutral-600 block mb-3">
            02 / WHERE IT STARTED
          </span>
          <h2 className="text-[clamp(1.85rem,4.5vw,3.75rem)] font-extrabold tracking-tight text-neutral-950 leading-[1.05] mb-6">
            &ldquo;Before the projects, <br className="hidden sm:inline" />
            there was curiosity.&rdquo;
          </h2>
          <p className="text-base sm:text-lg text-neutral-700 leading-relaxed">
            I started by exploring how web platforms were architected, how user interfaces were crafted, and how software could transform an abstract idea into an application people actually use.
          </p>
        </div>

        {/* Visual Progression: CURIOUS → LEARN → BUILD → SHIP */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-20">
          {steps.map((step, idx) => (
            <motion.div
              key={step.title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.45, delay: idx * 0.08 }}
              className="bg-white p-6 rounded-xl border border-black/10 flex flex-col justify-between shadow-sm relative group hover:border-black transition-colors"
            >
              <div>
                <div className="flex items-center justify-between text-xs font-mono font-bold text-neutral-600 mb-4">
                  <span>{step.number}</span>
                  {idx < 3 && <span aria-hidden="true" className="text-neutral-400 hidden lg:inline">→</span>}
                </div>
                <h3 className="text-xl font-bold text-neutral-950 group-hover:text-black mb-2 tracking-tight">
                  {step.title}
                </h3>
                <p className="text-xs text-neutral-600 leading-relaxed">
                  {step.desc}
                </p>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Integrated Education Foundation (Editorial Line Layout) */}
        <div className="pt-12 border-t border-black/10">
          <div className="flex items-center gap-3 mb-8">
            <GraduationCap className="w-5 h-5 text-black" aria-hidden="true" />
            <span className="text-xs font-mono uppercase font-bold tracking-widest text-neutral-600">
              ACADEMIC FOUNDATION
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center bg-white p-6 sm:p-8 md:p-12 rounded-xl border border-black/10 shadow-sm">
            <div className="md:col-span-7">
              <span className="text-xs font-mono font-semibold text-neutral-600 uppercase tracking-wider block mb-1">
                Undergraduate Degree
              </span>
              <h3 className="text-2xl sm:text-3xl font-extrabold text-neutral-950 mb-2">
                {profile.degree}
              </h3>
              <p className="text-sm font-semibold text-neutral-700 mb-4">
                {profile.college} <span className="text-neutral-500">•</span> {profile.location}
              </p>
              <p className="text-xs text-neutral-600 leading-relaxed max-w-lg">
                Building a deep foundation in core computer science, software engineering design patterns, database architecture, and machine learning models.
              </p>
            </div>

            <div className="md:col-span-5 flex flex-col sm:flex-row md:flex-col justify-center gap-6 md:border-l md:border-black/10 md:pl-8">
              <div className="pb-4 border-b border-black/5 sm:border-b-0 md:border-b">
                <span className="text-3xl font-extrabold font-mono text-neutral-950 block">
                  {profile.cgpa} / 10
                </span>
                <span className="text-xs font-mono uppercase text-neutral-600">
                  Current Cumulative CGPA
                </span>
              </div>

              <div>
                <span className="text-3xl font-extrabold font-mono text-neutral-950 block">
                  {profile.graduationYear - 4} — {profile.graduationYear}
                </span>
                <span className="text-xs font-mono uppercase text-neutral-600">
                  Expected Graduation Year
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
