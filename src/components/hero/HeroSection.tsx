'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { ArrowRight, FileText, Linkedin, Github, Mail } from 'lucide-react';
import { Profile, SocialLink } from '@/types';
import { HeroPortraitVisual } from './HeroPortraitVisual';

interface HeroSectionProps {
  profile: Profile;
  socialLinks: SocialLink[];
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  profile,
  socialLinks,
}) => {
  const contact = profile.contact;

  return (
    <section className="relative min-h-[85vh] lg:min-h-[92vh] pt-28 pb-16 md:pt-36 md:pb-24 flex items-center bg-white overflow-hidden">
      {/* Background Subtle Editorial Grid Overlay */}
      <div className="absolute inset-0 opacity-[0.35] editorial-grid pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6 md:px-12 w-full relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-8 items-center">
          {/* LEFT COLUMN: Editorial Typography & CTAs */}
          <motion.div
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 flex flex-col items-start"
          >
            {/* Small Outlined Pill Badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full border border-black/15 bg-neutral-50 mb-6 shadow-2xs">
              <span className="w-1.5 h-1.5 rounded-full bg-black" />
              <span className="text-xs font-mono font-semibold tracking-wider text-neutral-800 uppercase">
                Hello, I&apos;m
              </span>
            </div>

            {/* Main Name Heading */}
            <h1 className="text-4xl sm:text-6xl md:text-7xl lg:text-[5rem] font-extrabold tracking-tight text-neutral-950 leading-[0.95] mb-4">
              Mohanasundaram B
            </h1>

            {/* Positioning Subtitle */}
            <p className="text-lg md:text-xl font-mono font-medium text-neutral-700 mb-6 tracking-tight">
              Full-Stack Developer <span className="text-neutral-400">/</span> AI &amp; IoT Explorer
            </p>

            {/* Supporting Copy */}
            <p className="text-base md:text-lg text-neutral-600 max-w-xl leading-relaxed mb-8">
              I build thoughtful, scalable and user-focused digital products by combining robust software engineering, intelligent vision algorithms, and clean design architecture.
            </p>

            {/* CTA Action Buttons */}
            <div className="flex flex-wrap items-center gap-4 mb-10 w-full sm:w-auto">
              <a
                href="#featured-work"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-3 px-7 py-3.5 bg-black text-white text-sm font-semibold tracking-wide rounded-lg hover:bg-neutral-800 transition-all duration-200 shadow-md group"
              >
                <span>Explore My Work</span>
                <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
              </a>

              <a
                href={profile.resumeUrl}
                download
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-6 py-3.5 border border-black/20 text-neutral-900 text-sm font-mono font-medium tracking-wide rounded-lg hover:border-black hover:bg-neutral-50 transition-all duration-200 shadow-2xs group"
              >
                <FileText className="w-4 h-4 text-neutral-600 group-hover:text-black" />
                <span>Download Resume</span>
                <span className="transition-transform duration-200 group-hover:translate-y-0.5">↓</span>
              </a>
            </div>

            {/* Social Links Bar */}
            <div className="flex items-center gap-6 pt-4 border-t border-black/10 w-full max-w-md">
              <span className="text-xs font-mono uppercase tracking-widest text-neutral-400">
                Connect
              </span>
              <div className="flex items-center gap-4">
                <a
                  href={contact.socials.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-full border border-black/10 flex items-center justify-center text-neutral-700 hover:text-black hover:border-black hover:bg-neutral-100 transition-all duration-200"
                  aria-label="Visit Mohanasundaram B on LinkedIn"
                >
                  <Linkedin className="w-4 h-4" />
                </a>
                <a
                  href={contact.socials.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="w-9 h-9 rounded-full border border-black/10 flex items-center justify-center text-neutral-700 hover:text-black hover:border-black hover:bg-neutral-100 transition-all duration-200"
                  aria-label="Visit Mohanasundaram B on GitHub"
                >
                  <Github className="w-4 h-4" />
                </a>
                <a
                  href={`mailto:${contact.email}`}
                  className="w-9 h-9 rounded-full border border-black/10 flex items-center justify-center text-neutral-700 hover:text-black hover:border-black hover:bg-neutral-100 transition-all duration-200"
                  aria-label="Email Mohanasundaram B"
                >
                  <Mail className="w-4 h-4" />
                </a>
              </div>
            </div>
          </motion.div>

          {/* RIGHT COLUMN: Hero Portrait Frame */}
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 flex items-center justify-center"
          >
            <HeroPortraitVisual
              portraitUrl={profile.portraitUrl !== '/images/portrait.webp' ? profile.portraitUrl : undefined}
              name={profile.name}
            />
          </motion.div>
        </div>
      </div>
    </section>
  );
};
