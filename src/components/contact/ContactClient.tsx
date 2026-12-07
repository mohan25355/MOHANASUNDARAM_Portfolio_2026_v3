'use client';

import React, { useState, useEffect, useRef } from 'react';
import emailjs from '@emailjs/browser';
import { Navbar } from '@/components/navigation/Navbar';
import { Footer } from '@/components/navigation/Footer';
import {
  Mail,
  Phone,
  MessageCircle,
  Linkedin,
  Github,
  Instagram,
  Send,
  CheckCircle2,
  AlertCircle,
  ArrowUpRight,
} from 'lucide-react';
import { dataService } from '@/lib/services/dataService';
import { INITIAL_PROFILE } from '@/lib/data/seedData';
import { Profile } from '@/types';

export interface EmailJsPublicConfig {
  serviceId: string;
  templateId: string;
  publicKey: string;
}

interface ContactClientProps {
  initialProfile: Profile;
  emailConfig: EmailJsPublicConfig;
}

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const SUBMISSION_COOLDOWN_MS = 30000;

function stripControlChars(input: string): string {
  return input.replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, '');
}

type FormStatus = 'idle' | 'sending' | 'success' | 'error';

export const ContactClient: React.FC<ContactClientProps> = ({
  initialProfile,
  emailConfig,
}) => {
  const [profile, setProfile] = useState<Profile>(initialProfile);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [honeypot, setHoneypot] = useState('');
  const [status, setStatus] = useState<FormStatus>('idle');
  const [validationError, setValidationError] = useState('');
  const [deliveryError, setDeliveryError] = useState('');
  const submittingRef = useRef(false);
  const lastSubmittedAtRef = useRef<number>(0);

  const serviceId = (
    emailConfig.serviceId ||
    process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID ||
    ''
  ).trim();
  const templateId = (
    emailConfig.templateId ||
    process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID ||
    ''
  ).trim();
  const publicKey = (
    emailConfig.publicKey ||
    process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY ||
    ''
  ).trim();

  useEffect(() => {
    if (publicKey) {
      emailjs.init({ publicKey });
    }
  }, [publicKey]);

  useEffect(() => {
    async function loadProfile() {
      const p = await dataService.getProfile();
      if (p) setProfile(p);
    }
    loadProfile();
  }, []);

  const contact = profile?.contact || INITIAL_PROFILE.contact;
  const whatsappMsg = encodeURIComponent(
    'Hi Mohanasundaram, I came across your portfolio and would like to connect with you.'
  );
  const whatsappUrl = `https://wa.me/${contact.whatsapp}?text=${whatsappMsg}`;

  const validate = (): string | null => {
    const trimmedName = stripControlChars(name).trim();
    const trimmedEmail = stripControlChars(email).trim();
    const trimmedSubject = stripControlChars(subject).trim();
    const trimmedMessage = stripControlChars(message).trim();

    if (trimmedName.length < 2) return 'Name must be at least 2 characters.';
    if (trimmedName.length > 80) return 'Name must be 80 characters or fewer.';
    if (!trimmedEmail || trimmedEmail.length > 254 || !EMAIL_REGEX.test(trimmedEmail)) {
      return 'Please enter a valid email address.';
    }
    if (trimmedSubject.length < 2) return 'Subject must be at least 2 characters.';
    if (trimmedSubject.length > 150) return 'Subject must be 150 characters or fewer.';
    if (trimmedMessage.length < 10) return 'Message must be at least 10 characters.';
    if (trimmedMessage.length > 5000) return 'Message must be 5000 characters or fewer.';
    return null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (honeypot.length > 0) {
      setStatus('success');
      return;
    }

    if (submittingRef.current || status === 'sending') return;

    setValidationError('');
    setDeliveryError('');

    const now = Date.now();
    if (lastSubmittedAtRef.current > 0 && now - lastSubmittedAtRef.current < SUBMISSION_COOLDOWN_MS) {
      const waitSec = Math.ceil((SUBMISSION_COOLDOWN_MS - (now - lastSubmittedAtRef.current)) / 1000);
      setValidationError(`Please wait ${waitSec}s before sending another message.`);
      return;
    }

    const err = validate();
    if (err) {
      setValidationError(err);
      return;
    }

    if (!serviceId || !templateId || !publicKey) {
      const missing: string[] = [];
      if (!serviceId) missing.push('NEXT_PUBLIC_EMAILJS_SERVICE_ID');
      if (!templateId) missing.push('NEXT_PUBLIC_EMAILJS_TEMPLATE_ID');
      if (!publicKey) missing.push('NEXT_PUBLIC_EMAILJS_PUBLIC_KEY');
      setStatus('error');
      setDeliveryError(
        `Email delivery service is not configured (${missing.join(', ')} missing). Please email ${contact.email} directly.`
      );
      return;
    }

    submittingRef.current = true;
    setStatus('sending');

    const cleanName = stripControlChars(name).trim();
    const cleanEmail = stripControlChars(email).trim();
    const cleanSubject = stripControlChars(subject).trim();
    const cleanMessage = stripControlChars(message).trim();

    const templateParams = {
      name: cleanName,
      email: cleanEmail,
      subject: cleanSubject,
      message: cleanMessage,
      reply_to: cleanEmail,
      to_email: 'mohanasundaram25355@gmail.com',
    };

    try {
      // Never report success if EmailJS fails; persist to MongoDB best-effort in parallel
      const dbPromise = fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: cleanName,
          email: cleanEmail,
          subject: cleanSubject,
          message: cleanMessage,
          website: honeypot,
        }),
      }).catch(() => null);

      const emailResult = await emailjs.send(serviceId, templateId, templateParams, {
        publicKey,
      });

      await dbPromise;

      if (emailResult && emailResult.status >= 200 && emailResult.status < 300) {
        lastSubmittedAtRef.current = Date.now();
        setStatus('success');
        setName('');
        setEmail('');
        setSubject('');
        setMessage('');
      } else {
        setStatus('error');
        setDeliveryError(
          `Your message could not be delivered right now. Please try again or email ${contact.email} directly.`
        );
      }
    } catch (error: any) {
      setStatus('error');
      const errStatus = typeof error?.status === 'number' ? error.status : 0;
      if (errStatus === 429) {
        setDeliveryError('Too many messages sent recently. Please wait a minute before trying again.');
      } else if (errStatus === 400 || errStatus === 401 || errStatus === 403 || errStatus === 404) {
        setDeliveryError(
          `Email delivery rejected by provider (HTTP ${errStatus}). Please verify EmailJS template/service configuration or email ${contact.email} directly.`
        );
      } else {
        setDeliveryError(
          `Your message could not be delivered via email right now. Please try again or email ${contact.email} directly.`
        );
      }
    } finally {
      submittingRef.current = false;
    }
  };

  const handleTryAgain = () => {
    setStatus('idle');
    setValidationError('');
    setDeliveryError('');
  };

  return (
    <div className="min-h-screen bg-white text-neutral-900">
      <Navbar resumeUrl={profile?.resumeUrl} />

      <main className="pt-32 pb-24 max-w-7xl mx-auto px-6 md:px-12">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16">
          {/* Left — Info & Centralized Contact Details */}
          <div className="lg:col-span-5 flex flex-col justify-between space-y-10">
            <div>
              <span className="text-xs font-mono uppercase tracking-widest text-neutral-500 block mb-3">
                GET IN TOUCH
              </span>
              <h1 className="text-4xl sm:text-6xl font-extrabold tracking-tight text-neutral-950 mb-6">
                Let&apos;s Build Something Meaningful.
              </h1>
              <p className="text-base text-neutral-600 leading-relaxed mb-8">
                Open for software engineering internships, freelance project inquiries, research collaborations, or technology discussions.
              </p>
            </div>

            {/* DIRECT CONTACT SECTION */}
            <div className="space-y-6 pt-8 border-t border-black/10">
              <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-neutral-400">
                CONTACT DIRECTLY
              </h3>

              <div className="space-y-4">
                {/* EMAIL ACTION */}
                <a
                  href={`mailto:${contact.email}`}
                  aria-label="Email Mohanasundaram B"
                  className="group flex items-center justify-between p-4 rounded-lg border border-black/10 bg-[#F7F7F5] hover:border-black hover:bg-neutral-50 transition-all duration-200"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-9 h-9 rounded-full border border-black/10 bg-white flex items-center justify-center text-neutral-900 shrink-0">
                      <Mail className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider block">
                        EMAIL
                      </span>
                      <span className="text-sm font-semibold text-neutral-950 block truncate [overflow-wrap:anywhere] group-hover:translate-x-0.5 transition-transform">
                        {contact.email}
                      </span>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-neutral-400 group-hover:text-black group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0 ml-2" />
                </a>

                {/* PHONE ACTION */}
                <a
                  href={`tel:${contact.phone}`}
                  aria-label="Call Mohanasundaram B"
                  className="group flex items-center justify-between p-4 rounded-lg border border-black/10 bg-[#F7F7F5] hover:border-black hover:bg-neutral-50 transition-all duration-200"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-9 h-9 rounded-full border border-black/10 bg-white flex items-center justify-center text-neutral-900 shrink-0">
                      <Phone className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider block">
                        PHONE
                      </span>
                      <span className="text-sm font-semibold text-neutral-950 block group-hover:translate-x-0.5 transition-transform">
                        {contact.phoneDisplay}
                      </span>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-neutral-400 group-hover:text-black group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0 ml-2" />
                </a>

                {/* WHATSAPP ACTION */}
                <a
                  href={whatsappUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Contact Mohanasundaram B on WhatsApp"
                  className="group flex items-center justify-between p-4 rounded-lg border border-black/10 bg-[#F7F7F5] hover:border-black hover:bg-neutral-50 transition-all duration-200"
                >
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-9 h-9 rounded-full border border-black/10 bg-white flex items-center justify-center text-neutral-900 shrink-0">
                      <MessageCircle className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <span className="text-[10px] font-mono text-neutral-500 uppercase tracking-wider block">
                        WHATSAPP
                      </span>
                      <span className="text-sm font-semibold text-neutral-950 block group-hover:translate-x-0.5 transition-transform">
                        Start a Conversation ({contact.phoneDisplay})
                      </span>
                    </div>
                  </div>
                  <ArrowUpRight className="w-4 h-4 text-neutral-400 group-hover:text-black group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0 ml-2" />
                </a>
              </div>
            </div>

            {/* FIND ME ONLINE SECTION */}
            <div className="pt-6 border-t border-black/10">
              <h3 className="text-xs font-mono font-bold uppercase tracking-widest text-neutral-400 mb-4">
                FIND ME ONLINE
              </h3>
              <div className="grid grid-cols-3 gap-3">
                <a
                  href={contact.socials.linkedin}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Visit Mohanasundaram B on LinkedIn"
                  className="group p-3.5 rounded-lg border border-black/10 bg-[#F7F7F5] hover:border-black hover:bg-neutral-50 transition-all duration-200 flex flex-col justify-between items-start"
                >
                  <Linkedin className="w-4 h-4 text-neutral-700 group-hover:text-black mb-3" />
                  <div className="w-full flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-neutral-950">LinkedIn</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-neutral-400 group-hover:text-black group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </div>
                </a>

                <a
                  href={contact.socials.github}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Visit Mohanasundaram B on GitHub"
                  className="group p-3.5 rounded-lg border border-black/10 bg-[#F7F7F5] hover:border-black hover:bg-neutral-50 transition-all duration-200 flex flex-col justify-between items-start"
                >
                  <Github className="w-4 h-4 text-neutral-700 group-hover:text-black mb-3" />
                  <div className="w-full flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-neutral-950">GitHub</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-neutral-400 group-hover:text-black group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </div>
                </a>

                <a
                  href={contact.socials.instagram}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label="Visit Mohanasundaram B on Instagram"
                  className="group p-3.5 rounded-lg border border-black/10 bg-[#F7F7F5] hover:border-black hover:bg-neutral-50 transition-all duration-200 flex flex-col justify-between items-start"
                >
                  <Instagram className="w-4 h-4 text-neutral-700 group-hover:text-black mb-3" />
                  <div className="w-full flex items-center justify-between">
                    <span className="text-xs font-mono font-bold text-neutral-950">Instagram</span>
                    <ArrowUpRight className="w-3.5 h-3.5 text-neutral-400 group-hover:text-black group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
                  </div>
                </a>
              </div>
            </div>
          </div>

          {/* Right — Form */}
          <div className="lg:col-span-7 bg-[#F7F7F5] p-8 md:p-12 rounded-xl border border-black/10 shadow-2xs">
            {status === 'success' ? (
              /* ── SUCCESS STATE ── */
              <div role="status" aria-live="polite" className="py-12 flex flex-col items-center text-center">
                <div className="w-16 h-16 rounded-full bg-emerald-100 border border-emerald-300 flex items-center justify-center mb-4 text-emerald-700">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="text-2xl font-bold text-neutral-950 mb-2">Message Sent!</h3>
                <p className="text-sm text-neutral-600 max-w-sm mb-6">
                  Your message has been delivered to my inbox. I&apos;ll get back to you as soon as possible.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setStatus('idle');
                    setValidationError('');
                    setDeliveryError('');
                  }}
                  className="px-6 py-2.5 bg-black text-white rounded-md text-xs font-mono font-semibold uppercase focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2"
                >
                  Send Another Message
                </button>
              </div>
            ) : (
              /* ── FORM STATE ── */
              <form onSubmit={handleSubmit} className="space-y-6" noValidate>
                <h3 className="text-xl font-bold text-neutral-950 mb-6">Send a Direct Message</h3>

                {/* Honeypot — hidden from users, filled by bots */}
                <input
                  type="text"
                  name="website"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                  aria-hidden="true"
                  style={{ display: 'none' }}
                />

                {/* Validation / Error Banner */}
                {(validationError || status === 'error') && (
                  <div
                    role="alert"
                    aria-live="assertive"
                    className="p-3.5 bg-red-50 border border-red-200 text-red-700 text-xs rounded-md flex items-start gap-2.5"
                  >
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-semibold">
                        {validationError ? 'Please fix the following:' : 'Failed to Send'}
                      </p>
                      <p className="mt-0.5">
                        {validationError ||
                          deliveryError ||
                          'Your message could not be delivered. Please try again or email me directly.'}
                      </p>
                      {status === 'error' && !validationError && (
                        <button
                          type="button"
                          onClick={handleTryAgain}
                          className="mt-1.5 text-red-700 underline font-semibold focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-red-600 rounded"
                        >
                          Try Again
                        </button>
                      )}
                    </div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
                  <div>
                    <label htmlFor="contact-name" className="block text-xs font-mono font-semibold text-neutral-700 uppercase mb-2">
                      Your Name *
                    </label>
                    <input
                      id="contact-name"
                      name="name"
                      type="text"
                      value={name}
                      onChange={(e) => { setName(e.target.value); setValidationError(''); setDeliveryError(''); }}
                      required
                      aria-invalid={Boolean(validationError && name.trim().length < 2)}
                      placeholder="e.g. Alex Morgan"
                      maxLength={80}
                      disabled={status === 'sending'}
                      className="w-full px-4 py-3 bg-white border border-black/15 rounded-md text-sm text-neutral-900 focus:outline-none focus:border-black focus:ring-2 focus:ring-black/10 disabled:opacity-60"
                    />
                  </div>

                  <div>
                    <label htmlFor="contact-email" className="block text-xs font-mono font-semibold text-neutral-700 uppercase mb-2">
                      Your Email *
                    </label>
                    <input
                      id="contact-email"
                      name="email"
                      type="email"
                      value={email}
                      onChange={(e) => { setEmail(e.target.value); setValidationError(''); setDeliveryError(''); }}
                      required
                      aria-invalid={Boolean(validationError && !EMAIL_REGEX.test(email.trim()))}
                      placeholder="alex@company.com"
                      maxLength={254}
                      disabled={status === 'sending'}
                      className="w-full px-4 py-3 bg-white border border-black/15 rounded-md text-sm text-neutral-900 focus:outline-none focus:border-black focus:ring-2 focus:ring-black/10 disabled:opacity-60"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="contact-subject" className="block text-xs font-mono font-semibold text-neutral-700 uppercase mb-2">
                    Subject *
                  </label>
                  <input
                    id="contact-subject"
                    name="subject"
                    type="text"
                    value={subject}
                    onChange={(e) => { setSubject(e.target.value); setValidationError(''); setDeliveryError(''); }}
                    required
                    aria-invalid={Boolean(validationError && subject.trim().length < 2)}
                    placeholder="Project Inquiry / Opportunity"
                    maxLength={150}
                    disabled={status === 'sending'}
                    className="w-full px-4 py-3 bg-white border border-black/15 rounded-md text-sm text-neutral-900 focus:outline-none focus:border-black focus:ring-2 focus:ring-black/10 disabled:opacity-60"
                  />
                </div>

                <div>
                  <label htmlFor="contact-message" className="block text-xs font-mono font-semibold text-neutral-700 uppercase mb-2">
                    Message *
                  </label>
                  <textarea
                    id="contact-message"
                    name="message"
                    rows={5}
                    value={message}
                    onChange={(e) => { setMessage(e.target.value); setValidationError(''); setDeliveryError(''); }}
                    required
                    aria-invalid={Boolean(validationError && message.trim().length < 10)}
                    placeholder="Describe your project, role opportunity, or collaboration idea..."
                    maxLength={5000}
                    disabled={status === 'sending'}
                    className="w-full px-4 py-3 bg-white border border-black/15 rounded-md text-sm text-neutral-900 focus:outline-none focus:border-black focus:ring-2 focus:ring-black/10 disabled:opacity-60"
                  />
                  <p className="text-[10px] font-mono text-neutral-400 text-right mt-1">
                    {message.length}/5000
                  </p>
                </div>

                <button
                  type="submit"
                  disabled={status === 'sending'}
                  className="w-full py-4 bg-black text-white font-mono text-xs font-semibold uppercase tracking-wider rounded-md hover:bg-neutral-800 transition-colors flex items-center justify-center gap-2 disabled:opacity-70 disabled:cursor-not-allowed focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-black focus-visible:ring-offset-2"
                >
                  {status === 'sending' ? (
                    <>
                      <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                      </svg>
                      <span>Sending Message...</span>
                    </>
                  ) : (
                    <>
                      <span>Send Message</span>
                      <Send className="w-4 h-4" />
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      </main>

      <Footer profile={profile} resumeUrl={profile?.resumeUrl} />
    </div>
  );
};
