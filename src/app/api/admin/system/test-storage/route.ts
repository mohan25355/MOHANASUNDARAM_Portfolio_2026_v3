import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/firebase/authServer';
import { getMongoDb, isMongoDbConfigured } from '@/lib/mongodb/client';
import { getGridFSBucket } from '@/lib/mongodb/gridfs';
import { ObjectId } from 'mongodb';
import { Readable } from 'stream';

export const runtime = 'nodejs';

export async function POST() {
  try {
    await requireAdmin();

    if (!isMongoDbConfigured()) {
      return NextResponse.json({
        success: false,
        message: 'MONGODB_URI is not set in environment variables.',
      }, { status: 500 });
    }

    const testResults = {
      mongoDbAtlas: false,
      gridFsWrite: false,
      gridFsRead: false,
      gridFsDelete: false,
    };

    // 1. Connect MongoDB
    const db = await getMongoDb();
    testResults.mongoDbAtlas = true;

    // 2. Test GridFS Write
    const bucket = await getGridFSBucket();
    const testContent = Buffer.from(`GridFS Storage Self-Test — ${new Date().toISOString()}`);
    const uploadStream = bucket.openUploadStream('system-health-check.txt', {
      metadata: { contentType: 'text/plain', test: true },
    });

    const readable = Readable.from(testContent);
    await new Promise<void>((resolve, reject) => {
      readable.pipe(uploadStream);
      uploadStream.on('finish', () => resolve());
      uploadStream.on('error', (err) => reject(err));
    });

    const testFileId = uploadStream.id;
    testResults.gridFsWrite = true;

    // 3. Test GridFS Read
    const downloadStream = bucket.openDownloadStream(testFileId as ObjectId);
    const chunks: Buffer[] = [];

    await new Promise<void>((resolve, reject) => {
      downloadStream.on('data', (chunk) => chunks.push(Buffer.from(chunk)));
      downloadStream.on('end', () => resolve());
      downloadStream.on('error', (err) => reject(err));
    });

    const readString = Buffer.concat(chunks).toString();
    if (readString.includes('GridFS Storage Self-Test')) {
      testResults.gridFsRead = true;
    }

    // 4. Test GridFS Delete
    await bucket.delete(testFileId as ObjectId);
    testResults.gridFsDelete = true;

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      results: testResults,
      message: 'MongoDB Atlas & GridFS read/write/delete operational.',
    });
  } catch (error: any) {
    console.error('[Storage Self-Test Error]:', error);
    if (error?.message === 'UNAUTHORIZED_ADMIN') {
      return NextResponse.json({ error: 'Forbidden. Unauthorized admin.' }, { status: 403 });
    }
    return NextResponse.json(
      { error: `GRIDFS_TEST_FAILED: ${error?.message || error}` },
      { status: 500 }
    );
  }
}
