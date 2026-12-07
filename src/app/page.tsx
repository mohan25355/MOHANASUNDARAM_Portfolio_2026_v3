import React from 'react';
import { Metadata } from 'next';
import nextDynamic from 'next/dynamic';
import { unstable_noStore as noStore } from 'next/cache';
import { serverDataService } from '@/lib/services/serverDataService';
import { Navbar } from '@/components/navigation/Navbar';
import { ScrollChapterTracker } from '@/components/story/ScrollChapterTracker';
import { HeroStorySection } from '@/components/hero/HeroStorySection';
import { EcoVisionMoment } from '@/components/story/EcoVisionMoment';
import { PatentMoment } from '@/components/story/PatentMoment';
import { FutureEndingSection } from '@/components/story/FutureEndingSection';
import { Footer } from '@/components/navigation/Footer';
import { JsonLd } from '@/components/seo/JsonLd';
import { getSiteUrl } from '@/lib/seo/siteUrl';

const OriginSection = nextDynamic(() =>
  import('@/components/story/OriginSection').then((m) => m.OriginSection)
);
const KnowledgeConstellation = nextDynamic(() =>
  import('@/components/story/KnowledgeConstellation').then((m) => m.KnowledgeConstellation)
);
const StickyProjectShowcase = nextDynamic(() =>
  import('@/components/story/StickyProjectShowcase').then((m) => m.StickyProjectShowcase)
);
const CompetitionDarkChapter = nextDynamic(() =>
  import('@/components/story/CompetitionDarkChapter').then((m) => m.CompetitionDarkChapter)
);
const MilestoneJourneyTimeline = nextDynamic(() =>
  import('@/components/story/MilestoneJourneyTimeline').then((m) => m.MilestoneJourneyTimeline)
);
const TodaySection = nextDynamic(() =>
  import('@/components/story/TodaySection').then((m) => m.TodaySection)
);
const TestimonialsSection = nextDynamic(() =>
  import('@/components/testimonials/TestimonialsSection').then((m) => m.TestimonialsSection)
);

export const dynamic = 'force-dynamic';
export const revalidate = 0;
export const fetchCache = 'force-no-store';

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  title: 'Mohanasundaram B — Software Engineer, AI & Full-Stack Developer',
  description:
    'Official portfolio of Mohanasundaram B — Software Engineer, AI Developer, and Full-Stack Developer building Next.js web applications, CNN computer vision platforms, and practical technology solutions.',
  alternates: {
    canonical: siteUrl,
  },
  openGraph: {
    title: 'Mohanasundaram B — Software Engineer, AI & Full-Stack Developer',
    description:
      'Explore software engineering projects, hackathon achievements, published Indian Patent Application 202541061145 A (EcoVision AI), and Registered Design 466085-001 by Mohanasundaram B.',
    type: 'website',
    locale: 'en_US',
    url: siteUrl,
    siteName: 'Mohanasundaram B Portfolio',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Mohanasundaram B — Software Engineer, AI & Full-Stack Developer',
    description:
      'Software projects, computer vision prototypes, hackathon achievements, and intellectual property portfolio of Mohanasundaram B.',
  },
};

export default async function HomePage() {
  noStore();
  const [
    profile,
    projects,
    achievements,
    ipRecords,
    homepageSections,
    skills,
    experience,
    testimonials,
    socialLinks,
  ] = await Promise.all([
    serverDataService.getProfile(),
    serverDataService.getProjects(false),
    serverDataService.getAchievements(false),
    serverDataService.getIPRecords(true),
    serverDataService.getHomepageSections(),
    serverDataService.getSkillCategories(),
    serverDataService.getExperience(),
    serverDataService.getTestimonials(true),
    serverDataService.getSocialLinks(true),
  ]);

  const storyChapters = [
    { id: 'chapter-01', number: '01', title: 'Introduction' },
    { id: 'chapter-02', number: '02', title: 'Where It Started' },
    { id: 'chapter-03', number: '03', title: 'Learning to Build' },
    { id: 'chapter-04', number: '04', title: 'Projects' },
    { id: 'chapter-05', number: '05', title: 'Competitions' },
    { id: 'chapter-06', number: '06', title: 'Milestones' },
    { id: 'chapter-07', number: '07', title: 'Who I Am Today' },
    { id: 'chapter-08', number: '08', title: "What's Next" },
  ];

  const ecoVisionProject = projects.find(
    (p) =>
      p.slug?.includes('ecovision') ||
      p.id === 'proj-1' ||
      p.title?.toLowerCase().includes('ecovision')
  );

  return (
    <div className="min-h-screen bg-white text-neutral-900 selection:bg-black selection:text-white relative">
      {/* Dynamic JSON-LD Structured Data */}
      <JsonLd
        profile={profile}
        socialLinks={socialLinks}
        projects={projects}
        achievements={achievements}
        ipRecords={ipRecords}
      />

      {/* Global Navbar */}
      <Navbar resumeUrl={profile.resumeUrl} />

      {/* Floating Right-Edge Chapter Scroll Tracker */}
      <ScrollChapterTracker chapters={storyChapters} />

      <main id="main-content">
        {/* CHAPTER 01: OPENING HERO */}
        <HeroStorySection profile={profile} socialLinks={socialLinks} />

        {/* CHAPTER 02: WHERE IT STARTED */}
        <OriginSection profile={profile} />

        {/* CHAPTER 03: LEARNING TO BUILD */}
        <KnowledgeConstellation categories={skills} />

        {/* CHAPTER 04: PROJECTS BECOME THE STORY */}
        <StickyProjectShowcase projects={projects} sectionConfig={homepageSections['projects']} />

        {/* SPECIAL FEATURE: ECOVISION INNOVATION MOMENT */}
        <EcoVisionMoment project={ecoVisionProject} />

        {/* CHAPTER 05: TESTING MYSELF (DARK COMPETITION CHAPTER) */}
        <CompetitionDarkChapter achievements={achievements} sectionConfig={homepageSections['competitions']} />

        {/* CHAPTER 06: MILESTONES & JOURNEY TIMELINE */}
        <MilestoneJourneyTimeline experience={experience} />

        {/* INTELLECTUAL PROPERTY PORTFOLIO */}
        <PatentMoment ipRecords={ipRecords} />

        {/* CHAPTER 07: WHO I AM TODAY */}
        <TodaySection profile={profile} />

        {/* TESTIMONIALS VALIDATION (only verified non-placeholder) */}
        <TestimonialsSection testimonials={testimonials.filter((t) => t.published !== false && !t.isPlaceholder)} />

        {/* CHAPTER 08: WHAT'S NEXT & FUTURE ENDING */}
        <FutureEndingSection profile={profile} socialLinks={socialLinks} email={profile.email} resumeUrl={profile.resumeUrl} />
      </main>

      {/* FOOTER */}
      <Footer profile={profile} socialLinks={socialLinks} resumeUrl={profile.resumeUrl} />
    </div>
  );
}
