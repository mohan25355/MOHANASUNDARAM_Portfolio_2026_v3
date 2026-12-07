'use client';

import React from 'react';
import Link from 'next/link';
import { FileCheck, ArrowRight, ShieldCheck } from 'lucide-react';

export const PatentMoment: React.FC = () => {
  return (
    <section data-nav-theme="dark" className="py-24 bg-[#080808] text-white border-t border-white/10 relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-6 md:px-12 relative z-10 text-center flex flex-col items-center">
        <span className="text-xs font-mono uppercase tracking-widest text-neutral-400 mb-4 border border-white/20 px-3 py-1 rounded-full flex items-center gap-1.5">
          <ShieldCheck className="w-3.5 h-3.5 text-white" />
          <span>INTELLECTUAL PROPERTY MILESTONE</span>
        </span>

        <h2 className="text-4xl sm:text-6xl md:text-7xl font-extrabold tracking-tight text-white max-w-4xl leading-[0.95] mb-6">
          AN IDEA BECAME <br />
          <span className="text-neutral-400">INTELLECTUAL PROPERTY.</span>
        </h2>

        <div className="max-w-2xl bg-[#141414] border border-white/15 p-8 rounded-2xl text-left my-6 shadow-2xl">
          <div className="flex items-center justify-between text-xs font-mono text-neutral-400 mb-3 border-b border-white/10 pb-3">
            <span>INDIAN PATENT OFFICE</span>
            <span>PUBLISHED 11 JULY 2025</span>
          </div>

          <h3 className="text-xl sm:text-2xl font-extrabold text-white mb-2">
            Ecovision: Leaf-Based Plant Identification and Knowledge Platform
          </h3>

          <p className="text-xs text-neutral-400 leading-relaxed mb-4">
            Official Indian Patent Application Publication No. <span className="text-white font-mono font-bold">202541061145 A</span>. Algorithmic plant species identification, computer vision leaf feature extraction, and automated plant disease diagnostic knowledge system.
          </p>

          <Link
            href="/achievements/ecovision-patent-publication"
            className="inline-flex items-center gap-2 text-xs font-mono font-bold text-white uppercase hover:underline"
          >
            <span>Read Full Patent Publication Story</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>
    </section>
  );
};
