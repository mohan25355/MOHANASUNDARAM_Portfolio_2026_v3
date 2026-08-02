import 'server-only';
import { ObjectId } from 'mongodb';
import { revalidatePath } from 'next/cache';
import { adminRtdb } from '@/lib/firebase/admin';
import { getGridFSBucket } from '@/lib/mongodb/gridfs';
import { findMediaReferences } from '@/lib/services/mediaReference.service';

/** Extract candidate GridFS ObjectIds from an entity */
function extractCandidateFileIds(item: any): string[] {
  const ids = new Set<string>();

  if (item?.coverImageFileId && ObjectId.isValid(item.coverImageFileId)) {
    ids.add(item.coverImageFileId);
  }
  if (item?.homepageImageFileId && ObjectId.isValid(item.homepageImageFileId)) {
    ids.add(item.homepageImageFileId);
  }
  if (item?.certificateFileId && ObjectId.isValid(item.certificateFileId)) {
    ids.add(item.certificateFileId);
  }
  if (item?.documentFileId && ObjectId.isValid(item.documentFileId)) {
    ids.add(item.documentFileId);
  }

  // Regex scan stringified JSON for `/api/media/[24-hex-id]`
  const regex = /\/api\/media\/([a-fA-F0-9]{24})/g;
  const jsonStr = JSON.stringify(item || {});
  let match: RegExpExecArray | null;
  while ((match = regex.exec(jsonStr)) !== null) {
    if (ObjectId.isValid(match[1])) {
      ids.add(match[1]);
    }
  }

  return Array.from(ids);
}

/** Safely cleanup exclusively-owned GridFS files */
async function cleanupExclusiveMedia(fileIds: string[]) {
  if (!fileIds || fileIds.length === 0) return;
  try {
    const bucket = await getGridFSBucket();
    for (const fileId of fileIds) {
      // Check remaining references in RTDB
      const refCount = await findMediaReferences(fileId);
      if (refCount === 0) {
        try {
          const objectId = new ObjectId(fileId);
          const files = await bucket.find({ _id: objectId }).toArray();
          if (files && files.length > 0) {
            await bucket.delete(objectId);
            console.log(`[DeletionService] Exclusively-owned GridFS media deleted: ${fileId}`);
          }
        } catch (mediaErr) {
          console.warn(`[DeletionService] Media cleanup warning for file ${fileId}:`, mediaErr);
        }
      }
    }
  } catch (err) {
    console.warn('[DeletionService] GridFS bucket connection warning:', err);
  }
}

/**
 * SERVER-SIDE SAFE PROJECT DELETION
 */
export async function deleteProjectServer(projectId: string): Promise<{ success: boolean; message: string }> {
  if (!adminRtdb) {
    throw new Error('DATABASE_ERROR: Firebase Realtime Database admin instance is unavailable');
  }
  if (!projectId) {
    throw new Error('INVALID_ENTITY_ID: Project ID is required');
  }

  // 1. Fetch project data before deletion
  const projectRef = adminRtdb.ref(`projects/${projectId}`);
  const snap = await projectRef.get();
  if (!snap.exists()) {
    throw new Error('PROJECT_NOT_FOUND: Project does not exist or was already deleted');
  }

  const projectData = snap.val();
  const candidateFileIds = extractCandidateFileIds(projectData);
  const slug = projectData.slug;

  // 2. Remove project node from RTDB
  await projectRef.remove();

  // 3. Clean up exclusively-owned GridFS media files
  await cleanupExclusiveMedia(candidateFileIds);

  // 4. Remove dangling references from achievements
  try {
    const achSnap = await adminRtdb.ref('achievements').get();
    if (achSnap.exists()) {
      const achievements = achSnap.val();
      for (const [achId, ach] of Object.entries(achievements) as [string, any][]) {
        if (ach.associatedProjectId === projectId || ach.relatedProjectId === projectId) {
          await adminRtdb.ref(`achievements/${achId}`).update({
            associatedProjectId: null,
            relatedProjectId: null,
            updatedAt: new Date().toISOString(),
          });
        }
      }
    }
  } catch (err) {
    console.warn('[DeletionService] Warning cleaning project references from achievements:', err);
  }

  // 5. Remove dangling references from IP records
  try {
    const ipSnap = await adminRtdb.ref('intellectualProperty').get();
    if (ipSnap.exists()) {
      const ipRecords = ipSnap.val();
      for (const [ipId, ip] of Object.entries(ipRecords) as [string, any][]) {
        if (ip.relatedProjectId === projectId) {
          await adminRtdb.ref(`intellectualProperty/${ipId}`).update({
            relatedProjectId: null,
            updatedAt: new Date().toISOString(),
          });
        }
      }
    }
  } catch (err) {
    console.warn('[DeletionService] Warning cleaning project references from IP records:', err);
  }

  // 6. Revalidate cache
  revalidatePath('/', 'layout');
  revalidatePath('/projects');
  if (slug) {
    revalidatePath(`/projects/${slug}`);
  }

  return { success: true, message: 'PROJECT DELETED SUCCESSFULLY' };
}

/**
 * SERVER-SIDE SAFE ACHIEVEMENT DELETION
 */
export async function deleteAchievementServer(achievementId: string): Promise<{ success: boolean; message: string }> {
  if (!adminRtdb) {
    throw new Error('DATABASE_ERROR: Firebase Realtime Database admin instance is unavailable');
  }
  if (!achievementId) {
    throw new Error('INVALID_ENTITY_ID: Achievement ID is required');
  }

  // 1. Fetch achievement data before deletion
  const achRef = adminRtdb.ref(`achievements/${achievementId}`);
  const snap = await achRef.get();
  if (!snap.exists()) {
    throw new Error('ACHIEVEMENT_NOT_FOUND: Achievement does not exist or was already deleted');
  }

  const achievementData = snap.val();
  const candidateFileIds = extractCandidateFileIds(achievementData);
  const slug = achievementData.slug;

  // 2. Remove achievement node from RTDB
  await achRef.remove();

  // 3. Clean up exclusively-owned GridFS media files
  await cleanupExclusiveMedia(candidateFileIds);

  // 4. Remove dangling references from projects
  try {
    const projSnap = await adminRtdb.ref('projects').get();
    if (projSnap.exists()) {
      const projects = projSnap.val();
      for (const [pId, p] of Object.entries(projects) as [string, any][]) {
        if (Array.isArray(p.associatedAchievementIds) && p.associatedAchievementIds.includes(achievementId)) {
          const updatedIds = p.associatedAchievementIds.filter((id: string) => id !== achievementId);
          await adminRtdb.ref(`projects/${pId}`).update({
            associatedAchievementIds: updatedIds,
            updatedAt: new Date().toISOString(),
          });
        }
      }
    }
  } catch (err) {
    console.warn('[DeletionService] Warning cleaning achievement references from projects:', err);
  }

  // 5. Remove dangling references from IP records
  try {
    const ipSnap = await adminRtdb.ref('intellectualProperty').get();
    if (ipSnap.exists()) {
      const ipRecords = ipSnap.val();
      for (const [ipId, ip] of Object.entries(ipRecords) as [string, any][]) {
        if (Array.isArray(ip.relatedAchievementIds) && ip.relatedAchievementIds.includes(achievementId)) {
          const updatedIds = ip.relatedAchievementIds.filter((id: string) => id !== achievementId);
          await adminRtdb.ref(`intellectualProperty/${ipId}`).update({
            relatedAchievementIds: updatedIds,
            updatedAt: new Date().toISOString(),
          });
        }
      }
    }
  } catch (err) {
    console.warn('[DeletionService] Warning cleaning achievement references from IP records:', err);
  }

  // 6. Revalidate cache
  revalidatePath('/', 'layout');
  revalidatePath('/achievements');
  revalidatePath('/certificates');
  if (slug) {
    revalidatePath(`/achievements/${slug}`);
  }

  return { success: true, message: 'ACHIEVEMENT DELETED SUCCESSFULLY' };
}
