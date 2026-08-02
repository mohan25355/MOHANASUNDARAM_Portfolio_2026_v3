/**
 * SERVER-SIDE DATA SERVICE
 * Uses Firebase Admin SDK for reliable SSR reads.
 * Import ONLY in Server Components, Route Handlers, and Server Actions.
 * Never import in 'use client' components.
 */
import 'server-only';
import { adminRtdb, isFirebaseAdminConfigured } from '@/lib/firebase/admin';
import {
  INITIAL_PROFILE,
  INITIAL_PROJECTS,
  INITIAL_ACHIEVEMENTS,
  INITIAL_SKILLS,
  INITIAL_EXPERIENCE,
  INITIAL_TESTIMONIALS,
  INITIAL_SOCIAL_LINKS,
  INITIAL_IP_RECORDS,
  INITIAL_HOMEPAGE_SECTIONS,
} from '@/lib/data/seedData';
import type {
  Profile,
  Project,
  Achievement,
  SkillCategory,
  ExperienceItem,
  Testimonial,
  SocialLink,
  IntellectualPropertyRecord,
  HomepageSectionConfig,
} from '@/types';

/** Safely read a RTDB path. Returns null on any error. */
async function rtdbGet(path: string): Promise<any | null> {
  if (!adminRtdb || !isFirebaseAdminConfigured()) return null;
  try {
    const snap = await adminRtdb.ref(path).get();
    return snap.exists() ? snap.val() : null;
  } catch (err) {
    console.warn(`[ServerDataService] RTDB read failed for "${path}":`, err);
    return null;
  }
}

function normalizeProfile(raw: any): Profile {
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

export const serverDataService = {
  // ─── HOMEPAGE SECTIONS ─────────────────────────────────────────────────────
  async getHomepageSections(): Promise<Record<string, HomepageSectionConfig>> {
    const val = await rtdbGet('site/homepageSections');
    return val ?? { ...INITIAL_HOMEPAGE_SECTIONS };
  },

  // ─── PROFILE ────────────────────────────────────────────────────────────────
  async getProfile(): Promise<Profile> {
    const val = await rtdbGet('site/profile');
    return normalizeProfile(val);
  },

  // ─── PROJECTS ───────────────────────────────────────────────────────────────
  async getProjects(onlyPublished = false): Promise<Project[]> {
    const val = await rtdbGet('projects');
    if (val) {
      const items: Project[] = Object.entries(val).map(([id, item]: [string, any]) => ({
        ...item,
        id,
      }));
      const filtered = onlyPublished ? items.filter((p) => p.published !== false) : items;
      return filtered.sort(
        (a, b) => (a.homepageOrder ?? a.sortOrder ?? 99) - (b.homepageOrder ?? b.sortOrder ?? 99)
      );
    }
    const fallback = onlyPublished ? INITIAL_PROJECTS.filter((p) => p.published !== false) : INITIAL_PROJECTS;
    return [...fallback].sort((a, b) => a.sortOrder - b.sortOrder);
  },

  async getProjectBySlug(slug: string): Promise<Project | null> {
    const projects = await this.getProjects(false);
    return projects.find((p) => p.slug === slug) ?? null;
  },

  // ─── ACHIEVEMENTS ───────────────────────────────────────────────────────────
  async getAchievements(onlyPublished = false): Promise<Achievement[]> {
    const val = await rtdbGet('achievements');
    if (val) {
      const items: Achievement[] = Object.entries(val).map(([id, item]: [string, any]) => ({
        ...item,
        id,
      }));
      const filtered = onlyPublished ? items.filter((a) => a.published !== false) : items;
      return filtered.sort(
        (a, b) => (a.homepageOrder ?? a.sortOrder ?? 99) - (b.homepageOrder ?? b.sortOrder ?? 99)
      );
    }
    const fallback = onlyPublished ? INITIAL_ACHIEVEMENTS.filter((a) => a.published !== false) : INITIAL_ACHIEVEMENTS;
    return [...fallback].sort((a, b) => a.sortOrder - b.sortOrder);
  },

  async getAchievementBySlug(slug: string): Promise<Achievement | null> {
    const items = await this.getAchievements(false);
    return items.find((a) => a.slug === slug) ?? null;
  },

  // ─── SKILLS ────────────────────────────────────────────────────────────────
  async getSkillCategories(): Promise<SkillCategory[]> {
    const val = await rtdbGet('skillCategories');
    if (val) {
      const items: SkillCategory[] = Object.entries(val).map(([id, item]: [string, any]) => ({
        ...item,
        id,
      }));
      return items.sort((a, b) => a.number.localeCompare(b.number));
    }
    return [...INITIAL_SKILLS];
  },

  // ─── EXPERIENCE ────────────────────────────────────────────────────────────
  async getExperience(): Promise<ExperienceItem[]> {
    const val = await rtdbGet('journey');
    if (val) {
      const items: ExperienceItem[] = Object.entries(val).map(([id, item]: [string, any]) => ({
        ...item,
        id,
      }));
      return items.sort((a, b) => a.sortOrder - b.sortOrder);
    }
    return [...INITIAL_EXPERIENCE].sort((a, b) => a.sortOrder - b.sortOrder);
  },

  // ─── TESTIMONIALS ──────────────────────────────────────────────────────────
  async getTestimonials(onlyPublished = false): Promise<Testimonial[]> {
    const val = await rtdbGet('testimonials');
    if (val) {
      const items: Testimonial[] = Object.entries(val).map(([id, item]: [string, any]) => ({
        ...item,
        id,
      }));
      return onlyPublished ? items.filter((t) => t.published) : items;
    }
    const fallback = onlyPublished ? INITIAL_TESTIMONIALS.filter((t) => t.published) : INITIAL_TESTIMONIALS;
    return [...fallback];
  },

  // ─── SOCIAL LINKS ──────────────────────────────────────────────────────────
  async getSocialLinks(onlyVisible = true): Promise<SocialLink[]> {
    const val = await rtdbGet('socialLinks');
    if (val) {
      const items: SocialLink[] = Object.entries(val).map(([id, item]: [string, any]) => ({
        ...item,
        id,
      }));
      const filtered = onlyVisible ? items.filter((s) => s.visible) : items;
      return filtered.sort((a, b) => a.sortOrder - b.sortOrder);
    }
    const fallback = onlyVisible ? INITIAL_SOCIAL_LINKS.filter((s) => s.visible) : INITIAL_SOCIAL_LINKS;
    return [...fallback].sort((a, b) => a.sortOrder - b.sortOrder);
  },

  // ─── INTELLECTUAL PROPERTY ─────────────────────────────────────────────────
  async getIPRecords(): Promise<IntellectualPropertyRecord[]> {
    const val = await rtdbGet('intellectualProperty');
    if (val) {
      return Object.entries(val).map(([id, item]: [string, any]) => ({
        ...item,
        id,
      })) as IntellectualPropertyRecord[];
    }
    return [...INITIAL_IP_RECORDS];
  },
};
