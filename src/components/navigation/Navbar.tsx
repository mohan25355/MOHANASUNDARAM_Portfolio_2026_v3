'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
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

  useEffect(() => {
    const handleScroll = () => {
      if (window.scrollY > 20) {
        setIsScrolled(true);
      } else {
        setIsScrolled(false);
      }
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const navLinks = [
    { name: 'Home', href: '/' },
    { name: 'Projects', href: '/projects' },
    { name: 'Certificates', href: '/achievements' },
    { name: 'About', href: '/about' },
    { name: 'Contact', href: '/contact' },
  ];

  return (
    <>
      <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-300 ${
          isScrolled
            ? 'nav-blur-white editorial-border-bottom py-3 shadow-xs'
            : 'bg-transparent py-5'
        }`}
      >
        <div className="max-w-7xl mx-auto px-6 md:px-12 flex items-center justify-between">
          {/* Logo Monogram */}
          <Link
            href="/"
            className="group flex items-center gap-3 focus:outline-hidden"
          >
            <div className="w-10 h-10 rounded-full border border-black/15 bg-black text-white flex items-center justify-center font-mono font-bold text-sm tracking-wider transition-transform duration-300 group-hover:scale-105">
              MB
            </div>
            <div className="flex flex-col">
              <span className="text-sm font-semibold tracking-tight text-neutral-900 leading-none">
                MOHANASUNDARAM B
              </span>
              <span className="text-[10px] font-mono text-neutral-500 tracking-wider uppercase mt-1">
                ENGINEER & BUILDER
              </span>
            </div>
          </Link>

          {/* Desktop Navigation Links */}
          <nav className="hidden md:flex items-center gap-8">
            {navLinks.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.name}
                  href={link.href}
                  className={`relative text-sm font-medium transition-colors duration-200 py-1 ${
                    isActive
                      ? 'text-neutral-950 font-semibold'
                      : 'text-neutral-600 hover:text-neutral-950'
                  }`}
                >
                  {link.name}
                  {isActive && (
                    <motion.div
                      layoutId="nav-indicator"
                      className="absolute bottom-0 left-0 right-0 h-[2px] bg-black rounded-full"
                      transition={{ type: 'spring', stiffness: 380, damping: 30 }}
                    />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Action Button: Resume */}
          <div className="hidden md:flex items-center gap-4">
            <a
              href={resumeUrl}
              download
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-mono font-semibold tracking-wide uppercase border border-black/15 rounded-md text-neutral-900 bg-white hover:bg-black hover:text-white transition-all duration-200 shadow-2xs group"
            >
              <FileText className="w-3.5 h-3.5" />
              Resume <span className="transition-transform duration-200 group-hover:translate-y-0.5">↓</span>
            </a>
          </div>

          {/* Mobile Menu Toggle Button */}
          <button
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            className="md:hidden w-10 h-10 rounded-full border border-black/15 flex items-center justify-center text-neutral-900 bg-white hover:bg-neutral-100 transition-colors"
            aria-label="Toggle menu"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </header>

      {/* Mobile Editorial Overlay Menu */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.25, ease: 'easeInOut' }}
            className="fixed inset-0 z-40 bg-white/98 backdrop-blur-md pt-24 px-8 pb-12 flex flex-col justify-between md:hidden"
          >
            <div className="flex flex-col gap-6">
              <span className="text-xs font-mono uppercase tracking-widest text-neutral-400 border-b border-black/10 pb-2">
                Navigation
              </span>
              {navLinks.map((link) => (
                <Link
                  key={link.name}
                  href={link.href}
                  onClick={() => setMobileMenuOpen(false)}
                  className="flex items-center justify-between text-2xl font-bold text-neutral-900 py-2 border-b border-black/5"
                >
                  <span>{link.name}</span>
                  <ArrowDownRight className="w-5 h-5 text-neutral-400" />
                </Link>
              ))}
            </div>

            <div className="flex flex-col gap-4 pt-6 border-t border-black/10">
              <a
                href={resumeUrl}
                download
                target="_blank"
                rel="noopener noreferrer"
                className="w-full flex items-center justify-center gap-2 py-3.5 px-4 bg-black text-white rounded-lg font-mono text-sm font-medium uppercase tracking-wider"
              >
                <FileText className="w-4 h-4" />
                Download Resume ↓
              </a>
              <p className="text-center text-xs text-neutral-500 font-mono">
                © {new Date().getFullYear()} MOHANASUNDARAM B
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
};
