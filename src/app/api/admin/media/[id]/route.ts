import { ObjectId } from 'mongodb';
import { guardAdminApi } from '@/lib/auth/adminApiHelper';
import { noStoreJson } from '@/lib/auth/csrf';
import { getGridFSBucket } from '@/lib/mongodb/gridfs';
import { findMediaReferences } from '@/lib/services/mediaReference.service';

export const runtime = 'nodejs';

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  const guard = await guardAdminApi(request, { minRole: 'Admin' });
  if (!guard.ok) return guard.response;

  try {
    const fileId = params.id;
    if (!fileId || !ObjectId.isValid(fileId)) {
      return noStoreJson({ error: 'INVALID_OBJECT_ID: Invalid file ID format' }, { status: 400 });
    }

    const referenceCount = await findMediaReferences(fileId);
    if (referenceCount > 0) {
      return noStoreJson(
        {
          error: `MEDIA_IN_USE: File cannot be deleted because it is still referenced ${referenceCount} time(s) in portfolio content.`,
          referenceCount,
        },
        { status: 400 }
      );
    }

    const bucket = await getGridFSBucket();
    const objectId = new ObjectId(fileId);

    const files = await bucket.find({ _id: objectId }).toArray();
    if (!files || files.length === 0) {
      return noStoreJson({ error: 'GRIDFS_FILE_NOT_FOUND: File does not exist' }, { status: 404 });
    }

    await bucket.delete(objectId);

    return noStoreJson({
      success: true,
      message: 'GridFS media file deleted successfully.',
    });
  } catch {
    return noStoreJson({ error: 'GRIDFS_DELETE_FAILED' }, { status: 500 });
  }
}
