'use client';

import React, { useState, useEffect } from 'react';

interface ScrollChapterTrackerProps {
  chapters: { id: string; number: string; title: string }[];
}

export const ScrollChapterTracker: React.FC<ScrollChapterTrackerProps> = ({ chapters }) => {
  const [activeChapter, setActiveChapter] = useState('01');

  useEffect(() => {
    const handleScroll = () => {
      const scrollPos = window.scrollY + window.innerHeight / 3;

      for (let i = chapters.length - 1; i >= 0; i--) {
        const element = document.getElementById(chapters[i].id);
        if (element && element.offsetTop <= scrollPos) {
          setActiveChapter(chapters[i].number);
          break;
        }
      }
    };

    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, [chapters]);

  return (
    <div className="fixed right-6 top-1/2 -translate-y-1/2 z-40 hidden lg:flex flex-col gap-3 select-none">
      {chapters.map((ch) => {
        const isActive = activeChapter === ch.number;
        return (
          <a
            key={ch.id}
            href={`#${ch.id}`}
            className="group flex items-center gap-3 justify-end text-right py-1"
          >
            <span
              className={`text-[10px] font-mono transition-all duration-300 opacity-0 group-hover:opacity-100 ${
                isActive ? 'text-black font-bold opacity-100' : 'text-neutral-400'
              }`}
            >
              {ch.title}
            </span>

            <div className="flex items-center gap-1.5">
              <span
                className={`text-[10px] font-mono font-bold transition-colors ${
                  isActive ? 'text-black scale-110' : 'text-neutral-300'
                }`}
              >
                {ch.number}
              </span>
              <div
                className={`w-1.5 h-1.5 rounded-full transition-all duration-300 ${
                  isActive ? 'bg-black scale-125 ring-2 ring-black/20' : 'bg-neutral-300'
                }`}
              />
            </div>
          </a>
        );
      })}
    </div>
  );
};
