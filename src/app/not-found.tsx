import React from 'react';
import Link from 'next/link';
import { Metadata } from 'next';
import { ArrowLeft, Compass } from 'lucide-react';

export const metadata: Metadata = {
  title: 'Page Not Found (404)',
  description: 'The requested page could not be found on Mohanasundaram B portfolio.',
  robots: {
    index: false,
    follow: true,
  },
};

export default function NotFoundPage() {
  return (
    <main id="main-content" className="min-h-screen bg-white text-neutral-900 flex items-center justify-center px-6 py-24">
      <div className="max-w-xl w-full text-center space-y-6">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-neutral-100 border border-black/10 text-xs font-mono uppercase text-neutral-700">
          <Compass className="w-3.5 h-3.5" />
          <span>404 / Route Not Found</span>
        </div>

        <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-neutral-950">
          This page does not exist.
        </h1>

        <p className="text-sm sm:text-base text-neutral-600 leading-relaxed">
          The project, achievement, or page you requested may have moved or been unpublished. Explore the verified sections below.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-5 py-3 bg-black text-white text-xs font-mono font-bold uppercase rounded-lg hover:bg-neutral-800 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back Home</span>
          </Link>
          <Link
            href="/projects"
            className="px-4 py-3 border border-black/15 text-neutral-900 text-xs font-mono font-semibold uppercase rounded-lg hover:bg-neutral-50 transition-colors"
          >
            Projects
          </Link>
          <Link
            href="/achievements"
            className="px-4 py-3 border border-black/15 text-neutral-900 text-xs font-mono font-semibold uppercase rounded-lg hover:bg-neutral-50 transition-colors"
          >
            Achievements &amp; IP
          </Link>
          <Link
            href="/about"
            className="px-4 py-3 border border-black/15 text-neutral-900 text-xs font-mono font-semibold uppercase rounded-lg hover:bg-neutral-50 transition-colors"
          >
            About
          </Link>
          <Link
            href="/contact"
            className="px-4 py-3 border border-black/15 text-neutral-900 text-xs font-mono font-semibold uppercase rounded-lg hover:bg-neutral-50 transition-colors"
          >
            Contact
          </Link>
        </div>
      </div>
    </main>
  );
}
