'use client';

import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';

interface HeroPortraitVisualProps {
  portraitUrl?: string;
  name: string;
}

export const HeroPortraitVisual: React.FC<HeroPortraitVisualProps> = ({
  portraitUrl,
  name,
}) => {
  const [mousePos, setMousePos] = useState({ x: 0, y: 0 });

  useEffect(() => {
    const handleMouseMove = (e: MouseEvent) => {
      // Calculate normalized mouse positions (-1 to 1) from window center
      const { innerWidth, innerHeight } = window;
      const x = (e.clientX - innerWidth / 2) / (innerWidth / 2);
      const y = (e.clientY - innerHeight / 2) / (innerHeight / 2);
      setMousePos({ x, y });
    };

    window.addEventListener('mousemove', handleMouseMove);
    return () => window.removeEventListener('mousemove', handleMouseMove);
  }, []);

  return (
    <div className="relative w-full max-w-[460px] lg:max-w-[500px] aspect-square mx-auto flex items-center justify-center select-none py-4">
      {/* Outer Continuous Rotating Orbital Ring */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 35, ease: 'linear', repeat: Infinity }}
        className="absolute inset-0 rounded-full border border-dashed border-black/15 pointer-events-none"
      />

      {/* Secondary Counter-rotating Orbital Ring */}
      <motion.div
        animate={{ rotate: -360 }}
        transition={{ duration: 45, ease: 'linear', repeat: Infinity }}
        className="absolute inset-[6%] rounded-full border border-black/10 pointer-events-none"
      />

      {/* Floating Orbital Nodes (Parallax reactive) */}
      <motion.div
        style={{
          x: mousePos.x * 15,
          y: mousePos.y * 15,
        }}
        transition={{ type: 'spring', stiffness: 70, damping: 20 }}
        className="absolute top-[8%] left-[12%] w-3 h-3 rounded-full bg-black shadow-xs z-20"
      />
      <motion.div
        style={{
          x: mousePos.x * -12,
          y: mousePos.y * -12,
        }}
        transition={{ type: 'spring', stiffness: 70, damping: 20 }}
        className="absolute bottom-[14%] right-[10%] w-2.5 h-2.5 rounded-full border border-black bg-white z-20"
      />
      <motion.div
        style={{
          x: mousePos.x * 8,
          y: mousePos.y * 8,
        }}
        transition={{ type: 'spring', stiffness: 80, damping: 25 }}
        className="absolute top-[20%] right-[14%] w-2 h-2 rounded-full bg-black/40 z-20"
      />

      {/* Organic Curved Geometry Arc */}
      <svg
        className="absolute inset-0 w-full h-full pointer-events-none"
        viewBox="0 0 100 100"
      >
        <circle
          cx="50"
          cy="50"
          r="48"
          fill="none"
          stroke="rgba(0, 0, 0, 0.08)"
          strokeWidth="0.5"
          strokeDasharray="2 3"
        />
        <path
          d="M 10 50 A 40 40 0 0 1 90 50"
          fill="none"
          stroke="rgba(0, 0, 0, 0.15)"
          strokeWidth="0.75"
        />
      </svg>

      {/* Central Masked Portrait Frame */}
      <motion.div
        style={{
          x: mousePos.x * 6,
          y: mousePos.y * 6,
        }}
        transition={{ type: 'spring', stiffness: 100, damping: 30 }}
        className="relative w-[76%] h-[76%] rounded-full overflow-hidden border-2 border-black/20 bg-neutral-100 shadow-xl flex items-center justify-center group"
      >
        {portraitUrl ? (
          <img
            src={portraitUrl}
            alt={name}
            className="w-full h-full object-cover object-top transition-transform duration-700 group-hover:scale-105"
          />
        ) : (
          /* High-end Minimal Monochrome Graphic Placeholder */
          <div className="w-full h-full bg-gradient-to-b from-neutral-50 via-neutral-100 to-neutral-200 flex flex-col items-center justify-center p-6 text-center relative">
            <div className="w-20 h-20 rounded-full border border-black/15 bg-white flex items-center justify-center shadow-xs mb-3">
              <span className="font-mono font-extrabold text-2xl text-neutral-900 tracking-wider">
                MB
              </span>
            </div>
            <span className="text-xs font-mono font-bold uppercase tracking-widest text-neutral-800">
              MOHANASUNDARAM B
            </span>
            <span className="text-[10px] font-mono text-neutral-500 mt-1 uppercase tracking-wider">
              COMPUTER SCIENCE ENGINEER
            </span>
            <div className="mt-3 px-3 py-1 bg-white border border-black/10 rounded-full text-[9px] font-mono text-neutral-600">
              Tamil Nadu, India
            </div>
          </div>
        )}
      </motion.div>

      {/* Floating Status Tag Badge */}
      <motion.div
        style={{
          x: mousePos.x * 10,
          y: mousePos.y * 10,
        }}
        transition={{ type: 'spring', stiffness: 90, damping: 25 }}
        className="absolute bottom-4 left-6 z-30 bg-white/95 backdrop-blur-md border border-black/15 px-3.5 py-1.5 rounded-full shadow-md flex items-center gap-2"
      >
        <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
        <span className="text-[11px] font-mono font-semibold tracking-wide text-neutral-900 uppercase">
          Open for Opportunities
        </span>
      </motion.div>
    </div>
  );
};
