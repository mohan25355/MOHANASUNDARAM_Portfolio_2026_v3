import { NextResponse } from 'next/server';
import { ObjectId } from 'mongodb';
import { requireAdmin } from '@/lib/firebase/authServer';
import { getGridFSBucket } from '@/lib/mongodb/gridfs';
import { findMediaReferences } from '@/lib/services/mediaReference.service';

export const runtime = 'nodejs';

export async function DELETE(
  request: Request,
  { params }: { params: { id: string } }
) {
  try {
    await requireAdmin();

    const fileId = params.id;
    if (!fileId || !ObjectId.isValid(fileId)) {
      return NextResponse.json({ error: 'INVALID_OBJECT_ID: Invalid file ID format' }, { status: 400 });
    }

    // Check if the file is still referenced in Realtime Database
    const referenceCount = await findMediaReferences(fileId);
    if (referenceCount > 0) {
      return NextResponse.json(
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
      return NextResponse.json({ error: 'GRIDFS_FILE_NOT_FOUND: File does not exist' }, { status: 404 });
    }

    await bucket.delete(objectId);

    return NextResponse.json({
      success: true,
      message: 'GridFS media file deleted successfully.',
    });
  } catch (error: any) {
    console.error('[Delete GridFS Media Error]:', error);
    if (error?.message === 'UNAUTHORIZED_ADMIN') {
      return NextResponse.json({ error: 'Forbidden. Unauthorized admin.' }, { status: 403 });
    }
    return NextResponse.json({ error: error?.message || 'GRIDFS_DELETE_FAILED' }, { status: 500 });
  }
}
