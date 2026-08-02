'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { ExperienceItem } from '@/types';
import { Award, Briefcase, GraduationCap, Trophy, ChevronRight } from 'lucide-react';

interface MilestoneJourneyTimelineProps {
  experience: ExperienceItem[];
}

export const MilestoneJourneyTimeline: React.FC<MilestoneJourneyTimelineProps> = ({
  experience,
}) => {
  const journeyTimeline = [
    {
      year: '2024',
      title: 'STARTED BUILDING FOR REAL USERS',
      role: 'Freelance Web Development',
      organization: 'Independent Clients',
      whatIDid: 'Built custom responsive client applications, web dashboards, and digital tools.',
      whatILearned: 'Client requirements engineering, scoping deadlines, and responsive UI optimization.',
      whatItLedTo: 'Delivered 10+ client builds with high satisfaction rates.',
      type: 'Work',
    },
    {
      year: '2025',
      title: 'ECOVISION PATENT PUBLICATION',
      role: 'Intellectual Property Author & Lead Developer',
      organization: 'Indian Patent Office',
      whatIDid: 'Engineered AI computer vision plant feature extraction algorithms and authored technical patent disclosures.',
      whatILearned: 'Formal technical claims drafting, computer vision quantization, and edge deployment.',
      whatItLedTo: 'Official Indian Patent Application Publication #202541061145 A.',
      type: 'Patent',
    },
    {
      year: '2025',
      title: 'FULL-STACK WEB INTERNSHIP',
      role: 'Web Development Intern',
      organization: 'OneYes InfoTech Solutions',
      whatIDid: 'Collaborated on production web UI modules, debugging client code, and REST API routing.',
      whatILearned: 'Professional team Git workflows, agile development sprints, and full-stack debugging.',
      whatItLedTo: 'Enhanced software engineering discipline and production codebase familiarity.',
      type: 'Internship',
    },
    {
      year: '2026',
      title: 'NATIONAL & INTERNATIONAL HACKATHON WINS',
      role: 'Lead Developer (Team EAGLE\'S EYE)',
      organization: 'CODEFEST \'26, Velaan AI, Puduvai Youth Fest',
      whatIDid: 'Led technical MVP development under 24-hour non-stop competition deadlines.',
      whatILearned: 'Rapid architecture decision-making, high-stress team delegation, and technical pitching.',
      whatItLedTo: 'Won 2nd Prize at Velaan AI, 3rd Prize at CODEFEST \'26, 3rd Prize at Puduvai Youth Fest, and 1st Prize at 5G Hackathon.',
      type: 'Hackathon',
    },
  ];

  return (
    <section id="chapter-06" className="py-24 md:py-32 bg-white editorial-border-top relative">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        {/* Chapter Header */}
        <div className="max-w-3xl mb-16">
          <span className="text-xs font-mono uppercase tracking-widest text-neutral-500 block mb-3">
            06 / MILESTONES &amp; JOURNEY
          </span>
          <h2 className="text-3xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-neutral-950 leading-[1.05] mb-6">
            &ldquo;Some moments <br className="hidden sm:inline" />
            became milestones.&rdquo;
          </h2>
          <p className="text-base sm:text-lg text-neutral-700 leading-relaxed">
            Every client delivery, internship sprint, patent application, and hackathon win contributed directly to how I write code, architect software, and approach technical problems today.
          </p>
        </div>

        {/* Vertical Journey Timeline with Continuous Scroll Node */}
        <div className="relative pl-6 md:pl-10 border-l-2 border-black/15 space-y-16">
          {journeyTimeline.map((item, idx) => (
            <motion.div
              key={item.title}
              initial={{ opacity: 0, x: -20 }}
              whileInView={{ opacity: 1, x: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay: idx * 0.1 }}
              className="relative group"
            >
              {/* Timeline Node Ring */}
              <div className="absolute -left-[31px] md:-left-[47px] top-1.5 w-5 h-5 rounded-full border-2 border-black bg-white group-hover:bg-black transition-colors flex items-center justify-center">
                <div className="w-1.5 h-1.5 rounded-full bg-black group-hover:bg-white" />
              </div>

              {/* Content Header */}
              <div className="mb-4">
                <div className="flex flex-wrap items-center gap-3 mb-1">
                  <span className="text-xs font-mono font-bold text-neutral-900 px-3 py-1 bg-[#F7F7F5] border border-black/10 rounded">
                    {item.year}
                  </span>
                  <span className="text-xs font-mono uppercase text-neutral-400 font-bold">
                    {item.type}
                  </span>
                </div>

                <h3 className="text-xl sm:text-2xl font-extrabold text-neutral-950">
                  {item.title}
                </h3>
                <p className="text-sm font-semibold text-neutral-600">
                  {item.role} <span className="text-neutral-400">•</span> {item.organization}
                </p>
              </div>

              {/* Story Narrative Triad: WHAT I DID → WHAT I LEARNED → WHAT IT LED TO */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-6 bg-[#F7F7F5] rounded-xl border border-black/10 text-xs">
                <div>
                  <span className="font-mono font-bold uppercase text-neutral-400 block mb-1">
                    WHAT I DID
                  </span>
                  <p className="text-neutral-800 leading-relaxed">
                    {item.whatIDid}
                  </p>
                </div>

                <div>
                  <span className="font-mono font-bold uppercase text-neutral-400 block mb-1">
                    WHAT I LEARNED
                  </span>
                  <p className="text-neutral-800 leading-relaxed">
                    {item.whatILearned}
                  </p>
                </div>

                <div>
                  <span className="font-mono font-bold uppercase text-black block mb-1">
                    WHAT IT LED TO
                  </span>
                  <p className="text-neutral-950 font-semibold leading-relaxed">
                    {item.whatItLedTo}
                  </p>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
