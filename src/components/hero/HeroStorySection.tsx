'use client';

import React, { useState, useEffect } from 'react';
import Image from 'next/image';
import { motion, useMotionValue, useSpring, useTransform, useReducedMotion } from 'framer-motion';
import { ArrowDown, FileText } from 'lucide-react';
import { Profile, SocialLink } from '@/types';

interface HeroStorySectionProps {
  profile: Profile;
  socialLinks: SocialLink[];
}

export const HeroStorySection: React.FC<HeroStorySectionProps> = ({
  profile,
}) => {
  const prefersReducedMotion = useReducedMotion();
  const [imgError, setImgError] = useState(false);

  const mouseX = useMotionValue(0);
  const mouseY = useMotionValue(0);
  const smoothX = useSpring(mouseX, { stiffness: 75, damping: 24 });
  const smoothY = useSpring(mouseY, { stiffness: 75, damping: 24 });

  const bgX = useTransform(smoothX, (v) => (prefersReducedMotion ? 0 : v * -18));
  const bgY = useTransform(smoothY, (v) => (prefersReducedMotion ? 0 : v * -10));
  const portraitX = useTransform(smoothX, (v) => (prefersReducedMotion ? 0 : v * 12));
  const portraitY = useTransform(smoothY, (v) => (prefersReducedMotion ? 0 : v * 12));
  const badgeX = useTransform(smoothX, (v) => (prefersReducedMotion ? 0 : v * 16));
  const badgeY = useTransform(smoothY, (v) => (prefersReducedMotion ? 0 : v * 16));

  useEffect(() => {
    if (prefersReducedMotion) return;
    if (typeof window === 'undefined') return;
    if (!window.matchMedia('(pointer: fine)').matches) return;

    const handleMouseMove = (e: MouseEvent) => {
      const { innerWidth, innerHeight } = window;
      if (!innerWidth || !innerHeight) return;
      mouseX.set((e.clientX - innerWidth / 2) / (innerWidth / 2));
      mouseY.set((e.clientY - innerHeight / 2) / (innerHeight / 2));
    };
    window.addEventListener('mousemove', handleMouseMove, { passive: true });
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, [prefersReducedMotion, mouseX, mouseY]);

  return (
    <section
      id="chapter-01"
      data-nav-theme="light"
      className="relative min-h-[88vh] pt-24 pb-16 sm:pt-28 sm:pb-20 md:pt-36 md:pb-28 flex flex-col justify-between bg-white overflow-hidden"
    >
      {/* Background Grid Pattern */}
      <div className="absolute inset-0 opacity-[0.35] editorial-grid pointer-events-none" />

      {/* GIANT BACKGROUND TYPOGRAPHY OVERLAP */}
      <motion.div
        aria-hidden="true"
        style={{ x: bgX, y: bgY }}
        className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full text-center pointer-events-none opacity-[0.06] select-none z-0"
      >
        <span className="text-[12vw] font-extrabold tracking-tighter text-black uppercase leading-none block">
          MOHANASUNDARAM
        </span>
      </motion.div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12 w-full relative z-10 my-auto">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
          {/* LEFT: Typography Narrative */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-7 xl:col-span-8 flex flex-col items-start min-w-0"
          >
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full border border-black/15 bg-neutral-50 mb-6 shadow-sm">
              <span className="w-1.5 h-1.5 rounded-full bg-black animate-ping motion-reduce:animate-none" />
              <span className="text-xs font-mono font-semibold tracking-wider text-neutral-800 uppercase">
                01 / THE JOURNEY OF A BUILDER
              </span>
            </div>

            <h1 className="font-extrabold tracking-[-0.045em] leading-[0.95] text-[clamp(1.75rem,4.6vw,4.75rem)] xl:whitespace-nowrap text-neutral-950 mb-4 max-w-full break-words">
              Mohanasundaram B.
            </h1>

            <p className="text-sm sm:text-lg md:text-xl font-mono font-semibold text-neutral-800 mb-6 tracking-tight">
              Software Engineer <span className="text-neutral-500">•</span> AI Developer <span className="text-neutral-500">•</span> Full-Stack Builder
            </p>

            {/* Core Statement Quote */}
            <div className="pl-4 border-l-2 border-black mb-6">
              <p className="text-base sm:text-lg font-serif italic text-neutral-900 font-medium">
                &ldquo;Learning through building. Growing through challenges.&rdquo;
              </p>
            </div>

            <p className="text-sm sm:text-base text-neutral-700 max-w-xl leading-relaxed mb-8">
              I engineer full-stack web platforms, computer vision systems, and practical AI applications—turning ideas into working products tested in national hackathons and formal intellectual property filings.
            </p>

            {/* Action Buttons */}
            <div className="flex flex-wrap items-center gap-3 sm:gap-4 mb-10 w-full sm:w-auto">
              <a
                href="#chapter-02"
                className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-3 px-6 sm:px-7 py-3.5 bg-black text-white text-sm font-semibold tracking-wide rounded-lg hover:bg-neutral-800 transition-colors duration-200 shadow-md group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2"
              >
                <span>Explore My Journey</span>
                <ArrowDown className="w-4 h-4 transition-transform duration-200 group-hover:translate-y-1" />
              </a>

              <a
                href={profile.resumeUrl}
                download
                target="_blank"
                rel="noopener noreferrer"
                className="w-full sm:w-auto min-h-[44px] inline-flex items-center justify-center gap-2 px-6 py-3.5 border border-black/20 text-neutral-900 text-sm font-mono font-medium tracking-wide rounded-lg hover:border-black hover:bg-neutral-50 transition-colors duration-200 shadow-sm group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2"
              >
                <FileText className="w-4 h-4 text-neutral-700 group-hover:text-black" />
                <span>Download Resume</span>
                <span aria-hidden="true">↓</span>
              </a>
            </div>

            {/* Micro Annotation Labels */}
            <div className="flex flex-wrap items-center gap-2.5 sm:gap-4 text-[11px] font-mono text-neutral-700 uppercase tracking-widest pt-4 border-t border-black/10 w-full max-w-lg">
              <span className="px-2 py-0.5 bg-neutral-100 border border-black/10 rounded">CSE &apos;28</span>
              <span className="px-2 py-0.5 bg-neutral-100 border border-black/10 rounded">TAMIL NADU, INDIA</span>
              <span className="px-2 py-0.5 bg-neutral-100 border border-black/10 rounded">AI / WEB / IOT</span>
            </div>
          </motion.div>

          {/* RIGHT: Signature Technical Portrait */}
          <motion.div
            initial={prefersReducedMotion ? false : { opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.7, delay: 0.15, ease: [0.16, 1, 0.3, 1] }}
            className="lg:col-span-5 xl:col-span-4 flex justify-center relative"
          >
            <div className="relative w-full max-w-[320px] sm:max-w-[380px] lg:max-w-[420px] aspect-square flex items-center justify-center">
              {/* Outer Thin Technical Orbit */}
              <motion.div
                aria-hidden="true"
                animate={prefersReducedMotion ? undefined : { rotate: 360 }}
                transition={prefersReducedMotion ? undefined : { duration: 30, ease: 'linear', repeat: Infinity }}
                className="absolute inset-0 rounded-full border border-dashed border-black/15 pointer-events-none"
              />

              {/* Engineering Coordinate Annotations */}
              <div className="absolute top-2 left-2 sm:left-4 text-[10px] font-mono text-neutral-600">
                POS: 11.94°N, 79.49°E
              </div>
              <div className="absolute bottom-2 right-2 sm:right-4 text-[10px] font-mono text-neutral-600">
                MAILAM ENGG COLLEGE
              </div>

              {/* Main Portrait Frame */}
              <motion.div
                style={{ x: portraitX, y: portraitY }}
                className="relative w-[78%] h-[78%] rounded-full overflow-hidden border-2 border-black bg-neutral-100 shadow-2xl flex items-center justify-center group"
              >
                {profile.portraitUrl && !imgError ? (
                  <Image
                    src={profile.portraitUrl}
                    alt={`${profile.name} — Software Engineer and AI Developer`}
                    fill
                    priority
                    unoptimized={Boolean(profile.portraitUrl.startsWith('/api/'))}
                    sizes="(max-width: 640px) 260px, (max-width: 1024px) 320px, 340px"
                    onError={() => setImgError(true)}
                    className="object-cover object-top transition-transform duration-700 group-hover:scale-105"
                  />
                ) : (
                  <div className="w-full h-full bg-gradient-to-b from-neutral-100 to-neutral-200 flex flex-col items-center justify-center p-6 text-center">
                    <div className="w-16 h-16 rounded-full border border-black/20 bg-white flex items-center justify-center mb-2 shadow-sm">
                      <span className="font-mono font-extrabold text-xl text-neutral-900">MB</span>
                    </div>
                    <span className="text-xs font-mono font-bold uppercase tracking-widest text-neutral-900">
                      MOHANASUNDARAM B
                    </span>
                    <span className="text-[10px] font-mono text-neutral-600 mt-1 uppercase">
                      BUILDER &amp; DEVELOPER
                    </span>
                  </div>
                )}
              </motion.div>

              {/* Floating Data Badge */}
              <motion.div
                style={{ x: badgeX, y: badgeY }}
                className="absolute bottom-6 left-2 sm:left-4 max-w-[calc(100%-1rem)] z-20 bg-white/95 backdrop-blur-md border border-black px-3 sm:px-3.5 py-1.5 rounded-full shadow-md flex items-center gap-2"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-600 animate-pulse motion-reduce:animate-none shrink-0" />
                <span className="text-[10px] font-mono font-bold tracking-wider text-neutral-900 uppercase truncate">
                  BUILDING REAL PRODUCTS
                </span>
              </motion.div>
            </div>
          </motion.div>
        </div>
      </div>
    </section>
  );
};
