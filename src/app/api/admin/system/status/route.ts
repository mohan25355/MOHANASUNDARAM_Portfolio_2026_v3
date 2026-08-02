import { NextResponse } from 'next/server';
import { requireAdmin } from '@/lib/firebase/authServer';
import { adminAuth, adminRtdb, isFirebaseAdminConfigured } from '@/lib/firebase/admin';
import { getMongoDb, isMongoDbConfigured } from '@/lib/mongodb/client';
import { getGridFSBucket } from '@/lib/mongodb/gridfs';

export const runtime = 'nodejs';

export async function GET() {
  try {
    const adminUser = await requireAdmin();

    const statusResults = {
      firebaseClient: { connected: true, label: 'Firebase Web Client' },
      adminAuth: { connected: Boolean(adminAuth), label: 'Firebase Admin Auth' },
      adminAuthorization: {
        connected: Boolean(adminUser && adminUser.uid),
        label: 'Admin Authorization',
        uid: adminUser.uid,
      },
      adminSdk: { connected: isFirebaseAdminConfigured(), label: 'Firebase Admin SDK Credentials' },
      realtimeDatabase: { connected: false, label: 'Realtime Database (Server connection)', message: '' },
      mongoDbAtlas: { connected: false, label: 'MongoDB Atlas', message: '' },
      gridFsBucket: { connected: false, label: 'MongoDB GridFS Bucket (portfolioMedia)', message: '' },
      firebaseStorage: { connected: true, label: 'Firebase Storage', message: 'NOT USED (Migrated to MongoDB GridFS)' },
    };

    // Test Server-side Realtime Database Connectivity via Admin SDK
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
    }

    // Test MongoDB Atlas & GridFS Bucket Connectivity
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

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      status: statusResults,
    });
  } catch (error: any) {
    if (error?.message === 'UNAUTHORIZED_ADMIN') {
      return NextResponse.json({ error: 'Forbidden. Unauthorized admin.' }, { status: 403 });
    }
    return NextResponse.json({ error: error?.message || 'Internal server error' }, { status: 500 });
  }
}
