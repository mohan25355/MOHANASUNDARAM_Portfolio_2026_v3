'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { Profile } from '@/types';

interface CredibilityStripProps {
  profile: Profile;
}

export const CredibilityStrip: React.FC<CredibilityStripProps> = ({ profile }) => {
  const stats = [
    {
      value: profile.clientProjectsCount || '10+',
      label: 'Client Projects',
      detail: 'Delivered web & mobile solutions',
    },
    {
      value: profile.hackathonWinsCount || '5+',
      label: 'Hackathon Wins',
      detail: 'National & international awards',
    },
    {
      value: profile.patentsCount || '1',
      label: 'Patent Publication',
      detail: 'Indian Patent 202541061145 A',
    },
    {
      value: profile.yearsBuildingCount || '3+',
      label: 'Years Building',
      detail: 'Freelance & engineering projects',
    },
  ];

  return (
    <section className="py-16 bg-white editorial-border-top editorial-border-bottom">
      <div className="max-w-7xl mx-auto px-6 md:px-12">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-8 divide-y lg:divide-y-0 lg:divide-x divide-black/10">
          {stats.map((stat, idx) => (
            <motion.div
              key={stat.label}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.4, delay: idx * 0.1 }}
              className={`flex flex-col items-start ${idx > 0 ? 'pt-6 lg:pt-0 lg:pl-8' : ''}`}
            >
              <span className="text-4xl sm:text-5xl md:text-6xl font-extrabold tracking-tight text-neutral-950 leading-none mb-2 font-mono">
                {stat.value}
              </span>
              <span className="text-sm font-semibold tracking-wide text-neutral-900 uppercase">
                {stat.label}
              </span>
              <span className="text-xs text-neutral-500 mt-1">
                {stat.detail}
              </span>
            </motion.div>
          ))}
        </div>
      </div>
    </section>
  );
};
