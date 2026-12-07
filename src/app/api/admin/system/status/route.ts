import { guardAdminApi } from '@/lib/auth/adminApiHelper';
import { noStoreJson } from '@/lib/auth/csrf';
import { isAuthSystemConfigured } from '@/lib/auth/session';
import { adminRtdb, isFirebaseAdminConfigured } from '@/lib/firebase/admin';
import { getMongoDb, isMongoDbConfigured } from '@/lib/mongodb/client';
import { getGridFSBucket } from '@/lib/mongodb/gridfs';

export const runtime = 'nodejs';

export async function GET(request: Request) {
  const guard = await guardAdminApi(request);
  if (!guard.ok) return guard.response;

  try {
    const adminUser = guard.admin;

    const statusResults = {
      sessionAuth: {
        connected: isAuthSystemConfigured(),
        label: 'Standalone Server Session Auth',
        message: `Authenticated as ${adminUser.username} (8h HTTP-only HMAC + MongoDB session)`,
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
        label: 'Firebase Admin SDK (RTDB)',
      },
      realtimeDatabase: {
        connected: false,
        label: 'Realtime Database (Server connection)',
        message: '',
      },
      mongoDbAtlas: {
        connected: false,
        label: 'MongoDB Atlas',
        message: '',
      },
      gridFsBucket: {
        connected: false,
        label: 'MongoDB GridFS Bucket (portfolioMedia)',
        message: '',
      },
      firebaseStorage: {
        connected: true,
        label: 'Firebase Storage',
        message: 'NOT USED (Migrated to MongoDB GridFS)',
      },
    };

    if (adminRtdb) {
      try {
        const snap = await adminRtdb.ref('site/profile').get();
        statusResults.realtimeDatabase.connected = true;
        statusResults.realtimeDatabase.message = snap.exists()
          ? 'Connected & verified server read access.'
          : 'Connected (Empty profile path).';
      } catch (err: any) {
        statusResults.realtimeDatabase.message = err?.message || 'Database read error';
      }
    } else {
      statusResults.realtimeDatabase.message = 'Firebase Admin RTDB credentials not configured';
    }

    if (isMongoDbConfigured()) {
      try {
        const db = await getMongoDb();
        statusResults.mongoDbAtlas.connected = true;
        statusResults.mongoDbAtlas.message = `Connected to database: ${db.databaseName}`;

        const bucket = await getGridFSBucket();
        const filesCount = await bucket.find({}).toArray();
        statusResults.gridFsBucket.connected = true;
        statusResults.gridFsBucket.message = `Bucket ready (${filesCount.length} files stored)`;
      } catch (err: any) {
        statusResults.mongoDbAtlas.message = err?.message || 'MongoDB connection error';
        statusResults.gridFsBucket.message = err?.message || 'GridFS bucket error';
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
