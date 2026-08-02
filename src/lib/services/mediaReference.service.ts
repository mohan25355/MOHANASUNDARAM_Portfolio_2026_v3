import 'server-only';
import { adminRtdb } from '@/lib/firebase/admin';

export async function findMediaReferences(fileId: string): Promise<number> {
  if (!adminRtdb || !fileId) return 0;

  let referenceCount = 0;
  const urlPattern = `/api/media/${fileId}`;

  try {
    // 1. Check Projects
    const projectsSnap = await adminRtdb.ref('projects').get();
    if (projectsSnap.exists()) {
      const projects = projectsSnap.val();
      for (const p of Object.values(projects) as any[]) {
        if (p.coverImageFileId === fileId || (p.coverImageUrl && p.coverImageUrl.includes(urlPattern))) {
          referenceCount++;
        }
        if (p.homepageImageFileId === fileId || (p.homepageImageUrl && p.homepageImageUrl.includes(urlPattern))) {
          referenceCount++;
        }
        if (p.gallery && Array.isArray(p.gallery)) {
          for (const item of p.gallery) {
            if (typeof item === 'string' && item.includes(urlPattern)) referenceCount++;
            if (typeof item === 'object' && (item.fileId === fileId || item.url?.includes(urlPattern))) referenceCount++;
          }
        }
      }
    }

    // 2. Check Achievements
    const achSnap = await adminRtdb.ref('achievements').get();
    if (achSnap.exists()) {
      const achievements = achSnap.val();
      for (const a of Object.values(achievements) as any[]) {
        if (a.coverImageFileId === fileId || (a.coverImageUrl && a.coverImageUrl.includes(urlPattern))) {
          referenceCount++;
        }
        if (a.certificateFileId === fileId || (a.certificateUrl && a.certificateUrl.includes(urlPattern))) {
          referenceCount++;
        }
      }
    }

    // 3. Check IP Records
    const ipSnap = await adminRtdb.ref('intellectualProperty').get();
    if (ipSnap.exists()) {
      const ipRecords = ipSnap.val();
      for (const ip of Object.values(ipRecords) as any[]) {
        if (ip.documentFileId === fileId || (ip.documentUrl && ip.documentUrl.includes(urlPattern))) {
          referenceCount++;
        }
      }
    }

    // 4. Check Profile
    const profileSnap = await adminRtdb.ref('site/profile').get();
    if (profileSnap.exists()) {
      const prof = profileSnap.val();
      if (prof.portraitFileId === fileId || (prof.portraitUrl && prof.portraitUrl.includes(urlPattern))) {
        referenceCount++;
      }
    }
  } catch (err) {
    console.warn('[findMediaReferences Error]:', err);
  }

  return referenceCount;
}
