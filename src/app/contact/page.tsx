import React from 'react';
import { serverDataService } from '@/lib/services/serverDataService';
import { ContactClient, EmailJsPublicConfig } from '@/components/contact/ContactClient';

export const dynamic = 'force-dynamic';

function readEmailJsRuntimeConfig(): EmailJsPublicConfig {
  const serviceId = (
    process.env.NEXT_PUBLIC_EMAILJS_SERVICE_ID ||
    process.env.EMAILJS_SERVICE_ID ||
    ''
  ).trim();
  const templateId = (
    process.env.NEXT_PUBLIC_EMAILJS_TEMPLATE_ID ||
    process.env.EMAILJS_TEMPLATE_ID ||
    ''
  ).trim();
  const publicKey = (
    process.env.NEXT_PUBLIC_EMAILJS_PUBLIC_KEY ||
    process.env.EMAILJS_PUBLIC_KEY ||
    ''
  ).trim();

  const missing: string[] = [];
  if (!serviceId) missing.push('NEXT_PUBLIC_EMAILJS_SERVICE_ID');
  if (!templateId) missing.push('NEXT_PUBLIC_EMAILJS_TEMPLATE_ID');
  if (!publicKey) missing.push('NEXT_PUBLIC_EMAILJS_PUBLIC_KEY');

  if (missing.length > 0) {
    console.warn(`[Contact SSR] Missing EmailJS env variables: ${missing.join(', ')}`);
  }

  return { serviceId, templateId, publicKey };
}

export default async function ContactPage() {
  const profile = await serverDataService.getProfile();
  const emailConfig = readEmailJsRuntimeConfig();

  return <ContactClient initialProfile={profile} emailConfig={emailConfig} />;
}
