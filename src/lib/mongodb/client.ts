import 'server-only';
import { MongoClient, Db } from 'mongodb';

declare global {
  var _mongoClientPromise: Promise<MongoClient> | undefined;
  var _mongoClientInstance: MongoClient | undefined;
}

export type MongoErrorCode =
  | 'MONGODB_CONFIG_MISSING'
  | 'MONGODB_URI_INVALID'
  | 'MONGODB_AUTH_FAILED'
  | 'MONGODB_DNS_FAILED'
  | 'MONGODB_NETWORK_OR_TLS_FAILED'
  | 'MONGODB_CONNECTION_FAILED';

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

export function sanitizeMongoErrorForLog(err: unknown): string {
  if (!(err instanceof Error)) return 'UnknownMongoError';
  const code = (err as any)?.code !== undefined ? ` code=${String((err as any).code)}` : '';
  const sanitizedMsg = (err.message || '')
    .replace(/mongodb(\+srv)?:\/\/[^@\s]+@/gi, 'mongodb$1://<redacted>@')
    .slice(0, 180);
  return `${err.name}${code}: ${sanitizedMsg}`;
}

export function classifyMongoError(err: unknown): MongoErrorCode {
  if (!(err instanceof Error)) return 'MONGODB_CONNECTION_FAILED';
  const name = err.name || '';
  const msg = (err.message || '').toLowerCase();
  const code = (err as any)?.code;

  if (msg.includes('mongodb_config_missing')) {
    return 'MONGODB_CONFIG_MISSING';
  }
  if (
    name === 'MongoParseError' ||
    msg.includes('invalid scheme') ||
    msg.includes('expected connection string') ||
    msg.includes('unescaped')
  ) {
    return 'MONGODB_URI_INVALID';
  }
  if (
    code === 8000 ||
    code === 18 ||
    msg.includes('bad auth') ||
    msg.includes('authentication failed') ||
    msg.includes('auth failed')
  ) {
    return 'MONGODB_AUTH_FAILED';
  }
  if (
    msg.includes('enotfound') ||
    msg.includes('querysrv') ||
    msg.includes('eai_again')
  ) {
    return 'MONGODB_DNS_FAILED';
  }
  if (
    name === 'MongoServerSelectionError' ||
    name === 'MongoNetworkTimeoutError' ||
    name === 'MongoNetworkError' ||
    msg.includes('timed out') ||
    msg.includes('tlsv1') ||
    msg.includes('ssl') ||
    msg.includes('econnrefused')
  ) {
    return 'MONGODB_NETWORK_OR_TLS_FAILED';
  }
  return 'MONGODB_CONNECTION_FAILED';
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
      console.error('[MongoDB] Connection failed:', sanitizeMongoErrorForLog(err));
      global._mongoClientPromise = undefined;
      global._mongoClientInstance = undefined;
      client.close().catch(() => {});
      throw err;
    });
  }

  return global._mongoClientPromise;
}

export async function getMongoDb(): Promise<Db> {
  const connectedClient = await getMongoClient();
  return connectedClient.db(getMongoDbName());
}
