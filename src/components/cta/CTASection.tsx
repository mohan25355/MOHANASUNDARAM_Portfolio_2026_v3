'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { ArrowRight, Linkedin, Github, Instagram } from 'lucide-react';
import { Profile, SocialLink } from '@/types';
import { dataService } from '@/lib/services/dataService';
import { INITIAL_PROFILE } from '@/lib/data/seedData';

interface CTASectionProps {
  profile?: Profile;
  socialLinks?: SocialLink[];
  email?: string;
}

export const CTASection: React.FC<CTASectionProps> = ({ profile: initialProfile }) => {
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
    <section className="py-24 bg-[#080808] text-white border-t border-white/10 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 md:px-12 relative z-10 text-center flex flex-col items-center">
        <span className="text-xs font-mono uppercase tracking-widest text-neutral-400 mb-4 border border-white/20 px-3 py-1 rounded-full">
          COLLABORATION
        </span>

        <h2 className="text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-white max-w-3xl leading-[1.05] mb-6 uppercase">
          LET&apos;S BUILD SOMETHING MEANINGFUL.
        </h2>

        <p className="text-sm md:text-base text-neutral-400 max-w-lg mb-10">
          Open for software engineering internships, freelance development projects, research collaborations, and startup discussions.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-4 mb-8">
          <Link
            href="/contact"
            className="inline-flex items-center gap-3 px-8 py-4 bg-white text-black text-sm font-bold font-mono tracking-wide uppercase rounded-lg hover:bg-neutral-200 transition-all duration-200 shadow-lg group"
          >
            <span>CONTACT ME</span>
            <ArrowRight className="w-4 h-4 transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
        </div>

        {/* Secondary Social Links */}
        <div className="flex items-center gap-4 pt-6 border-t border-white/10 text-xs font-mono">
          <span className="text-neutral-500 uppercase">Connect:</span>
          <a
            href={contact.socials.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Visit Mohanasundaram B on LinkedIn"
            className="text-neutral-300 hover:text-white transition-colors flex items-center gap-1"
          >
            <Linkedin className="w-3.5 h-3.5" />
            <span>LinkedIn ↗</span>
          </a>
          <a
            href={contact.socials.github}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Visit Mohanasundaram B on GitHub"
            className="text-neutral-300 hover:text-white transition-colors flex items-center gap-1"
          >
            <Github className="w-3.5 h-3.5" />
            <span>GitHub ↗</span>
          </a>
          <a
            href={contact.socials.instagram}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Visit Mohanasundaram B on Instagram"
            className="text-neutral-300 hover:text-white transition-colors flex items-center gap-1"
          >
            <Instagram className="w-3.5 h-3.5" />
            <span>Instagram ↗</span>
          </a>
        </div>
      </div>
    </section>
  );
};
