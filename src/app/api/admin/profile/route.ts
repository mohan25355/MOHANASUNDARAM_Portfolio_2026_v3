import { revalidatePath } from 'next/cache';
import { guardAdminApi } from '@/lib/auth/adminApiHelper';
import { noStoreJson } from '@/lib/auth/csrf';
import { isMongoDbConfigured } from '@/lib/mongodb/client';
import { COLLECTIONS, getReadyCollection } from '@/lib/mongodb/collections';
import { serverDataService } from '@/lib/services/serverDataService';
import { isSafeHttpOrRelativeUrl, sanitizeString } from '@/lib/auth/validation';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const guard = await guardAdminApi(request);
  if (!guard.ok) return guard.response;

  const profile = await serverDataService.getProfile();
  return noStoreJson({ success: true, profile });
}

export async function PUT(request: Request) {
  const guard = await guardAdminApi(request, { minRole: 'Admin' });
  if (!guard.ok) return guard.response;

  try {
    if (!isMongoDbConfigured()) {
      return noStoreJson(
        { error: 'DATABASE_UNAVAILABLE: MongoDB is not configured.' },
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

    const portraitUrl = sanitizeString((body as any).portraitUrl ?? current.portraitUrl, 500);
    const lifestyleImageUrl = sanitizeString((body as any).lifestyleImageUrl ?? current.lifestyleImageUrl, 500);
    const resumeUrl = sanitizeString((body as any).resumeUrl ?? current.resumeUrl, 500);

    if (
      !isSafeHttpOrRelativeUrl(linkedin) ||
      !isSafeHttpOrRelativeUrl(github) ||
      !isSafeHttpOrRelativeUrl(instagram) ||
      !isSafeHttpOrRelativeUrl(portraitUrl) ||
      !isSafeHttpOrRelativeUrl(lifestyleImageUrl) ||
      !isSafeHttpOrRelativeUrl(resumeUrl)
    ) {
      return noStoreJson({ error: 'INVALID_URL: Links and media URLs must use http(s) or relative paths.' }, { status: 400 });
    }

    const email = sanitizeString(rawContact.email ?? (body as any).email ?? current.email, 254);
    if (!email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      return noStoreJson({ error: 'INVALID_EMAIL: Please enter a valid contact email address.' }, { status: 400 });
    }
    const phoneDisplay = sanitizeString(rawContact.phoneDisplay ?? current.contact.phoneDisplay, 40);
    const phone = sanitizeString(rawContact.phone ?? phoneDisplay.replace(/[^\d+]/g, ''), 30);
    const whatsapp = sanitizeString(rawContact.whatsapp ?? current.contact.whatsapp, 30).replace(/[^\d]/g, '');

    const cgpaRaw = Number((body as any).cgpa ?? current.cgpa);
    const cgpa = Number.isFinite(cgpaRaw) && cgpaRaw >= 0 && cgpaRaw <= 10 ? cgpaRaw : current.cgpa;

    const gradYearRaw = Number((body as any).graduationYear ?? current.graduationYear);
    const graduationYear =
      Number.isFinite(gradYearRaw) && gradYearRaw >= 1990 && gradYearRaw <= 2100
        ? Math.trunc(gradYearRaw)
        : current.graduationYear;

    const updated = {
      ...current,
      name: sanitizeString((body as any).name ?? current.name, 120) || current.name,
      college: sanitizeString((body as any).college ?? current.college, 200) || current.college,
      degree: sanitizeString((body as any).degree ?? current.degree, 200) || current.degree,
      location: sanitizeString((body as any).location ?? current.location, 150) || current.location,
      headline: sanitizeString((body as any).headline ?? current.headline, 300) || current.headline,
      currentRole:
        sanitizeString((body as any).currentRole ?? current.currentRole, 200) || current.currentRole,
      tagline: sanitizeString((body as any).tagline ?? current.tagline, 300) || current.tagline,
      biography: Array.isArray((body as any).biography)
        ? (body as any).biography.map((p: unknown) => sanitizeString(p, 1500)).filter(Boolean)
        : current.biography,
      internship: sanitizeString((body as any).internship ?? current.internship, 200) || current.internship,
      portraitUrl: portraitUrl || current.portraitUrl,
      lifestyleImageUrl: lifestyleImageUrl || current.lifestyleImageUrl,
      resumeUrl: resumeUrl || current.resumeUrl,
      clientProjectsCount: sanitizeString((body as any).clientProjectsCount ?? current.clientProjectsCount, 20) || current.clientProjectsCount,
      hackathonWinsCount: sanitizeString((body as any).hackathonWinsCount ?? current.hackathonWinsCount, 20) || current.hackathonWinsCount,
      patentsCount: sanitizeString((body as any).patentsCount ?? current.patentsCount, 20) || current.patentsCount,
      ipRecordsCount: sanitizeString((body as any).ipRecordsCount ?? current.ipRecordsCount, 20) || current.ipRecordsCount,
      yearsBuildingCount: sanitizeString((body as any).yearsBuildingCount ?? current.yearsBuildingCount, 20) || current.yearsBuildingCount,
      graduationYear,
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

    const col = await getReadyCollection(COLLECTIONS.SITE_SETTINGS);
    const { id: _profId, ...profileDocToSave } = updated as any;
    await col.updateOne(
      { _id: 'profile' as any },
      { $set: { id: 'prof-1', ...profileDocToSave } },
      { upsert: true }
    );

    revalidatePath('/', 'layout');
    revalidatePath('/');
    revalidatePath('/about');
    revalidatePath('/contact');
    revalidatePath('/llms.txt');

    return noStoreJson({ success: true, profile: updated });
  } catch (err) {
    console.error('[Admin Profile API Error]:', err instanceof Error ? err.name : 'UnknownError');
    return noStoreJson({ error: 'Internal server error' }, { status: 500 });
  }
}
