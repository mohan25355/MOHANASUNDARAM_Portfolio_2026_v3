import React from 'react';
import { Metadata } from 'next';
import Link from 'next/link';
import { serverDataService } from '@/lib/services/serverDataService';

export const revalidate = 3600;
import { Navbar } from '@/components/navigation/Navbar';
import { Footer } from '@/components/navigation/Footer';
import { ArrowUpRight, Trophy, FileCheck, Award } from 'lucide-react';
import { ImagePlaceholder } from '@/components/ui/ImagePlaceholder';

export const metadata: Metadata = {
  title: 'Certificates & Achievements — MOHANASUNDARAM B',
  description:
    'Story-driven archive of hackathon wins, national awards, patent publication, and professional certifications earned by Mohanasundaram B.',
};

export default async function AchievementsPage() {
  const profile = await serverDataService.getProfile();
  const achievements = await serverDataService.getAchievements(true);
  const socialLinks = await serverDataService.getSocialLinks(true);

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <Navbar resumeUrl={profile.resumeUrl} />

      <main className="pt-32 pb-24 max-w-7xl mx-auto px-6 md:px-12">
        {/* Page Hero */}
        <div className="max-w-3xl mb-16">
          <span className="text-xs font-mono uppercase tracking-widest text-neutral-500 block mb-3">
            EVIDENCE &amp; RECOGNITION
          </span>
          <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-neutral-950 mb-6">
            Certificates &amp; Achievements
          </h1>
          <p className="text-base sm:text-lg text-neutral-600 leading-relaxed">
            Every competition, hackathon win, patent application, and credential represents a real story of intense problem-solving, rapid teamwork, and continuous skill refinement.
          </p>
        </div>

        {/* Achievements Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {achievements.map((item) => (
            <Link
              key={item.id}
              href={`/achievements/${item.slug}`}
              className="group flex flex-col h-full bg-[#F7F7F5] rounded-xl overflow-hidden editorial-border hover:border-black/30 transition-all duration-300 hover:-translate-y-1 shadow-2xs"
            >
              <div className="relative w-full aspect-[16/10] overflow-hidden bg-neutral-200 border-b border-black/5">
                <ImagePlaceholder
                  title={item.title}
                  category={item.category}
                  aspectRatio="aspect-[16/10]"
                />
                <div className="absolute top-3 left-3 z-10">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-black text-white rounded-full text-[10px] font-mono font-bold tracking-wide uppercase">
                    {item.category === 'Patents' ? (
                      <FileCheck className="w-3 h-3 text-white" />
                    ) : (
                      <Trophy className="w-3 h-3 text-amber-400" />
                    )}
                    {item.result}
                  </span>
                </div>
              </div>

              <div className="p-6 flex flex-col justify-between flex-1">
                <div>
                  <div className="flex items-center justify-between text-xs font-mono text-neutral-400 mb-2">
                    <span>{item.organizer}</span>
                    <span>{item.date}</span>
                  </div>

                  <h2 className="text-lg font-bold text-neutral-950 group-hover:text-black transition-colors mb-3 leading-snug flex items-start justify-between gap-2">
                    <span>{item.title}</span>
                    <ArrowUpRight className="w-4 h-4 opacity-40 group-hover:opacity-100 transition-all shrink-0 mt-1" />
                  </h2>

                  <p className="text-xs text-neutral-600 leading-relaxed line-clamp-3 mb-6">
                    {item.eventMemory}
                  </p>
                </div>

                <div className="pt-4 border-t border-black/5 flex items-center justify-between text-xs font-mono font-semibold text-neutral-900 group-hover:text-black">
                  <span>View Story</span>
                  <ArrowUpRight className="w-4 h-4" />
                </div>
              </div>
            </Link>
          ))}
        </div>
      </main>

      <Footer socialLinks={socialLinks} resumeUrl={profile.resumeUrl} />
    </div>
  );
}
