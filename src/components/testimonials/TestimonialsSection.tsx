'use client';

import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Quote, ChevronLeft, ChevronRight } from 'lucide-react';
import { Testimonial } from '@/types';

interface TestimonialsSectionProps {
  testimonials: Testimonial[];
}

export const TestimonialsSection: React.FC<TestimonialsSectionProps> = ({
  testimonials,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const verifiedTestimonials = (testimonials || []).filter(
    (t) => t.published !== false && !t.isPlaceholder
  );

  if (verifiedTestimonials.length === 0) {
    return null;
  }

  const handlePrev = () => {
    setCurrentIndex((prev) => (prev === 0 ? verifiedTestimonials.length - 1 : prev - 1));
  };

  const handleNext = () => {
    setCurrentIndex((prev) => (prev === verifiedTestimonials.length - 1 ? 0 : prev + 1));
  };

  return (
    <section data-nav-theme="dark" className="py-24 bg-[#080808] text-white relative overflow-hidden">
      {/* Background Subtle Dark Grid */}
      <div className="absolute inset-0 opacity-[0.1] bg-[radial-gradient(#ffffff_1px,transparent_1px)] [background-size:24px_24px] pointer-events-none" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12 relative z-10">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between mb-16 pb-6 border-b border-white/10 gap-4">
          <div>
            <span className="text-xs font-mono uppercase tracking-widest text-neutral-300 block mb-2">
              06 / FEEDBACK
            </span>
            <h2 className="text-[clamp(1.85rem,4vw,3rem)] font-extrabold tracking-tight text-white">
              What People Say
            </h2>
          </div>

          {/* Slider Controls */}
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={handlePrev}
              className="w-11 h-11 rounded-full border border-white/25 bg-[#151515] flex items-center justify-center text-white hover:bg-white hover:text-black transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              aria-label="Previous testimonial"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={handleNext}
              className="w-11 h-11 rounded-full border border-white/25 bg-[#151515] flex items-center justify-center text-white hover:bg-white hover:text-black transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-white"
              aria-label="Next testimonial"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Desktop 3-Card Grid */}
        <div className="hidden lg:grid grid-cols-3 gap-8">
          {verifiedTestimonials.map((t, idx) => (
            <motion.div
              key={t.id}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.1 }}
              transition={{ duration: 0.45, delay: idx * 0.08 }}
              className="bg-[#151515] border border-[#2A2A2A] rounded-xl p-8 flex flex-col justify-between relative group hover:border-white/30 transition-all duration-300"
            >
              <div>
                <Quote aria-hidden="true" className="w-8 h-8 text-neutral-400 mb-6 group-hover:text-white transition-colors" />
                <p className="text-sm md:text-base text-neutral-200 leading-relaxed italic mb-8">
                  &ldquo;{t.quote}&rdquo;
                </p>
              </div>

              <div className="pt-6 border-t border-white/10 flex items-center gap-4">
                <div className="w-10 h-10 rounded-full border border-white/20 bg-neutral-800 flex items-center justify-center font-mono font-bold text-xs text-white">
                  {t.authorName.charAt(0)}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white leading-tight">
                    {t.authorName}
                  </h3>
                  <p className="text-xs text-neutral-300 mt-0.5">
                    {t.authorRole}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>

        {/* Mobile Single Card Carousel */}
        <div className="block lg:hidden">
          {verifiedTestimonials[currentIndex] && (
            <motion.div
              key={verifiedTestimonials[currentIndex].id}
              initial={{ opacity: 0, x: 20 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -20 }}
              transition={{ duration: 0.3 }}
              className="bg-[#151515] border border-[#2A2A2A] rounded-xl p-6 sm:p-8 flex flex-col justify-between"
            >
              <div>
                <Quote aria-hidden="true" className="w-8 h-8 text-neutral-400 mb-6" />
                <p className="text-base text-neutral-200 leading-relaxed italic mb-8">
                  &ldquo;{verifiedTestimonials[currentIndex].quote}&rdquo;
                </p>
              </div>

              <div className="pt-6 border-t border-white/10 flex items-center gap-4">
                <div className="w-10 h-10 rounded-full border border-white/20 bg-neutral-800 flex items-center justify-center font-mono font-bold text-xs text-white">
                  {verifiedTestimonials[currentIndex].authorName.charAt(0)}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-white leading-tight">
                    {verifiedTestimonials[currentIndex].authorName}
                  </h3>
                  <p className="text-xs text-neutral-300 mt-0.5">
                    {verifiedTestimonials[currentIndex].authorRole}
                  </p>
                </div>
              </div>
            </motion.div>
          )}
        </div>
      </div>
    </section>
  );
};
