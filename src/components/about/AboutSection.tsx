'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Award, BookOpen, MapPin, GraduationCap, Building2 } from 'lucide-react';
import { Profile } from '@/types';

interface AboutSectionProps {
  profile: Profile;
}

export const AboutSection: React.FC<AboutSectionProps> = ({ profile }) => {
  return (
    <section className="py-24 bg-white">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* LEFT COLUMN: Lifestyle / Technical Media Frame */}
          <motion.div
            initial={{ opacity: 0, x: -24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6 }}
            className="lg:col-span-5 flex flex-col gap-6"
          >
            <div className="relative w-full aspect-[4/5] rounded-xl overflow-hidden bg-neutral-100 editorial-border shadow-xs group">
              {profile.lifestyleImageUrl ? (
                <img
                  src={profile.lifestyleImageUrl}
                  alt={profile.name}
                  className="w-full h-full object-cover object-top transition-transform duration-500 group-hover:scale-105"
                />
              ) : (
                /* High-End Editorial Graphic Placeholder */
                <div className="w-full h-full bg-gradient-to-br from-neutral-50 via-neutral-100 to-neutral-200 p-8 flex flex-col justify-between relative">
                  <div className="absolute inset-0 opacity-40 editorial-grid pointer-events-none" />

                  <div className="relative z-10 flex items-center justify-between">
                    <span className="text-xs font-mono font-bold tracking-widest text-neutral-400 uppercase">
                      PERSPECTIVE
                    </span>
                    <span className="w-2 h-2 rounded-full bg-black" />
                  </div>

                  <div className="relative z-10 my-auto py-8">
                    <span className="text-5xl font-mono font-extrabold text-neutral-900 block mb-2">
                      {profile.cgpa}
                    </span>
                    <p className="text-xs font-mono uppercase tracking-wider text-neutral-600 font-semibold">
                      Academic CGPA
                    </p>
                    <p className="text-xs text-neutral-500 mt-1">
                      {profile.degree}
                    </p>
                  </div>

                  <div className="relative z-10 pt-6 border-t border-black/10 flex items-center justify-between text-xs font-mono text-neutral-600">
                    <span>{profile.college}</span>
                    <span>Class of {profile.graduationYear}</span>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Fact Pill Tags */}
            <div className="grid grid-cols-2 gap-3">
              <div className="p-4 bg-[#F7F7F5] rounded-lg border border-black/5 flex items-center gap-3">
                <GraduationCap className="w-5 h-5 text-neutral-800 shrink-0" />
                <div>
                  <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider block">
                    Degree
                  </span>
                  <span className="text-xs font-bold text-neutral-900">B.E. CSE</span>
                </div>
              </div>

              <div className="p-4 bg-[#F7F7F5] rounded-lg border border-black/5 flex items-center gap-3">
                <Building2 className="w-5 h-5 text-neutral-800 shrink-0" />
                <div>
                  <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider block">
                    Founder
                  </span>
                  <span className="text-xs font-bold text-neutral-900">Eagles Eye</span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* RIGHT COLUMN: Editorial Narrative & Detail Blocks */}
          <motion.div
            initial={{ opacity: 0, x: 24 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.6, delay: 0.1 }}
            className="lg:col-span-7 flex flex-col"
          >
            <span className="text-xs font-mono uppercase tracking-widest text-neutral-500 mb-2">
              02 / BACKGROUND
            </span>

            <h2 className="text-3xl md:text-5xl font-extrabold tracking-tight text-neutral-950 mb-8">
              About Me
            </h2>

            {/* Narrative Paragraphs */}
            <div className="space-y-4 text-base md:text-lg text-neutral-700 leading-relaxed mb-10">
              {profile.biography.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>

            {/* Information Matrix Dividers (No cards, pure typography & line grid) */}
            <div className="pt-8 border-t border-black/10">
              <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-neutral-400 mb-6">
                Key Credentials &amp; Info
              </h3>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-6 gap-x-8">
                <div className="pb-4 border-b border-black/5">
                  <span className="text-xs font-mono text-neutral-500 uppercase tracking-wider block mb-1">
                    Degree &amp; Major
                  </span>
                  <span className="text-base font-semibold text-neutral-950">
                    {profile.degree}
                  </span>
                </div>

                <div className="pb-4 border-b border-black/5">
                  <span className="text-xs font-mono text-neutral-500 uppercase tracking-wider block mb-1">
                    Institution
                  </span>
                  <span className="text-base font-semibold text-neutral-950">
                    {profile.college}
                  </span>
                </div>

                <div className="pb-4 border-b border-black/5">
                  <span className="text-xs font-mono text-neutral-500 uppercase tracking-wider block mb-1">
                    Academic Standing
                  </span>
                  <span className="text-base font-semibold text-neutral-950">
                    CGPA {profile.cgpa} (Class of {profile.graduationYear})
                  </span>
                </div>

                <div className="pb-4 border-b border-black/5">
                  <span className="text-xs font-mono text-neutral-500 uppercase tracking-wider block mb-1">
                    Primary Location
                  </span>
                  <span className="text-base font-semibold text-neutral-950">
                    {profile.location}
                  </span>
                </div>
              </div>
            </div>

            {/* LET'S CONNECT CALLOUT */}
            <div className="mt-8 pt-6 border-t border-black/10 flex flex-wrap items-center justify-between gap-4">
              <div>
                <span className="text-[10px] font-mono text-neutral-400 uppercase tracking-widest block">
                  NETWORK &amp; COLLABORATION
                </span>
                <span className="text-sm font-bold text-neutral-950">
                  Interested in building together?
                </span>
              </div>

              <div className="flex items-center gap-3">
                <a
                  href={profile.contact.socials.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Visit Mohanasundaram B on LinkedIn"
                  className="px-3.5 py-1.5 bg-[#F7F7F5] border border-black/10 rounded text-xs font-mono font-semibold text-neutral-900 hover:border-black transition-colors"
                >
                  LinkedIn ↗
                </a>
                <a
                  href={profile.contact.socials.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Visit Mohanasundaram B on GitHub"
                  className="px-3.5 py-1.5 bg-[#F7F7F5] border border-black/10 rounded text-xs font-mono font-semibold text-neutral-900 hover:border-black transition-colors"
                >
                  GitHub ↗
                </a>
                <a
                  href={profile.contact.socials.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Visit Mohanasundaram B on Instagram"
                  className="px-3.5 py-1.5 bg-[#F7F7F5] border border-black/10 rounded text-xs font-mono font-semibold text-neutral-900 hover:border-black transition-colors"
                >
                  Instagram ↗
                </a>
              </div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
