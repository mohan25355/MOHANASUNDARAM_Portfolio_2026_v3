import { guardAdminApi } from '@/lib/auth/adminApiHelper';
import { noStoreJson } from '@/lib/auth/csrf';
import { isAuthSystemConfigured } from '@/lib/auth/session';
import { getAdminAuth, isFirebaseAdminConfigured } from '@/lib/firebase/admin';
import { getMongoDb, isMongoDbConfigured } from '@/lib/mongodb/client';
import { getCollectionHealthSummary } from '@/lib/mongodb/collections';
import { getGridFSBucket } from '@/lib/mongodb/gridfs';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const guard = await guardAdminApi(request);
  if (!guard.ok) return guard.response;

  try {
    const adminUser = guard.admin;

    const statusResults = {
      sessionAuth: {
        connected: isAuthSystemConfigured() && Boolean(getAdminAuth()),
        label: 'Firebase Authentication + Server Session',
        message: `Authenticated as ${adminUser.email || adminUser.uid} [${adminUser.role}] (8h HTTP-only HMAC + MongoDB session)`,
      },
      rateLimiter: {
        connected: isMongoDbConfigured(),
        label: 'Persistent Login Rate Limiter',
        message: isMongoDbConfigured()
          ? 'MongoDB auth_rate_limits active (5 attempts / 15 min)'
          : 'MONGODB_URI not configured',
      },
      adminSdk: {
        connected: isFirebaseAdminConfigured(),
        label: 'Firebase Admin SDK (Auth)',
      },
      mongoDbAtlas: {
        connected: false,
        label: 'MongoDB Atlas (Application DB)',
        message: '',
        collections: {} as Record<string, number>,
      },
      gridFsBucket: {
        connected: false,
        label: 'MongoDB GridFS Bucket (portfolioMedia)',
        message: '',
      },
    };

    if (isMongoDbConfigured()) {
      try {
        const db = await getMongoDb();
        await db.command({ ping: 1 });
        const collections = await getCollectionHealthSummary();
        statusResults.mongoDbAtlas.connected = true;
        statusResults.mongoDbAtlas.collections = collections;
        statusResults.mongoDbAtlas.message = `Connected to database: ${db.databaseName} (${Object.keys(collections).length} collections ready)`;

        const bucket = await getGridFSBucket();
        const filesCount = await bucket.find({}).toArray();
        statusResults.gridFsBucket.connected = true;
        statusResults.gridFsBucket.message = `Bucket ready (${filesCount.length} files stored)`;
      } catch (err: any) {
        statusResults.mongoDbAtlas.message = err instanceof Error ? err.name : 'MongoDB connection error';
        statusResults.gridFsBucket.message = err instanceof Error ? err.name : 'GridFS bucket error';
      }
    } else {
      statusResults.mongoDbAtlas.message = 'MONGODB_URI not configured in server environment';
      statusResults.gridFsBucket.message = 'MONGODB_URI not configured in server environment';
    }

    return noStoreJson({
      success: true,
      timestamp: new Date().toISOString(),
      status: statusResults,
    });
  } catch {
    return noStoreJson({ error: 'Internal server error' }, { status: 500 });
  }
}
