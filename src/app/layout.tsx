import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';
import { getSiteUrl } from '@/lib/seo/siteUrl';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-mono',
  display: 'swap',
});

const siteUrl = getSiteUrl();

export const metadata: Metadata = {
  metadataBase: new URL(siteUrl),
  title: {
    default: 'Mohanasundaram B — Software Engineer, AI & Full-Stack Developer',
    template: '%s | Mohanasundaram B',
  },
  description:
    'Official portfolio of Mohanasundaram B — Software Engineer, AI Developer, and Full-Stack Developer from Tamil Nadu, India. Projects in computer vision, web engineering, Indian Patent Application 202541061145 A, and Registered Design 466085-001.',
  keywords: [
    'Mohanasundaram',
    'Mohanasundaram B',
    'Mohanasundaram Software Engineer',
    'Mohanasundaram AI Developer',
    'Mohanasundaram Full Stack Developer',
    'Mohanasundaram Portfolio',
    'Mohanasundaram Projects',
    'Mohanasundaram Patents',
    'EcoVision AI',
    'Mailam Engineering College',
  ],
  authors: [{ name: 'Mohanasundaram B', url: siteUrl }],
  creator: 'Mohanasundaram B',
  alternates: {
    canonical: '/',
  },
  openGraph: {
    type: 'website',
    locale: 'en_US',
    url: siteUrl,
    siteName: 'Mohanasundaram B Portfolio',
    title: 'Mohanasundaram B — Software Engineer, AI & Full-Stack Developer',
    description:
      'Portfolio of Mohanasundaram B showcasing full-stack web applications, AI & computer vision systems, hackathon awards, and registered intellectual property.',
    images: [
      {
        url: `${siteUrl}/images/profile-photo.jpg`,
        width: 800,
        height: 800,
        alt: 'Mohanasundaram B portrait photo',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Mohanasundaram B — Software Engineer, AI & Full-Stack Developer',
    description:
      'Full-stack web applications, CNN computer vision projects, national hackathon awards, and published patent application by Mohanasundaram B.',
    images: [`${siteUrl}/images/profile-photo.jpg`],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      'max-video-preview': -1,
      'max-image-preview': 'large',
      'max-snippet': -1,
    },
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${inter.variable} ${jetbrainsMono.variable} scroll-smooth`}>
      <body className="bg-white text-neutral-900 antialiased min-h-screen">
        {children}
      </body>
    </html>
  );
}
