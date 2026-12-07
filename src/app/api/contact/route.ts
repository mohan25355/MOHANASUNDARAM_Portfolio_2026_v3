import crypto from 'crypto';
import { NextResponse } from 'next/server';
import { verifyCsrfOrigin } from '@/lib/auth/csrf';
import { isMongoDbConfigured } from '@/lib/mongodb/client';
import { COLLECTIONS, getReadyCollection } from '@/lib/mongodb/collections';
import { checkLoginRateLimit, recordFailedLoginAttempt } from '@/lib/auth/rateLimit';
import { sanitizeString } from '@/lib/auth/validation';

export const runtime = 'nodejs';

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function POST(request: Request) {
  try {
    if (!verifyCsrfOrigin(request)) {
      return NextResponse.json({ error: 'Invalid request origin.' }, { status: 403 });
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ error: 'Invalid payload.' }, { status: 400 });
    }

    const honeypot = typeof (body as any).website === 'string' ? (body as any).website : '';
    if (honeypot.length > 0) {
      return NextResponse.json({ success: true });
    }

    const name = sanitizeString((body as any).name, 80);
    const email = sanitizeString((body as any).email, 254).toLowerCase();
    const subject = sanitizeString((body as any).subject, 150);
    const message = sanitizeString((body as any).message, 5000);

    if (name.length < 2 || !EMAIL_REGEX.test(email) || !subject || message.length < 10) {
      return NextResponse.json({ error: 'Please provide valid contact details.' }, { status: 400 });
    }

    if (!isMongoDbConfigured()) {
      return NextResponse.json({ success: true, stored: false });
    }

    const rl = await checkLoginRateLimit(request, '', 'public-contact');
    if (!rl.allowed && !rl.unavailable) {
      return NextResponse.json(
        { error: 'Too many requests. Please try again later.' },
        { status: 429 }
      );
    }

    await recordFailedLoginAttempt(request, '', 'public-contact').catch(() => {});

    const col = await getReadyCollection(COLLECTIONS.CONTACT_MESSAGES);
    const id = `msg-${crypto.randomBytes(8).toString('hex')}`;
    await col.insertOne({
      id,
      name,
      email,
      subject,
      message,
      createdAt: new Date().toISOString(),
      read: false,
    });

    return NextResponse.json({ success: true, stored: true, id }, { status: 201 });
  } catch (err) {
    console.error('[Public Contact API Error]:', err instanceof Error ? err.name : 'UnknownError');
    return NextResponse.json({ error: 'Failed to store contact message.' }, { status: 500 });
  }
}
