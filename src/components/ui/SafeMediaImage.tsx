'use client';

import React, { useState } from 'react';
import Image from 'next/image';
import { ImagePlaceholder } from '@/components/ui/ImagePlaceholder';

interface SafeMediaImageProps {
  src?: string | null;
  alt: string;
  title: string;
  category?: string;
  aspectRatio?: 'aspect-[16/10]' | 'aspect-[16/9]' | 'aspect-[4/3]' | 'aspect-[3/4]' | 'aspect-video' | 'aspect-square';
  className?: string;
  priority?: boolean;
}

export const SafeMediaImage: React.FC<SafeMediaImageProps> = ({
  src,
  alt,
  title,
  category = 'PROJECT',
  aspectRatio = 'aspect-[16/10]',
  className = 'object-cover',
  priority = false,
}) => {
  const [hasError, setHasError] = useState(false);

  if (!src || hasError) {
    return (
      <ImagePlaceholder
        title={title}
        category={category}
        aspectRatio={aspectRatio}
      />
    );
  }

  return (
    <Image
      src={src}
      alt={alt}
      fill
      priority={priority}
      loading={priority ? undefined : 'lazy'}
      unoptimized={Boolean(src.startsWith('/api/'))}
      sizes="(max-width: 768px) 100vw, (max-width: 1200px) 50vw, 33vw"
      onError={() => setHasError(true)}
      className={className}
    />
  );
};
