import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';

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

export const metadata: Metadata = {
  metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'https://mohanasundaram.site'),
  title: {
    default: 'MOHANASUNDARAM B — Computer Science Engineer & Product Builder',
    template: '%s | MOHANASUNDARAM B',
  },
  description:
    'Official personal portfolio and identity platform of Mohanasundaram B. B.E. CSE Student at Mailam Engineering College, Full-Stack Developer, AI/ML explorer, and Patent Author.',
  keywords: [
    'Mohanasundaram B',
    'Mohanasundaram',
    'Computer Science Engineer',
    'Mailam Engineering College',
    'Full Stack Developer',
    'AI ML Explorer',
    'EcoVision AI',
    'Tamil Nadu Developer',
  ],
  authors: [{ name: 'Mohanasundaram B' }],
  creator: 'Mohanasundaram B',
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
