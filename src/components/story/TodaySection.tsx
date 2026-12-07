'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { CheckCircle2, Compass, Layers, Sparkles } from 'lucide-react';
import { Profile } from '@/types';

interface TodaySectionProps {
  profile: Profile;
}

export const TodaySection: React.FC<TodaySectionProps> = ({ profile }) => {
  const focusAreas = [
    {
      title: 'Full-Stack Product Engineering',
      desc: 'Architecting scalable Next.js & React web applications with robust database structures and clean UI design system tokens.',
    },
    {
      title: 'Computer Vision & AI Prototypes',
      desc: 'Developing deep learning model inference pipelines for vision diagnostics, plant leaf intelligence, and predictive machine learning models.',
    },
    {
      title: 'IoT & Hardware Telemetry',
      desc: 'Programming ESP32 micro-controllers in C++ to handle sensor arrays, servo motor kinematics, and zero-latency WebSocket streaming.',
    },
  ];

  const availability = [
    'Software Engineering Internships',
    'Freelance Development Projects',
    'AI / ML Research Collaborations',
    'Startup Product Prototyping',
  ];

  return (
    <section id="chapter-07" data-nav-theme="light" className="py-24 md:py-32 bg-white editorial-border-top relative">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12">
        {/* Chapter Header */}
        <div className="max-w-3xl mb-16">
          <span className="text-xs font-mono uppercase tracking-widest text-neutral-600 block mb-3">
            07 / WHO I AM TODAY
          </span>
          <h2 className="text-[clamp(1.85rem,4.5vw,3.75rem)] font-extrabold tracking-tight text-neutral-950 leading-[1.05] mb-6">
            &ldquo;Today, I build differently.&rdquo;
          </h2>
          <p className="text-base sm:text-lg text-neutral-700 leading-relaxed mb-4">
            I am currently pursuing Computer Science Engineering at {profile.college} while shipping client projects, deploying AI models, and refining system design.
          </p>
          <p className="text-sm text-neutral-600 leading-relaxed">
            Every competition deadline, client feedback loop, and patent draft has shifted how I approach software — from simply asking <em>&ldquo;Can I build this?&rdquo;</em> to asking <em>&ldquo;Should this exist, who does it help, and how can it function seamlessly?&rdquo;</em>
          </p>
        </div>

        {/* Current Focus Areas & Availability Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Focus Cards */}
          <div className="lg:col-span-8 space-y-4">
            <span className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-600 block mb-2">
              CURRENT ENGINEERING FOCUS
            </span>

            {focusAreas.map((area, idx) => (
              <motion.div
                key={area.title}
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.15 }}
                transition={{ duration: 0.4, delay: idx * 0.08 }}
                className="p-6 bg-[#F7F7F5] rounded-xl border border-black/10 flex items-start gap-4 hover:border-black transition-colors"
              >
                <div className="w-8 h-8 rounded-full bg-black text-white flex items-center justify-center font-mono font-bold text-xs shrink-0 mt-0.5">
                  0{idx + 1}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-neutral-950 mb-1">
                    {area.title}
                  </h3>
                  <p className="text-xs text-neutral-600 leading-relaxed">
                    {area.desc}
                  </p>
                </div>
              </motion.div>
            ))}
          </div>

          {/* Availability Box */}
          <div className="lg:col-span-4 bg-black text-white p-6 sm:p-8 rounded-2xl shadow-xl flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-2 mb-4">
                <span className="w-2.5 h-2.5 rounded-full bg-emerald-400 animate-pulse motion-reduce:animate-none" />
                <span className="text-xs font-mono font-bold uppercase tracking-wider text-neutral-300">
                  AVAILABLE FOR
                </span>
              </div>

              <h3 className="text-xl font-bold text-white mb-6">
                Open Opportunities &amp; Collaborations
              </h3>

              <ul className="space-y-3 text-xs font-mono text-neutral-200">
                {availability.map((item) => (
                  <li key={item} className="flex items-center gap-2.5 pb-2 border-b border-white/10">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" aria-hidden="true" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="pt-8 border-t border-white/15 text-[11px] font-mono text-neutral-300">
              Based in {profile.location} • Open for Remote Work
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
