import { revalidatePath } from 'next/cache';
import { guardAdminApi } from '@/lib/auth/adminApiHelper';
import { noStoreJson } from '@/lib/auth/csrf';
import { adminRtdb, isFirebaseAdminConfigured } from '@/lib/firebase/admin';
import { serverDataService } from '@/lib/services/serverDataService';
import { INITIAL_PROFILE } from '@/lib/data/seedData';
import { isSafeHttpOrRelativeUrl, sanitizeString } from '@/lib/auth/validation';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const guard = await guardAdminApi(request);
  if (!guard.ok) return guard.response;

  const profile = await serverDataService.getProfile();
  return noStoreJson({ success: true, profile });
}

export async function PUT(request: Request) {
  const guard = await guardAdminApi(request);
  if (!guard.ok) return guard.response;

  try {
    if (!adminRtdb || !isFirebaseAdminConfigured()) {
      return noStoreJson(
        { error: 'DATABASE_UNAVAILABLE: Firebase Admin RTDB is not configured.' },
        { status: 503 }
      );
    }

    const body = await request.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return noStoreJson({ error: 'INVALID_PAYLOAD: Expected JSON object.' }, { status: 400 });
    }

    const current = await serverDataService.getProfile();

    const rawContact = (body as any).contact || {};
    const rawSocials = rawContact.socials || {};

    const linkedin = sanitizeString(rawSocials.linkedin ?? current.contact.socials.linkedin, 300);
    const github = sanitizeString(rawSocials.github ?? current.contact.socials.github, 300);
    const instagram = sanitizeString(rawSocials.instagram ?? current.contact.socials.instagram, 300);

    if (
      !isSafeHttpOrRelativeUrl(linkedin) ||
      !isSafeHttpOrRelativeUrl(github) ||
      !isSafeHttpOrRelativeUrl(instagram)
    ) {
      return noStoreJson({ error: 'INVALID_URL: Social URLs must use http(s).' }, { status: 400 });
    }

    const email = sanitizeString(rawContact.email ?? (body as any).email ?? current.email, 254);
    const phoneDisplay = sanitizeString(rawContact.phoneDisplay ?? current.contact.phoneDisplay, 40);
    const phone = sanitizeString(rawContact.phone ?? phoneDisplay.replace(/[^\d+]/g, ''), 30);
    const whatsapp = sanitizeString(rawContact.whatsapp ?? current.contact.whatsapp, 30).replace(/[^\d]/g, '');

    const cgpaRaw = Number((body as any).cgpa ?? current.cgpa);
    const cgpa = Number.isFinite(cgpaRaw) && cgpaRaw >= 0 && cgpaRaw <= 10 ? cgpaRaw : current.cgpa;

    const updated = {
      ...current,
      name: sanitizeString((body as any).name ?? current.name, 120) || current.name,
      college: sanitizeString((body as any).college ?? current.college, 200) || current.college,
      degree: sanitizeString((body as any).degree ?? current.degree, 200) || current.degree,
      cgpa,
      email,
      contact: {
        email,
        phone,
        phoneDisplay,
        whatsapp,
        socials: {
          linkedin,
          github,
          instagram,
        },
      },
      updatedAt: new Date().toISOString(),
    };

    await adminRtdb.ref('site/profile').set(updated);

    revalidatePath('/');
    revalidatePath('/about');
    revalidatePath('/contact');
    revalidatePath('/llms.txt');

    return noStoreJson({ success: true, profile: updated });
  } catch {
    return noStoreJson({ error: 'Internal server error' }, { status: 500 });
  }
}
