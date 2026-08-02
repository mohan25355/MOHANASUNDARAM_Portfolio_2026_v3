import React from 'react';
import { Metadata } from 'next';
import { serverDataService } from '@/lib/services/serverDataService';
import { Navbar } from '@/components/navigation/Navbar';
import { ScrollChapterTracker } from '@/components/story/ScrollChapterTracker';
import { HeroStorySection } from '@/components/hero/HeroStorySection';
import { OriginSection } from '@/components/story/OriginSection';
import { KnowledgeConstellation } from '@/components/story/KnowledgeConstellation';
import { StickyProjectShowcase } from '@/components/story/StickyProjectShowcase';
import { EcoVisionMoment } from '@/components/story/EcoVisionMoment';
import { CompetitionDarkChapter } from '@/components/story/CompetitionDarkChapter';
import { MilestoneJourneyTimeline } from '@/components/story/MilestoneJourneyTimeline';
import { PatentMoment } from '@/components/story/PatentMoment';
import { TodaySection } from '@/components/story/TodaySection';
import { TestimonialsSection } from '@/components/testimonials/TestimonialsSection';
import { FutureEndingSection } from '@/components/story/FutureEndingSection';
import { Footer } from '@/components/navigation/Footer';
import { JsonLd } from '@/components/seo/JsonLd';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'MOHANASUNDARAM B — The Journey of a Builder | Portfolio',
  description:
    'Interactive storytelling portfolio of Mohanasundaram B. B.E. Computer Science Engineer at Mailam Engineering College, Full-Stack Developer, AI/ML explorer, and Patent Author.',
  openGraph: {
    title: 'MOHANASUNDARAM B — The Journey of a Builder',
    description:
      'Explore the interactive journey of Mohanasundaram B through real software projects, hackathon wins, AI vision prototypes, and patent publication.',
    type: 'website',
    locale: 'en_US',
    siteName: 'Mohanasundaram B Portfolio',
  },
};

export default async function HomePage() {
  const profile = await serverDataService.getProfile();
  const projects = await serverDataService.getProjects(false);
  const achievements = await serverDataService.getAchievements(false);
  const homepageSections = await serverDataService.getHomepageSections();
  const skills = await serverDataService.getSkillCategories();
  const experience = await serverDataService.getExperience();
  const testimonials = await serverDataService.getTestimonials(false);
  const socialLinks = await serverDataService.getSocialLinks(true);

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
      <JsonLd profile={profile} socialLinks={socialLinks} />

      {/* Global Navbar */}
      <Navbar resumeUrl={profile.resumeUrl} />

      {/* Floating Right-Edge Chapter Scroll Tracker */}
      <ScrollChapterTracker chapters={storyChapters} />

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

      {/* PATENT EDITORIAL MOMENT */}
      <PatentMoment />

      {/* CHAPTER 07: WHO I AM TODAY */}
      <TodaySection profile={profile} />

      {/* TESTIMONIALS VALIDATION */}
      <TestimonialsSection testimonials={testimonials} />

      {/* CHAPTER 08: WHAT'S NEXT & FUTURE ENDING */}
      <FutureEndingSection socialLinks={socialLinks} email={profile.email} resumeUrl={profile.resumeUrl} />

      {/* FOOTER */}
      <Footer socialLinks={socialLinks} resumeUrl={profile.resumeUrl} />
    </div>
  );
}
