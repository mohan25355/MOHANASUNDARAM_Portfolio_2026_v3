'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence, useReducedMotion } from 'framer-motion';
import { Menu, X, ArrowDownRight, FileText } from 'lucide-react';

interface NavbarProps {
  resumeUrl?: string;
}

export const Navbar: React.FC<NavbarProps> = ({
  resumeUrl = '/documents/Mohanasundaram_B_Resume.pdf',
}) => {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const pathname = usePathname();
  const prefersReducedMotion = useReducedMotion();

  useEffect(() => {
    const handleScroll = () => {
      const next = window.scrollY > 20;
      setIsScrolled((prev) => (prev === next ? prev : next));
    };
    handleScroll();
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [mobileMenuOpen]);

  const navLinks = [
    { name: 'Home', href: '/' },
    { name: 'Projects', href: '/projects' },
    { name: 'Certificates', href: '/achievements' },
    { name: 'About', href: '/about' },
    { name: 'Contact', href: '/contact' },
  ];

  return (
    <>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-[60] focus:px-4 focus:py-2 focus:bg-black focus:text-white focus:rounded-md focus:text-xs focus:font-mono focus:font-bold focus:outline-none focus:ring-2 focus:ring-black focus:ring-offset-2"
      >
        Skip to main content
      </a>

      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          isScrolled
            ? 'nav-blur-white editorial-border-bottom py-3 shadow-sm'
            : 'bg-white/90 backdrop-blur-sm py-4 sm:py-5 border-b border-transparent'
        }`}
      >
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-12 flex items-center justify-between gap-3">
          {/* Logo Monogram */}
          <Link
            href="/"
            className="group flex items-center gap-2.5 sm:gap-3 min-w-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2 rounded-md"
          >
            <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-full border border-black/15 bg-black text-white flex items-center justify-center font-mono font-bold text-xs sm:text-sm tracking-wider transition-transform duration-300 group-hover:scale-105 shrink-0">
              MB
            </div>
            <div className="flex flex-col min-w-0">
              <span className="text-xs sm:text-sm font-semibold tracking-tight text-neutral-900 leading-none truncate">
                MOHANASUNDARAM B
              </span>
              <span className="text-[10px] font-mono text-neutral-600 tracking-wider uppercase mt-1 truncate">
                ENGINEER &amp; BUILDER
              </span>
            </div>
          </Link>

          {/* Desktop & Tablet Navigation Links */}
          <nav aria-label="Main navigation" className="hidden md:flex items-center md:gap-5 lg:gap-8">
            {navLinks.map((link) => {
              const isActive =
                pathname === link.href ||
                (link.href !== '/' && pathname?.startsWith(`${link.href}/`));
              return (
                <Link
                  key={link.name}
                  href={link.href}
                  aria-current={isActive ? 'page' : undefined}
                  className={`relative text-sm font-medium transition-colors duration-200 py-1.5 whitespace-nowrap focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black rounded ${
                    isActive
                      ? 'text-neutral-950 font-semibold'
                      : 'text-neutral-600 hover:text-neutral-950'
                  }`}
                >
                  {link.name}
                  {isActive && (
                    <motion.div
                      layoutId={prefersReducedMotion ? undefined : 'nav-indicator'}
                      className="absolute bottom-0 left-0 right-0 h-[2px] bg-black rounded-full"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Action Button: Resume */}
          <div className="hidden md:flex items-center gap-4 shrink-0">
            <a
              href={resumeUrl}
              download
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-3.5 lg:px-4 py-2 min-h-[40px] text-xs font-mono font-semibold tracking-wide uppercase border border-black/15 rounded-md text-neutral-900 bg-white hover:bg-black hover:text-white transition-all duration-200 shadow-sm group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2"
            >
              <FileText className="w-3.5 h-3.5" />
              <span>Resume</span>
              <span aria-hidden="true" className="transition-transform duration-200 group-hover:translate-y-0.5">↓</span>
            </a>
          </div>

          {/* Mobile Menu Toggle Button */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            className="md:hidden w-11 h-11 rounded-full border border-black/15 flex items-center justify-center text-neutral-900 bg-white hover:bg-neutral-100 transition-colors shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black"
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileMenuOpen}
            aria-controls="mobile-nav-drawer"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Editorial Overlay Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            id="mobile-nav-drawer"
            role="dialog"
            aria-modal="true"
            aria-label="Mobile navigation"
            initial={prefersReducedMotion ? false : { opacity: 0, y: -16 }}
            animate={{ opacity: 1, y: 0 }}
            exit={prefersReducedMotion ? undefined : { opacity: 0, y: -16 }}
            transition={{ duration: 0.2, ease: 'easeInOut' }}
            className="fixed inset-0 z-40 bg-white/[0.98] backdrop-blur-md pt-24 px-6 sm:px-8 pb-10 flex flex-col justify-between md:hidden overflow-y-auto"
          >
            <nav aria-label="Mobile navigation links" className="flex flex-col gap-4">
              <span className="text-xs font-mono uppercase tracking-widest text-neutral-600 border-b border-black/10 pb-2">
                Navigation
              </span>
              {navLinks.map((link) => (
                <Link
                  key={link.name}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between text-xl sm:text-2xl font-bold text-neutral-900 py-2.5 min-h-[44px] border-b border-black/5 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black rounded"
                >
                  <span>{link.name}</span>
                  <ArrowDownRight className="w-5 h-5 text-neutral-500" />
                </Link>
              ))}
            </nav>

            <div className="flex flex-col gap-4 pt-6 border-t border-black/10">
              <a
                href={resumeUrl}
                download
                target="_blank"
                rel="noopener noreferrer"
                className="w-full min-h-[44px] flex items-center justify-center gap-2 py-3.5 px-4 bg-black text-white rounded-lg font-mono text-sm font-medium uppercase tracking-wider"
              >
                <FileText className="w-4 h-4" />
                <span>Download Resume ↓</span>
              </a>
              <p className="text-center text-xs text-neutral-600 font-mono">
                © {new Date().getFullYear()} MOHANASUNDARAM B
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
