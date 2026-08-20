import { MongoClient, Db } from 'mongodb';

let client: MongoClient | null = null;
let db: Db | null = null;

export async function connectToDatabase(): Promise<Db | null> {
  if (db) return db;

  const uri = process.env.MONGODB_URI;
  if (!uri) {
    console.error('[DB ERROR] MONGODB_URI is not defined. Database persistence is disabled.');
    return null;
  }

  try {
    client = new MongoClient(uri);
    await client.connect();
    db = client.db();
    console.log('[DB] MongoDB connected');
    return db;
  } catch (error) {
    console.error('[DB ERROR] Failed to connect to MongoDB:', error);
    client = null;
    db = null;
    return null;
  }
}

export function getDatabase(): Db | null {
  return db;
}

export async function closeDatabase(): Promise<void> {
  if (client) {
    await client.close();
    client = null;
    db = null;
    console.log('[DB] MongoDB connection closed');
  }
}
