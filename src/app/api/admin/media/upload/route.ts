import { ObjectId } from 'mongodb';
import { guardAdminApi } from '@/lib/auth/adminApiHelper';
import { noStoreJson } from '@/lib/auth/csrf';
import { isValidEntityId, sanitizeString } from '@/lib/auth/validation';
import { verifyFileMagicBytes } from '@/lib/utils/fileMagicBytes';
import { adminRtdb } from '@/lib/firebase/admin';
import { getGridFSBucket } from '@/lib/mongodb/gridfs';
import { findMediaReferences } from '@/lib/services/mediaReference.service';
import { revalidatePath } from 'next/cache';
import { Readable } from 'stream';
import {
  INITIAL_PROJECTS,
  INITIAL_ACHIEVEMENTS,
  INITIAL_IP_RECORDS,
  INITIAL_PROFILE,
} from '@/lib/data/seedData';

export const runtime = 'nodejs';

const ALLOWED_ENTITY_TYPES = ['project', 'achievement', 'intellectual-property', 'profile', 'resume', 'homepage', 'other'];
const ALLOWED_MEDIA_TYPES = ['cover', 'homepage', 'gallery', 'certificate', 'document', 'profile', 'resume', 'og', 'other'];
const ALLOWED_MIME_TYPES = ['image/jpeg', 'image/png', 'image/webp', 'image/avif', 'application/pdf'];

const MAX_IMAGE_SIZE = 8 * 1024 * 1024; // 8 MB
const MAX_DOCUMENT_SIZE = 15 * 1024 * 1024; // 15 MB

export async function POST(request: Request) {
  const guard = await guardAdminApi(request);
  if (!guard.ok) return guard.response;

  try {
    const adminUser = guard.admin;

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const rawEntityType = (formData.get('entityType') as string) || 'project';
    const rawEntityId = (formData.get('entityId') as string) || '';
    const rawMediaType = (formData.get('mediaType') as string) || 'cover';
    const altText = sanitizeString(formData.get('altText'), 300);

    const entityType = ALLOWED_ENTITY_TYPES.includes(rawEntityType) ? rawEntityType : 'project';
    const mediaType = ALLOWED_MEDIA_TYPES.includes(rawMediaType) ? rawMediaType : 'cover';

    if (rawEntityId && !isValidEntityId(rawEntityId)) {
      return noStoreJson({ error: 'INVALID_ENTITY_ID: Invalid entity identifier format.' }, { status: 400 });
    }
    const entityId = rawEntityId;

    if (!file || file.size === 0) {
      return noStoreJson({ error: 'INVALID_FILE: No file uploaded or file is empty' }, { status: 400 });
    }

    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      return noStoreJson(
        { error: 'UNSUPPORTED_MIME_TYPE: Only JPG, PNG, WebP, AVIF, and PDF are allowed.' },
        { status: 400 }
      );
    }

    const isPdf = file.type === 'application/pdf';
    const maxSize = isPdf ? MAX_DOCUMENT_SIZE : MAX_IMAGE_SIZE;

    if (file.size > maxSize) {
      return noStoreJson(
        { error: `FILE_TOO_LARGE: File size exceeds ${isPdf ? '15 MB' : '8 MB'} limit.` },
        { status: 400 }
      );
    }

    // Read binary buffer and verify magic bytes against declared MIME type
    const buffer = Buffer.from(await file.arrayBuffer());
    if (!verifyFileMagicBytes(buffer, file.type)) {
      return noStoreJson(
        { error: 'INVALID_FILE_SIGNATURE: File contents do not match the declared file type.' },
        { status: 400 }
      );
    }

    if (!adminRtdb) {
      return noStoreJson({ error: 'ADMIN_RTDB_UNAVAILABLE: Realtime Database SDK offline' }, { status: 503 });
    }

    let rtdbPath = '';
    let targetRef: any = null;
    let oldFileId = '';
    let slug = '';

    if (entityType === 'project' && entityId) {
      rtdbPath = `projects/${entityId}`;
      targetRef = adminRtdb.ref(rtdbPath);
      let snap = await targetRef.get();

      if (!snap.exists()) {
        const templateItem = INITIAL_PROJECTS.find((p) => p.id === entityId || p.slug === entityId);
        if (templateItem) {
          const now = new Date().toISOString();
          await targetRef.set({
            ...templateItem,
            id: entityId,
            createdAt: now,
            updatedAt: now,
          });
          snap = await targetRef.get();
        }
      }

      if (!snap.exists()) {
        return noStoreJson(
          {
            error: `ENTITY_NOT_FOUND: Project ${entityId} does not exist in Realtime Database.`,
            operation: 'PROJECT_MEDIA_UPLOAD',
          },
          { status: 404 }
        );
      }
      const val = snap.val();
      oldFileId = val.coverImageFileId || '';
      slug = val.slug || '';
    } else if (entityType === 'achievement' && entityId) {
      rtdbPath = `achievements/${entityId}`;
      targetRef = adminRtdb.ref(rtdbPath);
      let snap = await targetRef.get();

      if (!snap.exists()) {
        const templateItem = INITIAL_ACHIEVEMENTS.find((a) => a.id === entityId || a.slug === entityId);
        if (templateItem) {
          const now = new Date().toISOString();
          await targetRef.set({
            ...templateItem,
            id: entityId,
            createdAt: now,
            updatedAt: now,
          });
          snap = await targetRef.get();
        }
      }

      if (!snap.exists()) {
        return noStoreJson(
          {
            error: `ENTITY_NOT_FOUND: Achievement ${entityId} does not exist in Realtime Database.`,
            operation: 'ACHIEVEMENT_MEDIA_UPLOAD',
          },
          { status: 404 }
        );
      }
      const val = snap.val();
      oldFileId = mediaType === 'certificate' ? val.certificateFileId : val.coverImageFileId;
      slug = val.slug || '';
    } else if (entityType === 'intellectual-property' && entityId) {
      rtdbPath = `intellectualProperty/${entityId}`;
      targetRef = adminRtdb.ref(rtdbPath);
      let snap = await targetRef.get();

      if (!snap.exists()) {
        const templateItem = INITIAL_IP_RECORDS.find((ip) => ip.id === entityId || ip.slug === entityId);
        if (templateItem) {
          const now = new Date().toISOString();
          await targetRef.set({
            ...templateItem,
            id: entityId,
            createdAt: now,
            updatedAt: now,
          });
          snap = await targetRef.get();
        }
      }

      if (!snap.exists()) {
        return noStoreJson(
          {
            error: `ENTITY_NOT_FOUND: IP Record ${entityId} does not exist in Realtime Database.`,
            operation: 'IP_MEDIA_UPLOAD',
          },
          { status: 404 }
        );
      }
      const val = snap.val();
      oldFileId = val.documentFileId || '';
      slug = val.slug || '';
    } else if (entityType === 'profile') {
      rtdbPath = 'site/profile';
      targetRef = adminRtdb.ref(rtdbPath);
      let snap = await targetRef.get();

      if (!snap.exists()) {
        const now = new Date().toISOString();
        await targetRef.set({
          ...INITIAL_PROFILE,
          createdAt: now,
          updatedAt: now,
        });
        snap = await targetRef.get();
      }

      if (snap.exists()) {
        oldFileId = snap.val().portraitFileId || '';
      }
    }

    const safeFilename = (file.name || 'upload').replace(/[^a-zA-Z0-9._-]/g, '_').slice(0, 120);
    const bucket = await getGridFSBucket();
    const uploadStream = bucket.openUploadStream(safeFilename, {
      metadata: {
        contentType: file.type,
        entityType,
        entityId,
        mediaType,
        uploadedBy: adminUser.username,
        uploadedAt: new Date().toISOString(),
        originalName: safeFilename,
      },
    });

    const readable = Readable.from(buffer);

    await new Promise<void>((resolve, reject) => {
      readable.pipe(uploadStream);
      uploadStream.on('finish', () => resolve());
      uploadStream.on('error', (err) => reject(err));
    });

    const newFileId = uploadStream.id.toString();
    const mediaUrl = `/api/media/${newFileId}`;

    if (targetRef) {
      const now = new Date().toISOString();
      if (entityType === 'project') {
        await targetRef.update({
          coverImageFileId: newFileId,
          coverImage: mediaUrl,
          coverImageUrl: mediaUrl,
          coverImageAlt: altText || `${entityId} cover image`,
          coverImageUpdatedAt: now,
          updatedAt: now,
        });

        revalidatePath('/');
        revalidatePath('/projects');
        if (slug) revalidatePath(`/projects/${slug}`);
      } else if (entityType === 'achievement') {
        if (mediaType === 'certificate') {
          await targetRef.update({
            certificateFileId: newFileId,
            certificateUrl: mediaUrl,
            updatedAt: now,
          });
        } else {
          await targetRef.update({
            coverImageFileId: newFileId,
            coverImage: mediaUrl,
            coverImageUrl: mediaUrl,
            updatedAt: now,
          });
        }

        revalidatePath('/');
        revalidatePath('/achievements');
        if (slug) revalidatePath(`/achievements/${slug}`);
      } else if (entityType === 'intellectual-property') {
        await targetRef.update({
          documentFileId: newFileId,
          documentUrl: mediaUrl,
          updatedAt: now,
        });

        revalidatePath('/');
      } else if (entityType === 'profile') {
        await targetRef.update({
          portraitFileId: newFileId,
          portraitUrl: mediaUrl,
          updatedAt: now,
        });

        revalidatePath('/');
      }
    }

    if (oldFileId && ObjectId.isValid(oldFileId)) {
      try {
        const refCount = await findMediaReferences(oldFileId);
        if (refCount === 0) {
          await bucket.delete(new ObjectId(oldFileId));
        }
      } catch (err) {
        console.warn('[Safe Delete Old GridFS File Warning]:', err);
      }
    }

    return noStoreJson({
      success: true,
      media: {
        id: newFileId,
        url: mediaUrl,
        filename: safeFilename,
        contentType: file.type,
      },
      message: 'File uploaded to GridFS and RTDB updated successfully.',
    });
  } catch (error: any) {
    console.error('[Admin GridFS Upload API Error]:', error?.message || 'Unknown error');
    return noStoreJson({ error: 'GRIDFS_UPLOAD_FAILED' }, { status: 500 });
  }
}
