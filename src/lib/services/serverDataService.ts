/**
 * SERVER-SIDE DATA SERVICE (MongoDB Atlas)
 * Import ONLY in Server Components, Route Handlers, and Server Actions.
 */
import 'server-only';
import fs from 'fs';
import path from 'path';
import { isMongoDbConfigured } from '@/lib/mongodb/client';
import { COLLECTIONS, getReadyCollection } from '@/lib/mongodb/collections';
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

function stripMongoId<T extends Record<string, any>>(doc: T): Omit<T, '_id'> {
  const { _id, ...rest } = doc;
  return rest;
}

function sanitizeLocalMediaPath(url: unknown): string {
  if (typeof url !== 'string' || !url.trim()) return '';
  const trimmed = url.trim();
  if (trimmed.startsWith('/images/')) {
    const absPath = path.join(process.cwd(), 'public', trimmed.replace(/^\/+/, ''));
    if (!fs.existsSync(absPath)) {
      return '';
    }
  }
  return trimmed;
}

function sanitizeAchievementMedia(item: Achievement): Achievement {
  return {
    ...item,
    coverImage: sanitizeLocalMediaPath(item.coverImage),
    coverImageUrl: sanitizeLocalMediaPath(item.coverImageUrl) || undefined,
    homepageImage: sanitizeLocalMediaPath(item.homepageImage) || undefined,
    certificateUrl: sanitizeLocalMediaPath(item.certificateUrl) || undefined,
  };
}

function sanitizeProjectMedia(project: Project): Project {
  const gallery = Array.isArray(project.gallery)
    ? project.gallery.map((g) => sanitizeLocalMediaPath(g)).filter(Boolean)
    : [];

  return {
    ...project,
    coverImage: sanitizeLocalMediaPath(project.coverImage),
    coverImageUrl: sanitizeLocalMediaPath(project.coverImageUrl) || undefined,
    homepageImage: sanitizeLocalMediaPath(project.homepageImage) || undefined,
    gallery,
  };
}

function sanitizeIPMedia(record: IntellectualPropertyRecord): IntellectualPropertyRecord {
  return {
    ...record,
    coverImageUrl: sanitizeLocalMediaPath(record.coverImageUrl) || undefined,
    documentUrl: sanitizeLocalMediaPath(record.documentUrl) || undefined,
  };
}

function normalizeSkillCategory(cat: SkillCategory): SkillCategory {
  const skills = Array.isArray(cat.skills) ? cat.skills : [];
  const workingSkills = Array.isArray(cat.workingSkills) ? cat.workingSkills : skills;
  const learningSkills = Array.isArray(cat.learningSkills) ? cat.learningSkills : [];
  const combined = Array.from(new Set([...workingSkills, ...learningSkills, ...skills]));
  return {
    ...cat,
    skills: combined,
    workingSkills,
    learningSkills,
  };
}

const LEGACY_PROFILE_IMAGES = new Set([
  '/images/portrait.jpg',
  '/images/portrait.webp',
  '/images/lifestyle.jpg',
  '/images/lifestyle.webp',
]);

export function normalizeProfile(raw: any): Profile {
  const cleaned = raw ? stripMongoId(raw) : {};
  const base = { ...INITIAL_PROFILE, ...cleaned };
  if (!base.portraitUrl || LEGACY_PROFILE_IMAGES.has(base.portraitUrl)) {
    base.portraitUrl = INITIAL_PROFILE.portraitUrl;
  }
  if (!base.lifestyleImageUrl || LEGACY_PROFILE_IMAGES.has(base.lifestyleImageUrl)) {
    base.lifestyleImageUrl = INITIAL_PROFILE.lifestyleImageUrl;
  }
  const rawContact = cleaned?.contact || {};
  const rawSocials = rawContact.socials || cleaned?.socials || {};

  const email = rawContact.email || cleaned?.email || INITIAL_PROFILE.contact.email;
  const phone = rawContact.phone || cleaned?.phone || INITIAL_PROFILE.contact.phone;
  const phoneDisplay =
    rawContact.phoneDisplay || cleaned?.phoneDisplay || INITIAL_PROFILE.contact.phoneDisplay;
  const whatsapp = rawContact.whatsapp || cleaned?.whatsapp || INITIAL_PROFILE.contact.whatsapp;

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
  async getHomepageSections(): Promise<Record<string, HomepageSectionConfig>> {
    const mergeDefaults = (rawSections?: Record<string, any>): Record<string, HomepageSectionConfig> => {
      const rawProjects = rawSections?.projects || {};
      const rawCompetitions = { ...(rawSections?.competitions || {}) };
      delete rawCompetitions.statement;

      return {
        projects: {
          ...INITIAL_HOMEPAGE_SECTIONS.projects,
          ...rawProjects,
          id: 'projects',
        },
        competitions: {
          ...INITIAL_HOMEPAGE_SECTIONS.competitions,
          ...rawCompetitions,
          id: 'competitions',
        },
      };
    };

    if (!isMongoDbConfigured()) return mergeDefaults();
    try {
      const col = await getReadyCollection(COLLECTIONS.SITE_SETTINGS);
      const doc = await col.findOne({ _id: 'homepage_sections' as any });
      return mergeDefaults(doc?.sections as Record<string, any> | undefined);
    } catch (err) {
      console.warn('[ServerDataService] getHomepageSections fallback:', err instanceof Error ? err.name : 'UnknownError');
      return mergeDefaults();
    }
  },

  async getProfile(): Promise<Profile> {
    if (!isMongoDbConfigured()) return normalizeProfile(INITIAL_PROFILE);
    try {
      const col = await getReadyCollection(COLLECTIONS.SITE_SETTINGS);
      const doc = await col.findOne({ _id: 'profile' as any });
      return normalizeProfile(doc);
    } catch (err) {
      console.warn('[ServerDataService] getProfile fallback:', err instanceof Error ? err.name : 'UnknownError');
      return normalizeProfile(INITIAL_PROFILE);
    }
  },

  async getProjects(onlyPublished = false): Promise<Project[]> {
    if (!isMongoDbConfigured()) {
      const fallback = onlyPublished
        ? INITIAL_PROJECTS.filter((p) => p.published !== false)
        : INITIAL_PROJECTS;
      return [...fallback].map(sanitizeProjectMedia).sort((a, b) => a.sortOrder - b.sortOrder);
    }
    try {
      const col = await getReadyCollection(COLLECTIONS.PROJECTS);
      const query = onlyPublished ? { published: { $ne: false } } : {};
      const docs = await col.find(query, { projection: { _id: 0 } }).toArray();
      const items = (docs as unknown as Project[]).map(sanitizeProjectMedia);
      return items.sort(
        (a, b) => (a.homepageOrder ?? a.sortOrder ?? 99) - (b.homepageOrder ?? b.sortOrder ?? 99)
      );
    } catch (err) {
      console.warn('[ServerDataService] getProjects fallback:', err instanceof Error ? err.name : 'UnknownError');
      const fallback = onlyPublished
        ? INITIAL_PROJECTS.filter((p) => p.published !== false)
        : INITIAL_PROJECTS;
      return [...fallback].map(sanitizeProjectMedia).sort((a, b) => a.sortOrder - b.sortOrder);
    }
  },

  async getProjectBySlug(slug: string): Promise<Project | null> {
    if (!isMongoDbConfigured()) {
      const found = INITIAL_PROJECTS.find((p) => p.slug === slug);
      return found ? sanitizeProjectMedia(found) : null;
    }
    try {
      const col = await getReadyCollection(COLLECTIONS.PROJECTS);
      const doc = await col.findOne({ slug }, { projection: { _id: 0 } });
      return doc ? sanitizeProjectMedia(doc as unknown as Project) : null;
    } catch (err) {
      console.warn('[ServerDataService] getProjectBySlug fallback:', err instanceof Error ? err.name : 'UnknownError');
      const found = INITIAL_PROJECTS.find((p) => p.slug === slug);
      return found ? sanitizeProjectMedia(found) : null;
    }
  },

  async getAchievements(onlyPublished = false): Promise<Achievement[]> {
    if (!isMongoDbConfigured()) {
      const fallback = onlyPublished
        ? INITIAL_ACHIEVEMENTS.filter((a) => a.published !== false)
        : INITIAL_ACHIEVEMENTS;
      return [...fallback].map(sanitizeAchievementMedia).sort((a, b) => a.sortOrder - b.sortOrder);
    }
    try {
      const col = await getReadyCollection(COLLECTIONS.ACHIEVEMENTS);
      const query = onlyPublished ? { published: { $ne: false } } : {};
      const docs = await col.find(query, { projection: { _id: 0 } }).toArray();
      const items = (docs as unknown as Achievement[]).map(sanitizeAchievementMedia);
      return items.sort(
        (a, b) => (a.homepageOrder ?? a.sortOrder ?? 99) - (b.homepageOrder ?? b.sortOrder ?? 99)
      );
    } catch (err) {
      console.warn('[ServerDataService] getAchievements fallback:', err instanceof Error ? err.name : 'UnknownError');
      const fallback = onlyPublished
        ? INITIAL_ACHIEVEMENTS.filter((a) => a.published !== false)
        : INITIAL_ACHIEVEMENTS;
      return [...fallback].map(sanitizeAchievementMedia).sort((a, b) => a.sortOrder - b.sortOrder);
    }
  },

  async getAchievementBySlug(slug: string): Promise<Achievement | null> {
    if (!isMongoDbConfigured()) {
      const found = INITIAL_ACHIEVEMENTS.find((a) => a.slug === slug);
      return found ? sanitizeAchievementMedia(found) : null;
    }
    try {
      const col = await getReadyCollection(COLLECTIONS.ACHIEVEMENTS);
      const doc = await col.findOne({ slug }, { projection: { _id: 0 } });
      return doc ? sanitizeAchievementMedia(doc as unknown as Achievement) : null;
    } catch (err) {
      console.warn('[ServerDataService] getAchievementBySlug fallback:', err instanceof Error ? err.name : 'UnknownError');
      return INITIAL_ACHIEVEMENTS.find((a) => a.slug === slug) ?? null;
    }
  },

  async getSkillCategories(): Promise<SkillCategory[]> {
    if (!isMongoDbConfigured()) return INITIAL_SKILLS.map(normalizeSkillCategory);
    try {
      const col = await getReadyCollection(COLLECTIONS.SKILLS);
      const docs = await col.find({}, { projection: { _id: 0 } }).sort({ number: 1 }).toArray();
      return (docs as unknown as SkillCategory[]).map(normalizeSkillCategory);
    } catch (err) {
      console.warn('[ServerDataService] getSkillCategories fallback:', err instanceof Error ? err.name : 'UnknownError');
      return INITIAL_SKILLS.map(normalizeSkillCategory);
    }
  },

  async getExperience(): Promise<ExperienceItem[]> {
    if (!isMongoDbConfigured()) {
      return [...INITIAL_EXPERIENCE].sort((a, b) => a.sortOrder - b.sortOrder);
    }
    try {
      const col = await getReadyCollection(COLLECTIONS.EXPERIENCES);
      const docs = await col.find({}, { projection: { _id: 0 } }).sort({ sortOrder: 1 }).toArray();
      return docs as unknown as ExperienceItem[];
    } catch (err) {
      console.warn('[ServerDataService] getExperience fallback:', err instanceof Error ? err.name : 'UnknownError');
      return [...INITIAL_EXPERIENCE].sort((a, b) => a.sortOrder - b.sortOrder);
    }
  },

  async getTestimonials(onlyPublished = false): Promise<Testimonial[]> {
    if (!isMongoDbConfigured()) {
      const fallback = onlyPublished
        ? INITIAL_TESTIMONIALS.filter((t) => t.published)
        : INITIAL_TESTIMONIALS;
      return [...fallback];
    }
    try {
      const col = await getReadyCollection(COLLECTIONS.TESTIMONIALS);
      const query = onlyPublished ? { published: true } : {};
      const docs = await col.find(query, { projection: { _id: 0 } }).toArray();
      return docs as unknown as Testimonial[];
    } catch (err) {
      console.warn('[ServerDataService] getTestimonials fallback:', err instanceof Error ? err.name : 'UnknownError');
      const fallback = onlyPublished
        ? INITIAL_TESTIMONIALS.filter((t) => t.published)
        : INITIAL_TESTIMONIALS;
      return [...fallback];
    }
  },

  async getSocialLinks(onlyVisible = true): Promise<SocialLink[]> {
    if (!isMongoDbConfigured()) {
      const fallback = onlyVisible
        ? INITIAL_SOCIAL_LINKS.filter((s) => s.visible)
        : INITIAL_SOCIAL_LINKS;
      return [...fallback].sort((a, b) => a.sortOrder - b.sortOrder);
    }
    try {
      const col = await getReadyCollection(COLLECTIONS.SOCIAL_LINKS);
      const query = onlyVisible ? { visible: true } : {};
      const docs = await col.find(query, { projection: { _id: 0 } }).sort({ sortOrder: 1 }).toArray();
      return docs as unknown as SocialLink[];
    } catch (err) {
      console.warn('[ServerDataService] getSocialLinks fallback:', err instanceof Error ? err.name : 'UnknownError');
      const fallback = onlyVisible
        ? INITIAL_SOCIAL_LINKS.filter((s) => s.visible)
        : INITIAL_SOCIAL_LINKS;
      return [...fallback].sort((a, b) => a.sortOrder - b.sortOrder);
    }
  },

  async getIPRecords(onlyPublished = false): Promise<IntellectualPropertyRecord[]> {
    if (!isMongoDbConfigured()) {
      const fallback = onlyPublished
        ? INITIAL_IP_RECORDS.filter((r) => r.published !== false)
        : INITIAL_IP_RECORDS;
      return fallback.map(sanitizeIPMedia).sort((a, b) => a.sortOrder - b.sortOrder);
    }
    try {
      const col = await getReadyCollection(COLLECTIONS.INTELLECTUAL_PROPERTY);
      const query = onlyPublished ? { published: { $ne: false } } : {};
      const docs = await col.find(query, { projection: { _id: 0 } }).sort({ sortOrder: 1 }).toArray();
      const items = (docs as unknown as IntellectualPropertyRecord[]).map(sanitizeIPMedia);
      return items.sort((a, b) => (a.sortOrder ?? 99) - (b.sortOrder ?? 99));
    } catch (err) {
      console.warn('[ServerDataService] getIPRecords fallback:', err instanceof Error ? err.name : 'UnknownError');
      const fallback = onlyPublished
        ? INITIAL_IP_RECORDS.filter((r) => r.published !== false)
        : INITIAL_IP_RECORDS;
      return fallback.map(sanitizeIPMedia).sort((a, b) => a.sortOrder - b.sortOrder);
    }
  },

  async getIPRecordBySlug(slug: string): Promise<IntellectualPropertyRecord | null> {
    if (!isMongoDbConfigured()) {
      const found = INITIAL_IP_RECORDS.find((r) => r.slug === slug);
      return found ? sanitizeIPMedia(found) : null;
    }
    try {
      const col = await getReadyCollection(COLLECTIONS.INTELLECTUAL_PROPERTY);
      const doc = await col.findOne({ slug }, { projection: { _id: 0 } });
      return doc ? sanitizeIPMedia(doc as unknown as IntellectualPropertyRecord) : null;
    } catch (err) {
      console.warn('[ServerDataService] getIPRecordBySlug fallback:', err instanceof Error ? err.name : 'UnknownError');
      const found = INITIAL_IP_RECORDS.find((r) => r.slug === slug);
      return found ? sanitizeIPMedia(found) : null;
    }
  },
};
