'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { GraduationCap, Building2, HelpCircle } from 'lucide-react';
import { Profile } from '@/types';
import type { AboutFaqItem } from '@/lib/seo/aboutFaq';

interface AboutSectionProps {
  profile: Profile;
  faqItems?: AboutFaqItem[];
}

export const AboutSection: React.FC<AboutSectionProps> = ({ profile, faqItems = [] }) => {
  const [imgError, setImgError] = useState(false);

  return (
    <section className="py-12 sm:py-20 bg-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-start">
          {/* LEFT COLUMN: Portrait & Credentials */}
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.55 }}
            className="lg:col-span-5 flex flex-col gap-6"
          >
            <div className="relative w-full max-w-md mx-auto lg:max-w-none aspect-[4/5] rounded-xl overflow-hidden bg-neutral-100 editorial-border shadow-sm group">
              {profile.lifestyleImageUrl && !imgError ? (
                <Image
                  src={profile.lifestyleImageUrl}
                  alt={`${profile.name} — Software Engineer & AI Developer`}
                  fill
                  priority
                  unoptimized={Boolean(profile.lifestyleImageUrl.startsWith('/api/'))}
                  sizes="(max-width: 1024px) 100vw, 42vw"
                  onError={() => setImgError(true)}
                  className="object-cover object-top transition-transform duration-500 group-hover:scale-105"
                />
              ) : (
                <div className="w-full h-full bg-gradient-to-br from-neutral-50 via-neutral-100 to-neutral-200 p-8 flex flex-col justify-between relative">
                  <div className="relative z-10 my-auto py-8">
                    <span className="text-5xl font-mono font-extrabold text-neutral-900 block mb-2">
                      {profile.cgpa}
                    </span>
                    <p className="text-xs font-mono uppercase tracking-wider text-neutral-600 font-semibold">
                      Academic CGPA
                    </p>
                  </div>
                </div>
              )}
            </div>

            {/* Quick Fact Pill Tags */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="p-4 bg-[#F7F7F5] rounded-lg border border-black/5 flex items-center gap-3">
                <GraduationCap className="w-5 h-5 text-neutral-800 shrink-0" aria-hidden="true" />
                <div>
                  <span className="text-[10px] font-mono text-neutral-600 uppercase tracking-wider block">
                    Degree
                  </span>
                  <span className="text-xs font-bold text-neutral-900">B.E. CSE ({profile.graduationYear})</span>
                </div>
              </div>

              <div className="p-4 bg-[#F7F7F5] rounded-lg border border-black/5 flex items-center gap-3">
                <Building2 className="w-5 h-5 text-neutral-800 shrink-0" aria-hidden="true" />
                <div>
                  <span className="text-[10px] font-mono text-neutral-600 uppercase tracking-wider block">
                    Internship
                  </span>
                  <span className="text-xs font-bold text-neutral-900">{profile.internship}</span>
                </div>
              </div>
            </div>
          </motion.div>

          {/* RIGHT COLUMN: Factual Biography & Credentials Matrix */}
          <motion.div
            initial={{ opacity: 0, x: 20 }}
            whileInView={{ opacity: 1, x: 0 }}
            viewport={{ once: true, amount: 0.1 }}
            transition={{ duration: 0.55, delay: 0.1 }}
            className="lg:col-span-7 flex flex-col"
          >
            <span className="text-xs font-mono uppercase tracking-widest text-neutral-600 mb-2">
              BIOGRAPHY &amp; PROFILE SUMMARY
            </span>

            <h1 className="text-[clamp(1.85rem,4vw,3rem)] font-extrabold tracking-tight text-neutral-950 mb-4">
              {profile.name}
            </h1>

            <p className="text-sm font-mono font-semibold text-neutral-600 mb-6">
              {profile.tagline}
            </p>

            {/* Narrative Paragraphs */}
            <div className="space-y-4 text-base md:text-lg text-neutral-700 leading-relaxed mb-10">
              {profile.biography.map((para, i) => (
                <p key={i}>{para}</p>
              ))}
            </div>

            {/* Key Credentials Matrix */}
            <div className="pt-8 border-t border-black/10">
              <h2 className="text-xs font-mono font-bold uppercase tracking-widest text-neutral-500 mb-6">
                Factual Credentials &amp; Links
              </h2>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-y-6 gap-x-8">
                <div className="pb-4 border-b border-black/5">
                  <span className="text-xs font-mono text-neutral-500 uppercase tracking-wider block mb-1">
                    Degree &amp; Major
                  </span>
                  <span className="text-base font-semibold text-neutral-950">{profile.degree}</span>
                </div>

                <div className="pb-4 border-b border-black/5">
                  <span className="text-xs font-mono text-neutral-500 uppercase tracking-wider block mb-1">
                    Institution
                  </span>
                  <span className="text-base font-semibold text-neutral-950">{profile.college}</span>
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
                  <span className="text-base font-semibold text-neutral-950">{profile.location}</span>
                </div>
              </div>
            </div>

            {/* Internal Links & Social Connect */}
            <div className="mt-8 pt-6 border-t border-black/10 flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap gap-2">
                <Link
                  href="/projects"
                  className="px-3.5 py-1.5 bg-black text-white rounded text-xs font-mono font-semibold hover:bg-neutral-800 transition-colors"
                >
                  Explore Projects →
                </Link>
                <Link
                  href="/achievements"
                  className="px-3.5 py-1.5 bg-[#F7F7F5] border border-black/15 rounded text-xs font-mono font-semibold text-neutral-900 hover:border-black transition-colors"
                >
                  Awards &amp; IP →
                </Link>
                <Link
                  href="/contact"
                  className="px-3.5 py-1.5 bg-[#F7F7F5] border border-black/15 rounded text-xs font-mono font-semibold text-neutral-900 hover:border-black transition-colors"
                >
                  Contact →
                </Link>
              </div>

              <div className="flex items-center gap-2">
                <a
                  href={profile.contact.socials.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 bg-[#F7F7F5] border border-black/10 rounded text-xs font-mono font-semibold text-neutral-900 hover:border-black transition-colors"
                >
                  LinkedIn ↗
                </a>
                <a
                  href={profile.contact.socials.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="px-3 py-1.5 bg-[#F7F7F5] border border-black/10 rounded text-xs font-mono font-semibold text-neutral-900 hover:border-black transition-colors"
                >
                  GitHub ↗
                </a>
              </div>
            </div>
          </motion.div>
        </div>

        {/* AEO DEDICATED FACTUAL Q&A SECTION */}
        {faqItems.length > 0 && (
          <div className="mt-20 pt-14 border-t border-black/10">
            <div className="max-w-3xl mb-10">
              <span className="inline-flex items-center gap-1.5 text-xs font-mono uppercase tracking-widest text-neutral-500 mb-2">
                <HelpCircle className="w-4 h-4 text-black" />
                <span>QUICK REFERENCE Q&amp;A</span>
              </span>
              <h2 className="text-2xl sm:text-4xl font-extrabold tracking-tight text-neutral-950">
                Frequently Asked Questions
              </h2>
            </div>

            <dl className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {faqItems.map((item) => (
                <div key={item.question} className="p-6 bg-[#F7F7F5] rounded-xl border border-black/10">
                  <dt className="text-base font-bold text-neutral-950 mb-2">{item.question}</dt>
                  <dd className="text-sm text-neutral-700 leading-relaxed">{item.answer}</dd>
                </div>
              ))}
            </dl>
          </div>
        )}
      </div>
    </section>
  );
};
