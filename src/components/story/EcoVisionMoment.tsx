'use client';

import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { FileCheck, Trophy, ArrowRight, Leaf } from 'lucide-react';
import { Project } from '@/types';
import { ImagePlaceholder } from '@/components/ui/ImagePlaceholder';
import { resolveProjectImage } from '@/lib/utils/mediaResolver';

interface EcoVisionMomentProps {
  project?: Project;
}

export const EcoVisionMoment: React.FC<EcoVisionMomentProps> = ({ project }) => {
  const imageUrl = resolveProjectImage(project) || '/images/projects/ecovision-real.jpg';
  const altText =
    project?.coverImageAlt ||
    'EcoVision leaf-based plant identification and knowledge platform by Mohanasundaram B and team';

  return (
    <section data-nav-theme="light" className="py-24 md:py-32 bg-white editorial-border-top relative overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 md:px-12">
        {/* Section Title */}
        <div className="max-w-3xl mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-black text-white text-xs font-mono font-bold uppercase rounded-full mb-4">
            <Leaf className="w-3.5 h-3.5 text-emerald-400" />
            <span>SPECIAL INNOVATION FEATURE</span>
          </div>

          <h2 className="text-[clamp(1.85rem,4.5vw,3.75rem)] font-extrabold tracking-tight text-neutral-950 leading-[1.05] mb-6">
            &ldquo;Building beyond the screen.&rdquo;
          </h2>

          <p className="text-base sm:text-lg text-neutral-700 leading-relaxed">
            EcoVision AI represents the intersection of computer vision algorithms, real-time foliage inference, and formal intellectual property publication.
          </p>
        </div>

        {/* Feature Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center bg-[#F7F7F5] p-6 sm:p-8 md:p-12 rounded-2xl border border-black/10 shadow-md">
          {/* Left Visual Area */}
          <div className="lg:col-span-6">
            <div className="relative w-full aspect-[4/3] rounded-xl overflow-hidden shadow-sm border border-black/15 group bg-neutral-900">
              {imageUrl ? (
                <>
                  <Image
                    src={imageUrl}
                    alt={altText}
                    fill
                    loading="lazy"
                    unoptimized={Boolean(imageUrl.startsWith('/api/'))}
                    sizes="(max-width: 1024px) 100vw, 50vw"
                    className="object-cover object-center transition-transform duration-700 group-hover:scale-[1.025]"
                  />
                  {/* Subtle Gradient Overlay for Badge Readability */}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent pointer-events-none" />
                </>
              ) : (
                <ImagePlaceholder
                  title="EcoVision AI Platform"
                  category="AI / PLANT VISION"
                  aspectRatio="aspect-[4/3]"
                />
              )}

              {/* Badges Over the Image Overlay */}
              <div className="absolute bottom-4 left-4 right-4 z-10 flex flex-wrap gap-2">
                <span className="px-3 py-1 bg-black/90 text-white text-[10px] font-mono font-bold uppercase rounded-full border border-white/20 backdrop-blur-md flex items-center gap-1.5 shadow-sm">
                  <FileCheck className="w-3 h-3 text-emerald-400" />
                  <span>Patent Pub 202541061145 A</span>
                </span>
                <span className="px-3 py-1 bg-amber-400 text-black text-[10px] font-mono font-bold uppercase rounded-full flex items-center gap-1.5 shadow-sm">
                  <Trophy className="w-3 h-3 text-black" />
                  <span>2nd Prize Velaan AI</span>
                </span>
              </div>
            </div>
          </div>

          {/* Right Feature Details */}
          <div className="lg:col-span-6 flex flex-col justify-between space-y-6">
            <div>
              <span className="text-xs font-mono font-bold text-neutral-600 uppercase tracking-wider block mb-2">
                INDIAN PATENT APPLICATION PUBLICATION
              </span>

              <h3 className="text-2xl sm:text-3xl font-extrabold text-neutral-950 mb-4">
                EcoVision: Leaf-Based Plant Identification &amp; Knowledge Platform
              </h3>

              <p className="text-sm text-neutral-700 leading-relaxed mb-6">
                Engineered a computer vision leaf feature extraction pipeline that performs instant species taxonomy match and plant disease diagnostic reporting from smartphone leaf photographs.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 py-4 border-t border-b border-black/10 text-xs font-mono mb-6">
                <div>
                  <span className="text-neutral-600 block uppercase text-[10px]">Publication Date</span>
                  <span className="font-bold text-neutral-900">11 July 2025</span>
                </div>
                <div>
                  <span className="text-neutral-600 block uppercase text-[10px]">Authority</span>
                  <span className="font-bold text-neutral-900">Indian Patent Office</span>
                </div>
                <div>
                  <span className="text-neutral-600 block uppercase text-[10px]">Status</span>
                  <span className="font-bold text-neutral-900">Published Patent App</span>
                </div>
                <div>
                  <span className="text-neutral-600 block uppercase text-[10px]">Role</span>
                  <span className="font-bold text-neutral-900">First Inventor</span>
                </div>
              </div>
            </div>

            <Link
              href="/projects/ecovision-ai"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 bg-black text-white text-xs font-mono font-bold uppercase rounded-lg hover:bg-neutral-800 transition-colors shadow-sm"
            >
              <span>Explore EcoVision Case Study</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
};
