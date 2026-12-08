'use client';

import React, { useState, useEffect, useRef, useCallback } from 'react';

interface ScrollChapterTrackerProps {
  chapters: { id: string; number: string; title: string }[];
}

function parseColorLuminance(color: string): { isOpaque: boolean; isDark: boolean } {
  const match = color.match(/rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*([\d.]+))?\s*\)/i);
  if (!match) {
    return { isOpaque: false, isDark: false };
  }
  const r = Number(match[1]);
  const g = Number(match[2]);
  const b = Number(match[3]);
  const a = match[4] !== undefined ? Number(match[4]) : 1;
  if (a < 0.35) {
    return { isOpaque: false, isDark: false };
  }
  // Relative sRGB luminance heuristic (0 = pure black, 1 = pure white)
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return { isOpaque: true, isDark: luminance < 0.45 };
}

function detectDarkThemeAtPoint(x: number, y: number): boolean {
  if (typeof document === 'undefined' || typeof window === 'undefined') return false;
  if (x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) return false;

  const elements = document.elementsFromPoint(x, y);
  for (const el of elements) {
    if (el.closest('[data-chapter-tracker="true"]') || el.closest('[data-chapter-mobile-progress="true"]')) {
      continue;
    }

    const style = window.getComputedStyle(el);
    if (style.pointerEvents === 'none' && style.backgroundColor === 'rgba(0, 0, 0, 0)') {
      continue;
    }

    const { isOpaque, isDark } = parseColorLuminance(style.backgroundColor);
    if (isOpaque) {
      return isDark;
    }

    const declaredTheme = el.getAttribute('data-nav-theme');
    if (declaredTheme === 'dark') return true;
    if (declaredTheme === 'light') return false;
  }

  return false;
}

export const ScrollChapterTracker: React.FC<ScrollChapterTrackerProps> = ({ chapters }) => {
  const [activeChapter, setActiveChapter] = useState(chapters[0]?.number || '01');
  const [darkByChapter, setDarkByChapter] = useState<Record<string, boolean>>({});
  const [mobileBottomDark, setMobileBottomDark] = useState(false);
  const trackerRef = useRef<HTMLDivElement | null>(null);
  const itemRefs = useRef<Record<string, HTMLAnchorElement | null>>({});
  const rafRef = useRef<number | null>(null);

  const updateTrackerState = useCallback(() => {
    if (typeof window === 'undefined') return;

    // 1. Determine active chapter reliably from viewport coordinates
    const triggerY = window.innerHeight * 0.38;
    let current = chapters[0]?.number || '01';
    for (let i = 0; i < chapters.length; i++) {
      const element = document.getElementById(chapters[i].id);
      if (element && element.getBoundingClientRect().top <= triggerY) {
        current = chapters[i].number;
      }
    }
    setActiveChapter((prev) => (prev === current ? prev : current));

    // 2. Sample background behind each dot row (desktop/tablet) and bottom edge (mobile)
    if (window.innerWidth < 768) {
      const nextMobileDark = detectDarkThemeAtPoint(
        Math.round(window.innerWidth / 2),
        Math.max(8, window.innerHeight - 6)
      );
      setMobileBottomDark((prev) => (prev === nextMobileDark ? prev : nextMobileDark));
      return;
    }

    const nextDarkMap: Record<string, boolean> = {};
    for (const ch of chapters) {
      const itemEl = itemRefs.current[ch.id];
      if (!itemEl) continue;
      const rect = itemEl.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;

      const sampleX = Math.max(8, Math.min(window.innerWidth - 8, rect.left + rect.width / 2));
      const sampleY = Math.max(8, Math.min(window.innerHeight - 8, rect.top + rect.height / 2));
      nextDarkMap[ch.id] = detectDarkThemeAtPoint(sampleX, sampleY);
    }

    setDarkByChapter((prev) => {
      const keys = Object.keys(nextDarkMap);
      if (
        keys.length === Object.keys(prev).length &&
        keys.every((k) => prev[k] === nextDarkMap[k])
      ) {
        return prev;
      }
      return nextDarkMap;
    });
  }, [chapters]);

  useEffect(() => {
    const scheduleUpdate = () => {
      if (rafRef.current !== null) return;
      rafRef.current = window.requestAnimationFrame(() => {
        rafRef.current = null;
        updateTrackerState();
      });
    };

    updateTrackerState();

    window.addEventListener('scroll', scheduleUpdate, { passive: true });
    window.addEventListener('resize', scheduleUpdate, { passive: true });

    let observer: IntersectionObserver | null = null;
    if (typeof IntersectionObserver !== 'undefined') {
      observer = new IntersectionObserver(scheduleUpdate, {
        threshold: [0, 0.25, 0.5, 0.75, 1],
      });
      document
        .querySelectorAll('[data-nav-theme], section[id^="chapter-"]')
        .forEach((section) => observer?.observe(section));
    }

    return () => {
      window.removeEventListener('scroll', scheduleUpdate);
      window.removeEventListener('resize', scheduleUpdate);
      observer?.disconnect();
      if (rafRef.current !== null) {
        window.cancelAnimationFrame(rafRef.current);
        rafRef.current = null;
      }
    };
  }, [updateTrackerState]);

  const activeIndex = Math.max(
    0,
    chapters.findIndex((ch) => ch.number === activeChapter)
  );

  return (
    <>
      {/* Desktop & Tablet Minimal Right-Margin Dot Rail (Reserved Outer Gutter, Non-Overlapping) */}
      <nav
        ref={trackerRef}
        data-chapter-tracker="true"
        aria-label="Story chapters"
        className="fixed right-2 lg:right-3.5 xl:right-4 2xl:right-6 top-1/2 -translate-y-1/2 z-40 hidden md:flex flex-col items-center gap-1 lg:gap-1.5 py-1 select-none"
      >
        <span
          aria-hidden="true"
          className="pointer-events-none absolute top-3 bottom-3 w-px bg-neutral-400/20"
        />

        {chapters.map((ch) => {
          const isActive = activeChapter === ch.number;
          const isDark = Boolean(darkByChapter[ch.id]);

          return (
            <a
              key={ch.id}
              ref={(el) => {
                itemRefs.current[ch.id] = el;
              }}
              href={`#${ch.id}`}
              data-theme={isDark ? 'dark' : 'light'}
              aria-label={`Jump to chapter ${ch.number}: ${ch.title}`}
              aria-current={isActive ? 'location' : undefined}
              className={`group relative flex items-center justify-center w-5 h-5 lg:w-6 lg:h-6 rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-offset-1 ${
                isDark
                  ? 'focus-visible:ring-white/75 focus-visible:ring-offset-neutral-950'
                  : 'focus-visible:ring-neutral-900/70 focus-visible:ring-offset-white'
              }`}
            >
              {/* Subtle tooltip revealed only on pointer hover or keyboard focus */}
              <span
                aria-hidden="true"
                className={`pointer-events-none absolute right-full mr-2 whitespace-nowrap px-2 py-0.5 rounded-md border text-[11px] font-mono tracking-tight shadow-sm opacity-0 translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 group-focus-visible:opacity-100 group-focus-visible:translate-x-0 transition-[opacity,transform] duration-150 ease-out hidden lg:inline-flex items-center gap-1.5 ${
                  isDark
                    ? 'bg-neutral-900/95 text-neutral-100 border-white/15'
                    : 'bg-white/95 text-neutral-900 border-black/10'
                }`}
              >
                <span className={isDark ? 'text-neutral-400' : 'text-neutral-500'}>{ch.number}</span>
                <span>{ch.title}</span>
              </span>

              {/* Circular Progress Dot */}
              <span
                aria-hidden="true"
                className={`rounded-full transition-[width,height,background-color,transform,box-shadow] duration-200 ease-out ${
                  isDark
                    ? isActive
                      ? 'w-2 h-2 lg:w-2.5 lg:h-2.5 bg-white ring-1 ring-white/35 ring-offset-2 ring-offset-transparent'
                      : 'w-1.5 h-1.5 lg:w-[7px] lg:h-[7px] bg-neutral-500 group-hover:bg-neutral-200 group-focus-visible:bg-white'
                    : isActive
                    ? 'w-2 h-2 lg:w-2.5 lg:h-2.5 bg-neutral-950 ring-1 ring-neutral-950/20 ring-offset-2 ring-offset-transparent'
                    : 'w-1.5 h-1.5 lg:w-[7px] lg:h-[7px] bg-neutral-500/80 group-hover:bg-neutral-800 group-focus-visible:bg-neutral-950'
                }`}
              />
            </a>
          );
        })}
      </nav>

      {/* Mobile Compact Horizontal Section Progress Bar (Non-Obstructive Hairline Track) */}
      <div
        data-chapter-mobile-progress="true"
        role="progressbar"
        aria-label="Homepage section reading progress"
        aria-valuemin={1}
        aria-valuemax={chapters.length}
        aria-valuenow={activeIndex + 1}
        aria-valuetext={`Section ${chapters[activeIndex]?.number || '01'}: ${chapters[activeIndex]?.title || ''}`}
        className="fixed bottom-0 inset-x-0 z-40 md:hidden pointer-events-none"
      >
        <div className="flex items-center gap-[2px] w-full h-[2.5px]">
          {chapters.map((ch, idx) => {
            const isCompletedOrCurrent = idx <= activeIndex;
            return (
              <span
                key={ch.id}
                className={`h-full flex-1 transition-colors duration-200 ${
                  mobileBottomDark
                    ? isCompletedOrCurrent
                      ? 'bg-white'
                      : 'bg-white/20'
                    : isCompletedOrCurrent
                    ? 'bg-neutral-950'
                    : 'bg-black/15'
                }`}
              />
            );
          })}
        </div>
      </div>
    </>
  );
};
