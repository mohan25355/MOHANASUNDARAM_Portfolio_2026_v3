'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { Lock, ArrowUpRight } from 'lucide-react';
import { Profile, SocialLink } from '@/types';
import { dataService } from '@/lib/services/dataService';
import { INITIAL_PROFILE } from '@/lib/data/seedData';

interface FooterProps {
  profile?: Profile;
  socialLinks?: SocialLink[];
  resumeUrl?: string;
}

export const Footer: React.FC<FooterProps> = ({
  profile: initialProfile,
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

  return (
    <footer data-nav-theme="light" className="bg-white text-neutral-900 editorial-border-top py-16">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 pb-12 border-b border-black/10">
          {/* Brand Info */}
          <div className="md:col-span-5 flex flex-col items-start">
            <Link href="/" className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-full border border-black/15 bg-black text-white flex items-center justify-center font-mono font-bold text-sm">
                MB
              </div>
              <span className="text-base font-extrabold tracking-tight text-neutral-950">
                MOHANASUNDARAM B
              </span>
            </Link>

            <p className="text-xs font-mono text-neutral-600 uppercase tracking-wider mb-4">
              Software Engineer • AI &amp; Full-Stack Developer
            </p>

            <p className="text-sm text-neutral-600 max-w-sm leading-relaxed">
              Mailam Engineering College (B.E. CSE). Building intelligent software systems, full-stack applications, and real-world digital products.
            </p>
          </div>

          {/* Quick Sitemap Links */}
          <div className="md:col-span-4 grid grid-cols-2 gap-8">
            <div>
              <h2 className="text-xs font-mono font-bold uppercase tracking-widest text-neutral-600 mb-4">
                Sitemap
              </h2>
              <ul className="space-y-2.5 text-sm font-medium text-neutral-700">
                <li>
                  <Link href="/" className="hover:text-black transition-colors py-0.5 inline-block">
                    Home
                  </Link>
                </li>
                <li>
                  <Link href="/projects" className="hover:text-black transition-colors py-0.5 inline-block">
                    Projects
                  </Link>
                </li>
                <li>
                  <Link href="/achievements" className="hover:text-black transition-colors py-0.5 inline-block">
                    Certificates &amp; Awards
                  </Link>
                </li>
                <li>
                  <Link href="/about" className="hover:text-black transition-colors py-0.5 inline-block">
                    About Me
                  </Link>
                </li>
                <li>
                  <Link href="/contact" className="hover:text-black transition-colors py-0.5 inline-block">
                    Contact
                  </Link>
                </li>
              </ul>
            </div>

            <div>
              <h2 className="text-xs font-mono font-bold uppercase tracking-widest text-neutral-600 mb-4">
                Resources
              </h2>
              <ul className="space-y-2.5 text-sm font-medium text-neutral-700">
                <li>
                  <a href={resumeUrl} download target="_blank" rel="noopener noreferrer" className="hover:text-black transition-colors py-0.5 inline-block">
                    Resume ↓
                  </a>
                </li>
              </ul>
            </div>
          </div>

          {/* Subtle Social Navigation */}
          <div className="md:col-span-3 flex flex-col items-start md:items-end">
            <h2 className="text-xs font-mono font-bold uppercase tracking-widest text-neutral-600 mb-4">
              Social Connect
            </h2>
            <div className="flex flex-col items-start md:items-end space-y-2.5 text-sm font-mono font-medium">
              <a
                href={contact.socials.linkedin}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Visit Mohanasundaram B on LinkedIn"
                className="hover:text-black text-neutral-700 transition-colors inline-flex items-center gap-1 group"
              >
                <span>LinkedIn</span>
                <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </a>

              <a
                href={contact.socials.github}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Visit Mohanasundaram B on GitHub"
                className="hover:text-black text-neutral-700 transition-colors inline-flex items-center gap-1 group"
              >
                <span>GitHub</span>
                <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </a>

              <a
                href={contact.socials.instagram}
                target="_blank"
                rel="noopener noreferrer"
                aria-label="Visit Mohanasundaram B on Instagram"
                className="hover:text-black text-neutral-700 transition-colors inline-flex items-center gap-1 group"
              >
                <span>Instagram</span>
                <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </a>

              <a
                href={`mailto:${contact.email}`}
                aria-label="Email Mohanasundaram B"
                className="hover:text-black text-neutral-700 transition-colors inline-flex items-center gap-1 group pt-1 border-t border-black/5"
              >
                <span>Email</span>
                <ArrowUpRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
              </a>
            </div>
          </div>
        </div>

        {/* Bottom Sub-footer */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-neutral-600 font-mono">
          <p>© {new Date().getFullYear()} Mohanasundaram B. Built with curiosity, engineering and continuous learning.</p>

          <Link
            href="/admin/login"
            className="inline-flex items-center gap-1.5 text-neutral-600 hover:text-neutral-950 transition-colors py-1.5 px-2.5 rounded border border-transparent hover:border-black/15"
          >
            <Lock className="w-3 h-3" />
            <span>Admin Login</span>
          </Link>
        </div>
      </div>
    </footer>
  );
};
