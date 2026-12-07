import 'server-only';
import { MongoClient, Db } from 'mongodb';

let client: MongoClient | null = null;
let clientPromise: Promise<MongoClient> | null = null;

declare global {
  var _mongoClientPromise: Promise<MongoClient> | undefined;
}

export function isMongoDbConfigured(): boolean {
  return Boolean((process.env.MONGODB_URI || '').trim());
}

export async function getMongoClient(): Promise<MongoClient> {
  const uri = (process.env.MONGODB_URI || '').trim();
  if (!uri) {
    throw new Error('MONGODB_CONFIG_MISSING: MONGODB_URI environment variable is not defined.');
  }

  const options = {
    maxPoolSize: 10,
    serverSelectionTimeoutMS: 5000,
    connectTimeoutMS: 5000,
  };

  if (process.env.NODE_ENV === 'development') {
    if (!global._mongoClientPromise) {
      client = new MongoClient(uri, options);
      global._mongoClientPromise = client.connect().catch((err) => {
        global._mongoClientPromise = undefined;
        throw err;
      });
    }
    return global._mongoClientPromise;
  }

  if (!clientPromise) {
    client = new MongoClient(uri, options);
    clientPromise = client.connect().catch((err) => {
      // Reset cached promise on connection error so subsequent serverless invocations can retry
      clientPromise = null;
      throw err;
    });
  }
  return clientPromise;
}

export async function getMongoDb(): Promise<Db> {
  const dbName = (process.env.MONGODB_DB || 'portfolio').trim() || 'portfolio';
  const connectedClient = await getMongoClient();
  return connectedClient.db(dbName);
}
