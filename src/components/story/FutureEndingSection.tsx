'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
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
  socialLinks,
  resumeUrl = '/documents/Mohanasundaram_B_Resume.pdf',
}) => {
  const [profile, setProfile] = useState<Profile | null>(initialProfile || null);

  useEffect(() => {
    if (initialProfile) return;
    let active = true;
    async function loadProfile() {
      const p = await dataService.getProfile();
      if (active) setProfile(p);
    }
    loadProfile();
    return () => {
      active = false;
    };
  }, [initialProfile]);

  const contact = profile?.contact || INITIAL_PROFILE.contact;
  const linkedinHref =
    socialLinks?.find((s) => s.platform === 'LinkedIn')?.url || contact.socials.linkedin;

  return (
    <section id="chapter-08" data-nav-theme="dark" className="py-24 md:py-36 bg-[#080808] text-white border-t border-white/10 relative overflow-hidden">
      {/* Background Subtle Radial Grid */}
      <div className="absolute inset-0 opacity-[0.1] bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:32px_32px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12 relative z-10 text-center flex flex-col items-center">
        <span className="text-xs font-mono uppercase tracking-widest text-neutral-300 mb-4 border border-white/20 px-3 py-1 rounded-full flex items-center gap-2">
          <Sparkles className="w-3.5 h-3.5 text-amber-400" aria-hidden="true" />
          <span>08 / WHAT&apos;S NEXT</span>
        </span>

        <h2 className="text-[clamp(2.25rem,6vw,5rem)] font-extrabold tracking-tight text-white max-w-4xl leading-[0.95] mb-8">
          THE STORY IS STILL <br />
          <span className="text-neutral-300">BEING BUILT.</span>
        </h2>

        <p className="text-base sm:text-lg text-neutral-300 max-w-xl mb-12 leading-relaxed">
          I am actively seeking software engineering roles, technical challenges, and product collaborations that push the boundaries of user experience and intelligent systems.
        </p>

        {/* Action Buttons */}
        <div className="flex flex-wrap items-center justify-center gap-3 sm:gap-4 mb-16 w-full sm:w-auto">
          <Link
            href="/contact"
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-3 px-8 py-4 bg-white text-black text-sm font-bold tracking-wide uppercase rounded-lg hover:bg-neutral-200 transition-colors duration-200 shadow-xl group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white focus-visible:ring-offset-2 focus-visible:ring-offset-black"
          >
            <span>Build With Me</span>
            <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>

          <a
            href={linkedinHref}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Visit Mohanasundaram B on LinkedIn"
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-4 border border-white/25 text-white text-xs font-mono font-bold tracking-wide uppercase rounded-lg hover:border-white hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <Linkedin className="w-4 h-4" />
            <span>LinkedIn</span>
          </a>

          <a
            href={resumeUrl}
            download
            target="_blank"
            rel="noopener noreferrer"
            className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-4 border border-white/25 text-white text-xs font-mono font-bold tracking-wide uppercase rounded-lg hover:border-white hover:bg-white/10 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
          >
            <FileText className="w-4 h-4" />
            <span>Resume ↓</span>
          </a>
        </div>

        {/* CONTINUOUS JOURNEY LINE ENDING NODE */}
        <div className="flex flex-col items-center pt-8 border-t border-white/15 w-full max-w-md">
          <div className="w-3 h-3 rounded-full bg-white animate-ping motion-reduce:animate-none mb-2" />
          <span className="text-xs font-mono font-bold uppercase tracking-widest text-white">
            NEXT → THE CONTINUOUS JOURNEY
          </span>
        </div>
      </div>
    </section>
  );
};
