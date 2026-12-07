export interface ProfileSocials {
  linkedin: string;
  github: string;
  instagram: string;
}

export interface ProfileContact {
  email: string;
  phone: string;
  phoneDisplay: string;
  whatsapp: string;
  socials: ProfileSocials;
}

export interface Profile {
  id: string;
  name: string;
  shortName: string;
  tagline: string;
  headline: string;
  biography: string[];
  portraitUrl: string;
  lifestyleImageUrl?: string;
  degree: string;
  college: string;
  graduationYear: number;
  cgpa: number;
  location: string;
  currentRole: string;
  internship: string;
  clientProjectsCount: string;
  hackathonWinsCount: string;
  patentsCount: string;
  ipRecordsCount?: string;
  yearsBuildingCount: string;
  resumeUrl: string;
  email: string;
  contact: ProfileContact;
}

export interface Project {
  id: string;
  slug: string;
  title: string;
  category: 'Web Development' | 'AI / ML' | 'IoT' | 'Mobile' | 'Research';
  shortDescription: string;
  featured: boolean;
  coverImage: string;
  coverImageUrl?: string;
  coverImageFileId?: string;
  homepageImageFileId?: string;
  coverImageStoragePath?: string;
  coverImageAlt?: string;
  gallery: string[];
  year: string;
  role: string;
  team?: string;
  status: 'Completed' | 'In Development' | 'Patent Published' | 'Prototype';
  technologies: string[];
  liveDemoUrl?: string;
  githubUrl?: string;
  caseStudyUrl?: string;
  fullDescription?: string;
  problem: string;
  idea: string;
  solution: string;
  myContribution: string;
  architectureWorkflow: string;
  challenges: string;
  solutionProcess: string;
  outcome: string;
  learnings: string;
  associatedAchievementIds?: string[];
  showOnHomepage?: boolean;
  homepageOrder?: number;
  homepageLabel?: string;
  homepageShortTitle?: string;
  homepageDescription?: string;
  homepageImage?: string;
  homepageImageAlt?: string;
  homepageBadge?: string;
  homepageCtaLabel?: string;
  seoTitle?: string;
  seoDescription?: string;
  published: boolean;
  sortOrder: number;
}

export interface Achievement {
  id: string;
  slug: string;
  title: string;
  category: 'Hackathons' | 'Awards' | 'Certificates' | 'Patents' | 'Participation';
  eventName: string;
  organizer: string;
  date: string;
  result: string;
  prize?: string;
  location?: string;
  teamName?: string;
  coverImage: string;
  coverImageUrl?: string;
  coverImageFileId?: string;
  coverImageStoragePath?: string;
  coverImageAlt?: string;
  certificateUrl?: string;
  certificateFileId?: string;
  credentialId?: string;
  credentialUrl?: string;
  associatedProjectId?: string;
  relatedProjectId?: string;
  eventMemory: string;
  challengeNarrative?: string;
  whatWeBuilt?: string;
  myContribution?: string;
  learnings?: string;
  patentNumber?: string;
  patentPublicationDate?: string;
  showOnHomepage?: boolean;
  homepageOrder?: number;
  homepageTitle?: string;
  homepageDescription?: string;
  homepageQuote?: string;
  homepageImage?: string;
  homepageBadgeText?: string;
  homepageCtaLabel?: string;
  destinationType?: 'project' | 'certificate' | 'achievement' | 'intellectual-property' | 'external' | 'none';
  destinationSlug?: string;
  externalUrl?: string;
  published: boolean;
  sortOrder: number;
}

export interface HomepageSectionConfig {
  id: string; // 'projects' | 'competitions'
  enabled: boolean;
  eyebrow?: string;
  heading?: string;
  statement?: string;
  description?: string;
  featuredLabel?: string;
  maxItems?: number;
}

export interface SkillCategory {
  id: string;
  number: string; // e.g. "01"
  categoryName: string; // FRONTEND, BACKEND, etc.
  skills: string[];
  workingSkills?: string[];
  learningSkills?: string[];
}

export interface ExperienceItem {
  id: string;
  year: string;
  role: string;
  organization: string;
  location?: string;
  description: string;
  technologies: string[];
  achievements?: string[];
  type: 'Work' | 'Internship' | 'Education' | 'Hackathon';
  sortOrder: number;
}

export interface Testimonial {
  id: string;
  quote: string;
  authorName: string;
  authorRole: string;
  authorImage?: string;
  isPlaceholder?: boolean;
  published: boolean;
}

export interface SocialLink {
  id: string;
  platform: 'LinkedIn' | 'GitHub' | 'Instagram' | 'Email' | string;
  url: string;
  visible: boolean;
  sortOrder: number;
}

export interface SiteSettings {
  siteTitle: string;
  siteDescription: string;
  contactEmail: string;
  locationText: string;
  resumeDownloadUrl: string;
}

export interface IntellectualPropertyRecord {
  id: string;
  slug: string;
  type: 'Patent Application' | 'Registered Design';
  title: string;
  shortTitle: string;
  country: string;
  applicationNumber?: string;
  designNumber?: string;
  filingDate?: string;
  registrationDate?: string;
  publicationDate?: string;
  certificateIssueDate?: string;
  journalNumber?: string;
  classNumber?: string;
  applicant?: string;
  issuingAuthority?: string;
  role: string;
  people: string[];
  description: string;
  abstract?: string;
  relatedProjectId?: string;
  relatedAchievementIds?: string[];
  documentUrl?: string;
  documentFileId?: string;
  coverImageUrl?: string;
  coverImageFileId?: string;
  coverImageStoragePath?: string;
  coverImageAlt?: string;
  statusLabel: string;
  featured: boolean;
  sortOrder: number;
  published: boolean;
}
