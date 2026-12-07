import 'server-only';
import { isMongoDbConfigured } from '@/lib/mongodb/client';
import { COLLECTIONS, getReadyCollection } from '@/lib/mongodb/collections';

function countUrlMatches(value: unknown, urlPattern: string, fileId: string): number {
  if (!value) return 0;
  if (typeof value === 'string') {
    return value === fileId || value.includes(urlPattern) ? 1 : 0;
  }
  if (Array.isArray(value)) {
    return value.reduce((sum, item) => sum + countUrlMatches(item, urlPattern, fileId), 0);
  }
  if (typeof value === 'object') {
    const obj = value as Record<string, unknown>;
    let sum = 0;
    if (obj.fileId === fileId) sum += 1;
    if (typeof obj.url === 'string' && obj.url.includes(urlPattern)) sum += 1;
    return sum;
  }
  return 0;
}

/**
 * Counts active references to a GridFS fileId across MongoDB portfolio collections.
 * Prevents deleting media files that are still referenced by projects, achievements,
 * intellectual property records, testimonials, or profile documents.
 */
export async function findMediaReferences(fileId: string): Promise<number> {
  if (!fileId || !isMongoDbConfigured()) return 0;

  let referenceCount = 0;
  const urlPattern = `/api/media/${fileId}`;

  try {
    const [projectsCol, achCol, ipCol, settingsCol, testCol] = await Promise.all([
      getReadyCollection(COLLECTIONS.PROJECTS),
      getReadyCollection(COLLECTIONS.ACHIEVEMENTS),
      getReadyCollection(COLLECTIONS.INTELLECTUAL_PROPERTY),
      getReadyCollection(COLLECTIONS.SITE_SETTINGS),
      getReadyCollection(COLLECTIONS.TESTIMONIALS),
    ]);

    const [projects, achievements, ipRecords, profileDoc, testimonials] = await Promise.all([
      projectsCol.find({}, { projection: { coverImageFileId: 1, coverImageUrl: 1, coverImage: 1, homepageImageFileId: 1, homepageImage: 1, gallery: 1 } }).toArray(),
      achCol.find({}, { projection: { coverImageFileId: 1, coverImageUrl: 1, coverImage: 1, certificateFileId: 1, certificateUrl: 1 } }).toArray(),
      ipCol.find({}, { projection: { documentFileId: 1, documentUrl: 1, coverImageFileId: 1, coverImageUrl: 1 } }).toArray(),
      settingsCol.findOne(
        { _id: 'profile' as any },
        { projection: { portraitFileId: 1, portraitUrl: 1, lifestyleImageUrl: 1, resumeFileId: 1, resumeUrl: 1 } }
      ),
      testCol.find({}, { projection: { authorImage: 1 } }).toArray(),
    ]);

    for (const p of projects) {
      referenceCount += countUrlMatches(p.coverImageFileId, urlPattern, fileId);
      referenceCount += countUrlMatches(p.coverImageUrl, urlPattern, fileId);
      referenceCount += countUrlMatches(p.coverImage, urlPattern, fileId);
      referenceCount += countUrlMatches(p.homepageImageFileId, urlPattern, fileId);
      referenceCount += countUrlMatches(p.homepageImage, urlPattern, fileId);
      referenceCount += countUrlMatches(p.gallery, urlPattern, fileId);
    }

    for (const a of achievements) {
      referenceCount += countUrlMatches(a.coverImageFileId, urlPattern, fileId);
      referenceCount += countUrlMatches(a.coverImageUrl, urlPattern, fileId);
      referenceCount += countUrlMatches(a.coverImage, urlPattern, fileId);
      referenceCount += countUrlMatches(a.certificateFileId, urlPattern, fileId);
      referenceCount += countUrlMatches(a.certificateUrl, urlPattern, fileId);
    }

    for (const ip of ipRecords) {
      referenceCount += countUrlMatches(ip.documentFileId, urlPattern, fileId);
      referenceCount += countUrlMatches(ip.documentUrl, urlPattern, fileId);
      referenceCount += countUrlMatches(ip.coverImageFileId, urlPattern, fileId);
      referenceCount += countUrlMatches(ip.coverImageUrl, urlPattern, fileId);
    }

    if (profileDoc) {
      referenceCount += countUrlMatches(profileDoc.portraitFileId, urlPattern, fileId);
      referenceCount += countUrlMatches(profileDoc.portraitUrl, urlPattern, fileId);
      referenceCount += countUrlMatches(profileDoc.lifestyleImageUrl, urlPattern, fileId);
      referenceCount += countUrlMatches(profileDoc.resumeFileId, urlPattern, fileId);
      referenceCount += countUrlMatches(profileDoc.resumeUrl, urlPattern, fileId);
    }

    for (const t of testimonials) {
      referenceCount += countUrlMatches(t.authorImage, urlPattern, fileId);
    }
  } catch (err) {
    console.warn('[findMediaReferences Error]:', err instanceof Error ? err.name : 'UnknownError');
  }

  return referenceCount;
}
