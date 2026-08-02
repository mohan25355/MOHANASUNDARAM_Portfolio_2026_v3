'use client';

import React from 'react';

interface ImagePlaceholderProps {
  title: string;
  category?: string;
  aspectRatio?: 'aspect-video' | 'aspect-square' | 'aspect-[4/3]' | 'aspect-[3/4]' | 'aspect-[16/9]' | 'aspect-[16/10]';
  className?: string;
}

export const ImagePlaceholder: React.FC<ImagePlaceholderProps> = ({
  title,
  category,
  aspectRatio = 'aspect-video',
  className = '',
}) => {
  return (
    <div
      className={`relative w-full ${aspectRatio} bg-gradient-to-br from-neutral-100 to-neutral-200 editorial-border rounded-lg overflow-hidden flex flex-col items-center justify-center p-6 text-center select-none group ${className}`}
    >
      {/* Subtle background grid pattern */}
      <div className="absolute inset-0 opacity-[0.4] editorial-grid pointer-events-none" />

      {/* Decorative center monogram badge */}
      <div className="relative z-10 w-12 h-12 rounded-full border border-neutral-300 bg-white/80 backdrop-blur-sm flex items-center justify-center mb-3 shadow-xs transition-transform duration-300 group-hover:scale-105">
        <span className="text-xs font-mono font-bold tracking-widest text-neutral-800">MB</span>
      </div>

      <p className="relative z-10 text-xs font-mono font-medium tracking-wider uppercase text-neutral-500 mb-1">
        {category || 'PROJECT PREVIEW'}
      </p>
      <h4 className="relative z-10 text-sm font-semibold text-neutral-800 max-w-[85%] truncate">
        {title}
      </h4>

      <span className="relative z-10 mt-3 text-[10px] font-mono text-neutral-400 border border-neutral-300 px-2 py-0.5 rounded">
        IMAGE PLACEHOLDER
      </span>
    </div>
  );
};
