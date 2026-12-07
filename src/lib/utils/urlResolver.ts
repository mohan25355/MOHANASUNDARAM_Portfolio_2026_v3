/**
 * Centralized Content URL Resolver for Portfolio CMS Entities & Homepage Links
 */

export interface ResolvableContent {
  destinationType?: 'project' | 'certificate' | 'achievement' | 'intellectual-property' | 'external' | 'none' | string;
  destinationSlug?: string;
  externalUrl?: string;
  slug?: string;
  type?: string;
  category?: string;
  eventName?: string;
}

export function resolveContentUrl(item?: ResolvableContent | null): string {
  if (!item) return '#';

  // 1. External URL override (restrict to http/https protocols)
  if (item.destinationType === 'external' && item.externalUrl) {
    try {
      const parsed = new URL(item.externalUrl);
      if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
        return item.externalUrl;
      }
    } catch {
      return '#';
    }
    return '#';
  }

  // 2. Explicit Destination Type resolution
  if (item.destinationType === 'project' && (item.destinationSlug || item.slug)) {
    return `/projects/${item.destinationSlug || item.slug}`;
  }

  if ((item.destinationType === 'achievement' || item.destinationType === 'certificate') && (item.destinationSlug || item.slug)) {
    return `/achievements/${item.destinationSlug || item.slug}`;
  }

  if (item.destinationType === 'intellectual-property' && (item.destinationSlug || item.slug)) {
    return `/intellectual-property/${item.destinationSlug || item.slug}`;
  }

  // 3. Fallback resolution based on entity slug & shape
  if (item.slug) {
    if (item.type === 'Patent Application' || item.type === 'Registered Design') {
      return `/intellectual-property/${item.slug}`;
    }
    const achievementCategories = ['Hackathons', 'Awards', 'Certificates', 'Patents', 'Participation'];
    if (item.eventName || (item.category && achievementCategories.includes(item.category))) {
      return `/achievements/${item.slug}`;
    }
    // Default entity fallback: Projects
    return `/projects/${item.slug}`;
  }

  return '#';
}
