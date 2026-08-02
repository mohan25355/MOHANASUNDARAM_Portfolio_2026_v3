import {
  Profile,
  Project,
  Achievement,
  SkillCategory,
  ExperienceItem,
  Testimonial,
  SocialLink,
  SiteSettings,
  IntellectualPropertyRecord,
  HomepageSectionConfig
} from '@/types';
import {
  INITIAL_PROFILE,
  INITIAL_PROJECTS,
  INITIAL_ACHIEVEMENTS,
  INITIAL_SKILLS,
  INITIAL_EXPERIENCE,
  INITIAL_TESTIMONIALS,
  INITIAL_SOCIAL_LINKS,
  INITIAL_SITE_SETTINGS,
  INITIAL_IP_RECORDS,
  INITIAL_HOMEPAGE_SECTIONS
} from '@/lib/data/seedData';
import { rtdb, isFirebaseConfigured } from '../firebase/client';
import {
  ref,
  get,
  set,
  remove,
} from 'firebase/database';

// In-memory fallback dataset for development when Firebase RTDB is offline or empty before seeding
let inMemoryProfile: Profile = { ...INITIAL_PROFILE };
let inMemoryIPRecords: IntellectualPropertyRecord[] = [...INITIAL_IP_RECORDS];
let inMemoryProjects: Project[] = [...INITIAL_PROJECTS];
let inMemoryAchievements: Achievement[] = [...INITIAL_ACHIEVEMENTS];
let inMemorySkills: SkillCategory[] = [...INITIAL_SKILLS];
let inMemoryExperience: ExperienceItem[] = [...INITIAL_EXPERIENCE];
let inMemoryTestimonials: Testimonial[] = [...INITIAL_TESTIMONIALS];
let inMemorySocialLinks: SocialLink[] = [...INITIAL_SOCIAL_LINKS];
let inMemoryHomepageSections: Record<string, HomepageSectionConfig> = { ...INITIAL_HOMEPAGE_SECTIONS };


export function normalizeProfile(raw: any): Profile {
  const base = { ...INITIAL_PROFILE, ...raw };
  const rawContact = raw?.contact || {};
  const rawSocials = rawContact.socials || raw?.socials || {};

  const email = rawContact.email || raw?.email || INITIAL_PROFILE.contact.email;
  const phone = rawContact.phone || raw?.phone || INITIAL_PROFILE.contact.phone;
  const phoneDisplay = rawContact.phoneDisplay || raw?.phoneDisplay || INITIAL_PROFILE.contact.phoneDisplay;
  const whatsapp = rawContact.whatsapp || raw?.whatsapp || INITIAL_PROFILE.contact.whatsapp;

  const socials = {
    linkedin: rawSocials.linkedin || INITIAL_PROFILE.contact.socials.linkedin,
    github: rawSocials.github || INITIAL_PROFILE.contact.socials.github,
    instagram: rawSocials.instagram || INITIAL_PROFILE.contact.socials.instagram,
  };

  base.email = email;
  base.contact = {
    email,
    phone,
    phoneDisplay,
    whatsapp,
    socials,
  };

  return base;
}

export const dataService = {
  // HOMEPAGE SECTIONS CONFIGURATION
  async getHomepageSections(): Promise<Record<string, HomepageSectionConfig>> {
    if (isFirebaseConfigured()) {
      try {
        const snap = await get(ref(rtdb, 'site/homepageSections'));
        if (snap.exists()) {
          return snap.val() as Record<string, HomepageSectionConfig>;
        }
      } catch (err) {
        // Fallback
      }
    }
    return inMemoryHomepageSections;
  },

  async updateHomepageSection(sectionKey: string, updates: Partial<HomepageSectionConfig>): Promise<HomepageSectionConfig> {
    const currentSections = await this.getHomepageSections();
    const current = currentSections[sectionKey] || { id: sectionKey, enabled: true };
    const updated = { ...current, ...updates };

    if (isFirebaseConfigured()) {
      try {
        await set(ref(rtdb, `site/homepageSections/${sectionKey}`), updated);
      } catch (err) {
        // Fallback
      }
    }
    inMemoryHomepageSections[sectionKey] = updated;
    return updated;
  },

  // INTELLECTUAL PROPERTY RECORDS
  async getIPRecords(): Promise<IntellectualPropertyRecord[]> {
    if (isFirebaseConfigured()) {
      try {
        const snap = await get(ref(rtdb, 'intellectualProperty'));
        if (snap.exists()) {
          const val = snap.val();
          return Object.entries(val).map(([id, item]: [string, any]) => ({
            ...item,
            id,
          })) as IntellectualPropertyRecord[];
        }
      } catch (err) {
        // Fallback
      }
    }
    return inMemoryIPRecords;
  },

  // PROFILE
  async getProfile(): Promise<Profile> {
    if (isFirebaseConfigured()) {
      try {
        const snap = await get(ref(rtdb, 'site/profile'));
        if (snap.exists()) {
          return normalizeProfile(snap.val());
        }
      } catch (err) {
        // Fallback
      }
    }
    return normalizeProfile(inMemoryProfile);
  },

  async updateProfile(updates: Partial<Profile>): Promise<Profile> {
    const current = await this.getProfile();
    const merged = { ...current, ...updates, updatedAt: new Date().toISOString() };
    const normalized = normalizeProfile(merged);

    if (isFirebaseConfigured()) {
      try {
        await set(ref(rtdb, 'site/profile'), normalized);
        return normalized;
      } catch (err) {
        // Fallback
      }
    }
    inMemoryProfile = normalized;
    return normalized;
  },

  // PROJECTS
  async getProjects(onlyPublished = true): Promise<Project[]> {
    if (isFirebaseConfigured()) {
      try {
        const snap = await get(ref(rtdb, 'projects'));
        if (snap.exists()) {
          const val = snap.val();
          const items: Project[] = Object.entries(val).map(([id, item]: [string, any]) => ({
            ...item,
            id,
          }));
          const filtered = onlyPublished ? items.filter((p) => p.published) : items;
          if (filtered.length > 0) {
            return filtered.sort((a, b) => a.sortOrder - b.sortOrder);
          }
        }
      } catch (err) {
        // Fallback
      }
    }
    if (onlyPublished) {
      return inMemoryProjects.filter((p) => p.published).sort((a, b) => a.sortOrder - b.sortOrder);
    }
    return [...inMemoryProjects].sort((a, b) => a.sortOrder - b.sortOrder);
  },

  async getFeaturedProjects(): Promise<Project[]> {
    const projects = await this.getProjects(true);
    const featured = projects.filter((p) => p.featured).sort((a, b) => a.sortOrder - b.sortOrder);
    return featured.length > 0 ? featured : projects;
  },

  async getProjectBySlug(slug: string): Promise<Project | null> {
    const projects = await this.getProjects(false);
    return projects.find((p) => p.slug === slug) || null;
  },

  async saveProject(project: Project): Promise<Project> {
    const updated = {
      ...project,
      updatedAt: new Date().toISOString(),
      publishedAt: project.published ? (project as any).publishedAt || new Date().toISOString() : undefined,
    };

    if (isFirebaseConfigured()) {
      try {
        await set(ref(rtdb, `projects/${project.id}`), updated);
        return updated;
      } catch (err) {
        // Fallback
      }
    }

    const idx = inMemoryProjects.findIndex((p) => p.id === project.id);
    if (idx >= 0) inMemoryProjects[idx] = updated;
    else inMemoryProjects.push(updated);
    return updated;
  },

  async deleteProject(id: string): Promise<boolean> {
    if (isFirebaseConfigured()) {
      try {
        await remove(ref(rtdb, `projects/${id}`));
        return true;
      } catch (err) {
        // Fallback
      }
    }
    inMemoryProjects = inMemoryProjects.filter((p) => p.id !== id);
    return true;
  },

  // ACHIEVEMENTS
  async getAchievements(onlyPublished = true): Promise<Achievement[]> {
    if (isFirebaseConfigured()) {
      try {
        const snap = await get(ref(rtdb, 'achievements'));
        if (snap.exists()) {
          const val = snap.val();
          const items: Achievement[] = Object.entries(val).map(([id, item]: [string, any]) => ({
            ...item,
            id,
          }));
          const filtered = onlyPublished ? items.filter((a) => a.published) : items;
          if (filtered.length > 0) {
            return filtered.sort((a, b) => a.sortOrder - b.sortOrder);
          }
        }
      } catch (err) {
        // Fallback
      }
    }
    if (onlyPublished) {
      return inMemoryAchievements.filter((a) => a.published).sort((a, b) => a.sortOrder - b.sortOrder);
    }
    return [...inMemoryAchievements].sort((a, b) => a.sortOrder - b.sortOrder);
  },

  async getAchievementBySlug(slug: string): Promise<Achievement | null> {
    const items = await this.getAchievements(false);
    return items.find((a) => a.slug === slug) || null;
  },

  async saveAchievement(achievement: Achievement): Promise<Achievement> {
    const updated = {
      ...achievement,
      updatedAt: new Date().toISOString(),
    };

    if (isFirebaseConfigured()) {
      try {
        await set(ref(rtdb, `achievements/${achievement.id}`), updated);
        return updated;
      } catch (err) {
        // Fallback
      }
    }

    const idx = inMemoryAchievements.findIndex((a) => a.id === achievement.id);
    if (idx >= 0) inMemoryAchievements[idx] = updated;
    else inMemoryAchievements.push(updated);
    return updated;
  },

  async deleteAchievement(id: string): Promise<boolean> {
    if (isFirebaseConfigured()) {
      try {
        await remove(ref(rtdb, `achievements/${id}`));
        return true;
      } catch (err) {
        // Fallback
      }
    }
    inMemoryAchievements = inMemoryAchievements.filter((a) => a.id !== id);
    return true;
  },

  // JOURNEY / TIMELINE / EXPERIENCES
  async getExperience(): Promise<ExperienceItem[]> {
    if (isFirebaseConfigured()) {
      try {
        const snap = await get(ref(rtdb, 'journey'));
        if (snap.exists()) {
          const val = snap.val();
          const items: ExperienceItem[] = Object.entries(val).map(([id, item]: [string, any]) => ({
            ...item,
            id,
          }));
          if (items.length > 0) {
            return items.sort((a, b) => a.sortOrder - b.sortOrder);
          }
        }
      } catch (err) {
        // Fallback
      }
    }
    return [...inMemoryExperience].sort((a, b) => a.sortOrder - b.sortOrder);
  },

  async saveExperience(item: ExperienceItem): Promise<ExperienceItem> {
    if (isFirebaseConfigured()) {
      try {
        await set(ref(rtdb, `journey/${item.id}`), item);
        return item;
      } catch (err) {
        // Fallback
      }
    }
    const idx = inMemoryExperience.findIndex((e) => e.id === item.id);
    if (idx >= 0) inMemoryExperience[idx] = item;
    else inMemoryExperience.push(item);
    return item;
  },

  async deleteExperience(id: string): Promise<boolean> {
    if (isFirebaseConfigured()) {
      try {
        await remove(ref(rtdb, `journey/${id}`));
        return true;
      } catch (err) {
        // Fallback
      }
    }
    inMemoryExperience = inMemoryExperience.filter((e) => e.id !== id);
    return true;
  },

  // SKILLS
  async getSkillCategories(): Promise<SkillCategory[]> {
    if (isFirebaseConfigured()) {
      try {
        const snap = await get(ref(rtdb, 'skillCategories'));
        if (snap.exists()) {
          const val = snap.val();
          const items: SkillCategory[] = Object.entries(val).map(([id, item]: [string, any]) => ({
            ...item,
            id,
          }));
          if (items.length > 0) return items.sort((a, b) => a.number.localeCompare(b.number));
        }
      } catch (err) {
        // Fallback
      }
    }
    return inMemorySkills;
  },

  // TESTIMONIALS
  async getTestimonials(onlyPublished = true): Promise<Testimonial[]> {
    if (isFirebaseConfigured()) {
      try {
        const snap = await get(ref(rtdb, 'testimonials'));
        if (snap.exists()) {
          const val = snap.val();
          const items: Testimonial[] = Object.entries(val).map(([id, item]: [string, any]) => ({
            ...item,
            id,
          }));
          if (items.length > 0) {
            return onlyPublished ? items.filter((t) => t.published) : items;
          }
        }
      } catch (err) {
        // Fallback
      }
    }
    return onlyPublished ? inMemoryTestimonials.filter((t) => t.published) : inMemoryTestimonials;
  },

  // SOCIAL LINKS
  async getSocialLinks(onlyVisible = true): Promise<SocialLink[]> {
    if (isFirebaseConfigured()) {
      try {
        const snap = await get(ref(rtdb, 'socialLinks'));
        if (snap.exists()) {
          const val = snap.val();
          const items: SocialLink[] = Object.entries(val).map(([id, item]: [string, any]) => ({
            ...item,
            id,
          }));
          if (items.length > 0) {
            return (onlyVisible ? items.filter((s) => s.visible) : items).sort((a, b) => a.sortOrder - b.sortOrder);
          }
        }
      } catch (err) {
        // Fallback
      }
    }
    return onlyVisible ? inMemorySocialLinks.filter((s) => s.visible) : inMemorySocialLinks;
  },

};

