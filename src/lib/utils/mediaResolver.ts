import { Project, Achievement } from '@/types';

/**
 * Priority image resolution for Projects:
 * 1. homepageImageUrl / homepageImage
 * 2. coverImageUrl / coverImage
 * 3. /api/media/{coverImageFileId}
 * 4. /api/media/{homepageImageFileId}
 */
export function resolveProjectImage(project?: Partial<Project> | null): string | null {
  if (!project) return null;
  const p = project as any;

  const candidates = [
    p.homepageImageUrl,
    p.homepageImage,
    p.coverImageUrl,
    p.coverImage,
    p.coverImageFileId ? `/api/media/${p.coverImageFileId}` : null,
    p.homepageImageFileId ? `/api/media/${p.homepageImageFileId}` : null,
  ];

  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim().length > 0) {
      return candidate.trim();
    }
  }

  return null;
}

/**
 * Priority image resolution for Achievements:
 * 1. coverImageUrl / coverImage / homepageImage
 * 2. /api/media/{coverImageFileId}
 */
export function resolveAchievementImage(achievement?: Partial<Achievement> | null): string | null {
  if (!achievement) return null;
  const a = achievement as any;

  const candidates = [
    a.homepageImage,
    a.coverImageUrl,
    a.coverImage,
    a.coverImageFileId ? `/api/media/${a.coverImageFileId}` : null,
  ];

  for (const candidate of candidates) {
    if (typeof candidate === 'string' && candidate.trim().length > 0) {
      return candidate.trim();
    }
  }

  return null;
}
