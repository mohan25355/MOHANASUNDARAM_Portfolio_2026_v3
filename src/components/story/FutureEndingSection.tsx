'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import { ArrowRight, FileText, Linkedin, Sparkles } from 'lucide-react';
import { Profile, SocialLink } from '@/types';
import { dataService } from '@/lib/services/dataService';
import { INITIAL_PROFILE } from '@/lib/data/seedData';

interface FutureEndingSectionProps {
  profile?: Profile;
  socialLinks?: SocialLink[];
  email?: string;
  resumeUrl?: string;
}

export const FutureEndingSection: React.FC<FutureEndingSectionProps> = ({
  profile: initialProfile,
  resumeUrl = '/documents/Mohanasundaram_B_Resume.pdf',
}) => {
  const [profile, setProfile] = useState<Profile | null>(initialProfile || null);

  useEffect(() => {
    async function loadProfile() {
      const p = await dataService.getProfile();
      setProfile(p);
    }
    loadProfile();
  }, []);

  const contact = profile?.contact || INITIAL_PROFILE.contact;

  return (
    <section id="chapter-08" data-nav-theme="dark" className="py-28 md:py-36 bg-[#080808] text-white border-t border-white/10 relative overflow-hidden">
      {/* Background Subtle Radial Grid */}
      <div className="absolute inset-0 opacity-[0.1] bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:32px_32px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-6 md:px-12 relative z-10 text-center flex flex-col items-center">
        <span className="text-xs font-mono uppercase tracking-widest text-neutral-400 mb-4 border border-white/20 px-3 py-1 rounded-full flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" />
          <span>08 / WHAT&apos;S NEXT</span>
        </span>

        <h2 className="text-4xl sm:text-6xl md:text-7xl lg:text-8xl font-extrabold tracking-tight text-white max-w-4xl leading-[0.95] mb-8">
          THE STORY IS STILL <br />
          <span className="text-neutral-400">BEING BUILT.</span>
        </h2>

        <p className="text-base sm:text-lg text-neutral-400 max-w-xl mb-12 leading-relaxed">
          I am actively seeking software engineering roles, technical challenges, and product collaborations that push the boundaries of user experience and intelligent systems.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-4 mb-16">
          <Link
            href="/contact"
            className="inline-flex items-center gap-3 px-8 py-4 bg-white text-black text-sm font-bold tracking-wide uppercase rounded-lg hover:bg-neutral-200 transition-all duration-200 shadow-xl group"
          >
            <span>Build With Me</span>
            <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>

          <a
            href={contact.socials.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Visit Mohanasundaram B on LinkedIn"
            className="inline-flex items-center gap-2 px-6 py-4 border border-white/20 text-white text-xs font-mono font-bold tracking-wide uppercase rounded-lg hover:border-white hover:bg-white/10 transition-all"
          >
            <Linkedin className="w-4 h-4" />
            <span>LinkedIn</span>
          </a>

          <a
            href={resumeUrl}
            download
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 px-6 py-4 border border-white/20 text-white text-xs font-mono font-bold tracking-wide uppercase rounded-lg hover:border-white hover:bg-white/10 transition-all"
          >
            <FileText className="w-4 h-4" />
            <span>Resume ↓</span>
          </a>
        </div>

        {/* CONTINUOUS JOURNEY LINE ENDING NODE */}
        <div className="flex flex-col items-center pt-8 border-t border-white/10 w-full max-w-md">
          <div className="w-3 h-3 rounded-full bg-white animate-ping mb-2" />
          <span className="text-xs font-mono font-bold uppercase tracking-widest text-white">
            NEXT → THE CONTINUOUS JOURNEY
          </span>
        </div>
      </div>
    </section>
  );
};
