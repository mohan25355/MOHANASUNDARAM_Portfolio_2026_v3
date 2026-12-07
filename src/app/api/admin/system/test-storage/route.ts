import { guardAdminApi } from '@/lib/auth/adminApiHelper';
import { noStoreJson } from '@/lib/auth/csrf';
import { getMongoDb, isMongoDbConfigured } from '@/lib/mongodb/client';
import { getGridFSBucket } from '@/lib/mongodb/gridfs';
import { ObjectId } from 'mongodb';
import { Readable } from 'stream';

export const runtime = 'nodejs';

export async function POST(request: Request) {
  const guard = await guardAdminApi(request, { minRole: 'Super Admin' });
  if (!guard.ok) return guard.response;

  try {
    if (!isMongoDbConfigured()) {
      return noStoreJson(
        {
          success: false,
          message: 'MONGODB_URI is not set in environment variables.',
        },
        { status: 503 }
      );
    }

    const testResults = {
      mongoDbAtlas: false,
      gridFsWrite: false,
      gridFsRead: false,
      gridFsDelete: false,
    };

    await getMongoDb();
    testResults.mongoDbAtlas = true;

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

    await bucket.delete(testFileId as ObjectId);
    testResults.gridFsDelete = true;

    return noStoreJson({
      success: true,
      timestamp: new Date().toISOString(),
      results: testResults,
      message: 'MongoDB Atlas & GridFS read/write/delete operational.',
    });
  } catch {
    return noStoreJson({ error: 'GRIDFS_TEST_FAILED' }, { status: 500 });
  }
}
