import 'server-only';
import { ObjectId } from 'mongodb';
import { revalidatePath } from 'next/cache';
import { isMongoDbConfigured } from '@/lib/mongodb/client';
import { COLLECTIONS, getReadyCollection } from '@/lib/mongodb/collections';
import { getGridFSBucket } from '@/lib/mongodb/gridfs';
import { findMediaReferences } from '@/lib/services/mediaReference.service';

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

async function cleanupExclusiveMedia(fileIds: string[]) {
  if (!fileIds || fileIds.length === 0) return;
  try {
    const bucket = await getGridFSBucket();
    for (const fileId of fileIds) {
      const refCount = await findMediaReferences(fileId);
      if (refCount === 0) {
        try {
          const objectId = new ObjectId(fileId);
          const files = await bucket.find({ _id: objectId }).toArray();
          if (files && files.length > 0) {
            await bucket.delete(objectId);
          }
        } catch (mediaErr) {
          console.warn(`[DeletionService] Media cleanup warning:`, mediaErr instanceof Error ? mediaErr.name : 'UnknownError');
        }
      }
    }
  } catch (err) {
    console.warn('[DeletionService] GridFS bucket warning:', err instanceof Error ? err.name : 'UnknownError');
  }
}

export async function deleteProjectServer(projectId: string): Promise<{ success: boolean; message: string }> {
  if (!isMongoDbConfigured()) {
    throw new Error('DATABASE_ERROR: MongoDB is unavailable');
  }
  if (!projectId) {
    throw new Error('INVALID_ENTITY_ID: Project ID is required');
  }

  const projectsCol = await getReadyCollection(COLLECTIONS.PROJECTS);
  const projectData = await projectsCol.findOne({ id: projectId });
  if (!projectData) {
    throw new Error('PROJECT_NOT_FOUND: Project does not exist or was already deleted');
  }

  const candidateFileIds = extractCandidateFileIds(projectData);
  const slug = projectData.slug as string | undefined;

  await projectsCol.deleteOne({ id: projectId });
  await cleanupExclusiveMedia(candidateFileIds);

  try {
    const achCol = await getReadyCollection(COLLECTIONS.ACHIEVEMENTS);
    await achCol.updateMany(
      { $or: [{ associatedProjectId: projectId }, { relatedProjectId: projectId }] },
      { $set: { associatedProjectId: null, relatedProjectId: null, updatedAt: new Date().toISOString() } }
    );
  } catch (err) {
    console.warn('[DeletionService] Achievement cleanup warning:', err instanceof Error ? err.name : 'UnknownError');
  }

  try {
    const ipCol = await getReadyCollection(COLLECTIONS.INTELLECTUAL_PROPERTY);
    await ipCol.updateMany(
      { relatedProjectId: projectId },
      { $set: { relatedProjectId: null, updatedAt: new Date().toISOString() } }
    );
  } catch (err) {
    console.warn('[DeletionService] IP cleanup warning:', err instanceof Error ? err.name : 'UnknownError');
  }

  revalidatePath('/', 'layout');
  revalidatePath('/projects');
  if (slug) {
    revalidatePath(`/projects/${slug}`);
  }

  return { success: true, message: 'PROJECT DELETED SUCCESSFULLY' };
}

export async function deleteAchievementServer(achievementId: string): Promise<{ success: boolean; message: string }> {
  if (!isMongoDbConfigured()) {
    throw new Error('DATABASE_ERROR: MongoDB is unavailable');
  }
  if (!achievementId) {
    throw new Error('INVALID_ENTITY_ID: Achievement ID is required');
  }

  const achCol = await getReadyCollection(COLLECTIONS.ACHIEVEMENTS);
  const achievementData = await achCol.findOne({ id: achievementId });
  if (!achievementData) {
    throw new Error('ACHIEVEMENT_NOT_FOUND: Achievement does not exist or was already deleted');
  }

  const candidateFileIds = extractCandidateFileIds(achievementData);
  const slug = achievementData.slug as string | undefined;

  await achCol.deleteOne({ id: achievementId });
  await cleanupExclusiveMedia(candidateFileIds);

  try {
    const projectsCol = await getReadyCollection(COLLECTIONS.PROJECTS);
    await projectsCol.updateMany(
      { associatedAchievementIds: achievementId },
      {
        $pull: { associatedAchievementIds: achievementId } as any,
        $set: { updatedAt: new Date().toISOString() },
      }
    );
  } catch (err) {
    console.warn('[DeletionService] Project cleanup warning:', err instanceof Error ? err.name : 'UnknownError');
  }

  try {
    const ipCol = await getReadyCollection(COLLECTIONS.INTELLECTUAL_PROPERTY);
    await ipCol.updateMany(
      { relatedAchievementIds: achievementId },
      {
        $pull: { relatedAchievementIds: achievementId } as any,
        $set: { updatedAt: new Date().toISOString() },
      }
    );
  } catch (err) {
    console.warn('[DeletionService] IP cleanup warning:', err instanceof Error ? err.name : 'UnknownError');
  }

  revalidatePath('/', 'layout');
  revalidatePath('/achievements');
  revalidatePath('/certificates');
  if (slug) {
    revalidatePath(`/achievements/${slug}`);
  }

  return { success: true, message: 'ACHIEVEMENT DELETED SUCCESSFULLY' };
}
