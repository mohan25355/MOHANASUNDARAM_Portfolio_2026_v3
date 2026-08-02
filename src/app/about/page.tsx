import React from 'react';
import { Metadata } from 'next';
import { serverDataService } from '@/lib/services/serverDataService';
import { Navbar } from '@/components/navigation/Navbar';
import { AboutSection } from '@/components/about/AboutSection';
import { SkillsSection } from '@/components/skills/SkillsSection';
import { ExperienceSection } from '@/components/experience/ExperienceSection';
import { Footer } from '@/components/navigation/Footer';

export const revalidate = 3600;

export const metadata: Metadata = {
  title: 'About — MOHANASUNDARAM B',
  description:
    'Background, engineering philosophy, academic metrics, and technical expertise of Mohanasundaram B, B.E. Computer Science student at Mailam Engineering College.',
};

export default async function AboutPage() {
  const profile = await serverDataService.getProfile();
  const skills = await serverDataService.getSkillCategories();
  const experience = await serverDataService.getExperience();
  const socialLinks = await serverDataService.getSocialLinks(true);

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <Navbar resumeUrl={profile.resumeUrl} />

      <main className="pt-28">
        <AboutSection profile={profile} />
        <SkillsSection categories={skills} />
        <ExperienceSection experience={experience} />
      </main>

      <Footer socialLinks={socialLinks} resumeUrl={profile.resumeUrl} />
    </div>
  );
}
