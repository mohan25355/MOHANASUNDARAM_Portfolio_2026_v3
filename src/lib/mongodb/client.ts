import 'server-only';
import { MongoClient, Db } from 'mongodb';

declare global {
  var _mongoClientPromise: Promise<MongoClient> | undefined;
  var _mongoClientInstance: MongoClient | undefined;
}

function stripSurroundingQuotes(value: string): string {
  const trimmed = value.trim();
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"')) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'"))
  ) {
    return trimmed.slice(1, -1).trim();
  }
  return trimmed;
}

export function isMongoDbConfigured(): boolean {
  return Boolean(stripSurroundingQuotes(process.env.MONGODB_URI || ''));
}

export function getMongoDbName(): string {
  return stripSurroundingQuotes(process.env.MONGODB_DB || 'portfolio') || 'portfolio';
}

export async function getMongoClient(): Promise<MongoClient> {
  const uri = stripSurroundingQuotes(process.env.MONGODB_URI || '');
  if (!uri) {
    throw new Error('MONGODB_CONFIG_MISSING: MONGODB_URI environment variable is not defined.');
  }

  // Reuse global singleton across both development HMR and Vercel serverless warm invocations
  if (!global._mongoClientPromise) {
    const client = new MongoClient(uri, {
      maxPoolSize: 10,
      minPoolSize: 0,
      serverSelectionTimeoutMS: 5000,
      connectTimeoutMS: 5000,
      socketTimeoutMS: 20000,
    });
    global._mongoClientInstance = client;
    global._mongoClientPromise = client.connect().catch((err) => {
      global._mongoClientPromise = undefined;
      global._mongoClientInstance = undefined;
      throw err;
    });
  }

  return global._mongoClientPromise;
}

export async function getMongoDb(): Promise<Db> {
  const connectedClient = await getMongoClient();
  return connectedClient.db(getMongoDbName());
}
