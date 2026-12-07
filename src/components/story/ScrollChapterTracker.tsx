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
    if (el.closest('[data-chapter-tracker="true"]')) {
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

    // 2. Sample exact background behind each floating chapter indicator row
    const nextDarkMap: Record<string, boolean> = {};
    for (const ch of chapters) {
      const itemEl = itemRefs.current[ch.id];
      if (!itemEl) continue;
      const rect = itemEl.getBoundingClientRect();
      if (rect.width === 0 && rect.height === 0) continue;

      const sampleX = Math.max(8, Math.min(window.innerWidth - 8, rect.right - 16));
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

  return (
    <nav
      ref={trackerRef}
      data-chapter-tracker="true"
      aria-label="Story chapters"
      className="fixed right-2.5 xl:right-5 top-1/2 -translate-y-1/2 z-40 hidden md:flex flex-col gap-1.5 select-none"
    >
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
            aria-label={`Jump to chapter ${ch.number}: ${ch.title}`}
            aria-current={isActive ? 'location' : undefined}
            className={`group flex items-center gap-2 justify-end text-right px-2.5 py-1 rounded-full transition-[color,background-color,border-color] duration-200 ease-out border focus-visible:outline-none focus-visible:ring-2 ${
              isDark
                ? isActive
                  ? 'bg-neutral-900/90 border-white/25 backdrop-blur-sm shadow-sm focus-visible:ring-white/70'
                  : 'bg-neutral-950/60 border-transparent hover:bg-white/15 hover:border-white/20 focus-visible:ring-white/60'
                : isActive
                ? 'bg-white/95 border-black/15 backdrop-blur-sm shadow-sm focus-visible:ring-black/60'
                : 'bg-white/70 border-transparent hover:bg-black/5 hover:border-black/10 focus-visible:ring-black/50'
            }`}
          >
            <span
              className={`hidden xl:inline text-[10px] font-mono transition-[color,opacity] duration-200 ease-out ${
                isDark
                  ? isActive
                    ? 'text-white font-bold opacity-100'
                    : 'text-neutral-200 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
                  : isActive
                  ? 'text-neutral-950 font-bold opacity-100'
                  : 'text-neutral-700 opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100'
              }`}
            >
              {ch.title}
            </span>

            <div className="flex items-center gap-1.5">
              <span
                className={`text-[10px] font-mono font-bold transition-[color,transform] duration-200 ease-out ${
                  isDark
                    ? isActive
                      ? 'text-white scale-105'
                      : 'text-neutral-300 group-hover:text-white'
                    : isActive
                    ? 'text-neutral-950 scale-105'
                    : 'text-neutral-600 group-hover:text-neutral-950'
                }`}
              >
                {ch.number}
              </span>
              <div
                className={`w-2 h-2 rounded-full transition-[background-color,transform,box-shadow] duration-200 ease-out ${
                  isDark
                    ? isActive
                      ? 'bg-white scale-125 ring-2 ring-white/40 shadow-[0_0_8px_rgba(255,255,255,0.45)]'
                      : 'bg-neutral-400 group-hover:bg-white'
                    : isActive
                    ? 'bg-neutral-950 scale-125 ring-2 ring-black/20'
                    : 'bg-neutral-500 group-hover:bg-neutral-900'
                }`}
              />
            </div>
          </a>
        );
      })}
    </nav>
  );
};
