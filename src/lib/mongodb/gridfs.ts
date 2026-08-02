import 'server-only';
import { GridFSBucket } from 'mongodb';
import { getMongoDb } from './client';

export async function getGridFSBucket(): Promise<GridFSBucket> {
  const db = await getMongoDb();
  return new GridFSBucket(db, {
    bucketName: 'portfolioMedia',
  });
}
