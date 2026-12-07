import { Profile } from '@/types';
import { INITIAL_PROFILE } from '@/lib/data/seedData';

/**
 * Client-side public read service backed by Next.js API routes (MongoDB Atlas).
 * Never contains write operations or direct database connections.
 */
export const dataService = {
  async getProfile(): Promise<Profile> {
    try {
      const res = await fetch('/api/public/profile', { cache: 'no-store' });
      if (res.ok) {
        const data = await res.json();
        if (data?.profile) {
          return data.profile as Profile;
        }
      }
    } catch {
      // Fall back to static seed profile if offline
    }
    return { ...INITIAL_PROFILE };
  },
};
