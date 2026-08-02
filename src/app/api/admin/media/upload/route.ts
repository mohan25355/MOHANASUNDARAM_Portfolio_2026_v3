import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { requireAdmin } from '@/lib/firebase/authServer';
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
  try {
    // 1. Authenticate Admin User
    const adminUser = await requireAdmin();

    const formData = await request.formData();
    const file = formData.get('file') as File | null;
    const rawEntityType = (formData.get('entityType') as string) || 'project';
    const entityId = (formData.get('entityId') as string) || '';
    const rawMediaType = (formData.get('mediaType') as string) || 'cover';
    const altText = (formData.get('altText') as string) || '';

    // Validate controlled input parameters
    const entityType = ALLOWED_ENTITY_TYPES.includes(rawEntityType) ? rawEntityType : 'project';
    const mediaType = ALLOWED_MEDIA_TYPES.includes(rawMediaType) ? rawMediaType : 'cover';

    if (!file || file.size === 0) {
      return NextResponse.json({ error: 'INVALID_FILE: No file uploaded or file is empty' }, { status: 400 });
    }

    // 2. Validate MIME type & file size
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      return NextResponse.json(
        { error: 'UNSUPPORTED_MIME_TYPE: Only JPG, PNG, WebP, AVIF, and PDF are allowed.' },
        { status: 400 }
      );
    }

    const isPdf = file.type === 'application/pdf';
    const maxSize = isPdf ? MAX_DOCUMENT_SIZE : MAX_IMAGE_SIZE;

    if (file.size > maxSize) {
      return NextResponse.json(
        { error: `FILE_TOO_LARGE: File size exceeds ${isPdf ? '15 MB' : '8 MB'} limit.` },
        { status: 400 }
      );
    }

    if (!adminRtdb) {
      return NextResponse.json({ error: 'ADMIN_RTDB_UNAVAILABLE: Realtime Database SDK offline' }, { status: 500 });
    }

    // 3. Resolve RTDB Path Server-Side and verify entity exists
    let rtdbPath = '';
    let targetRef: any = null;
    let oldFileId = '';
    let slug = '';

    if (entityType === 'project' && entityId) {
      rtdbPath = `projects/${entityId}`;
      targetRef = adminRtdb.ref(rtdbPath);
      let snap = await targetRef.get();

      // On-demand auto-seed if node is uninitialized but matches a default template item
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
        return NextResponse.json(
          {
            error: `ENTITY_NOT_FOUND: Project ${entityId} does not exist in Realtime Database.`,
            operation: 'PROJECT_MEDIA_UPLOAD',
            receivedEntityId: entityId,
            entityType,
            expectedPath: rtdbPath,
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
        return NextResponse.json(
          {
            error: `ENTITY_NOT_FOUND: Achievement ${entityId} does not exist in Realtime Database.`,
            operation: 'ACHIEVEMENT_MEDIA_UPLOAD',
            receivedEntityId: entityId,
            entityType,
            expectedPath: rtdbPath,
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
        return NextResponse.json(
          {
            error: `ENTITY_NOT_FOUND: IP Record ${entityId} does not exist in Realtime Database.`,
            operation: 'IP_MEDIA_UPLOAD',
            receivedEntityId: entityId,
            entityType,
            expectedPath: rtdbPath,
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

    // 4. Transaction Order: Upload buffer to MongoDB GridFS AFTER entity validation
    const bucket = await getGridFSBucket();
    const buffer = Buffer.from(await file.arrayBuffer());
    const uploadStream = bucket.openUploadStream(file.name, {
      metadata: {
        contentType: file.type,
        entityType,
        entityId,
        mediaType,
        uploadedBy: adminUser.uid,
        uploadedAt: new Date().toISOString(),
        originalName: file.name,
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

    // 5. Update Firebase RTDB if target reference resolved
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
        revalidatePath('/intellectual-property');
        if (slug) revalidatePath(`/intellectual-property/${slug}`);
      } else if (entityType === 'profile') {
        await targetRef.update({
          portraitFileId: newFileId,
          portraitUrl: mediaUrl,
          updatedAt: now,
        });

        revalidatePath('/');
      }
    }

    // 6. Safe Old-File Deletion: check if oldFileId has remaining references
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

    return NextResponse.json({
      success: true,
      media: {
        id: newFileId,
        url: mediaUrl,
        filename: file.name,
        contentType: file.type,
      },
      message: 'File uploaded to GridFS and RTDB updated successfully.',
    });
  } catch (error: any) {
    console.error('[Admin GridFS Upload API Error]:', error);
    if (error?.message === 'UNAUTHORIZED_ADMIN') {
      return NextResponse.json({ error: 'Forbidden. Unauthorized admin.' }, { status: 403 });
    }
    return NextResponse.json(
      { error: `GRIDFS_UPLOAD_FAILED: ${error?.message || error}` },
      { status: 500 }
    );
  }
}
