import { MongoClient } from 'mongodb';

const MONGO_URI =
  process.env.MONGO_URI || 'mongodb://127.0.0.1:27017';

const DB_NAME =
  process.env.MONGO_DB || 'crazy_running_pa3';

const client = new MongoClient(MONGO_URI, {
  maxPoolSize: 10,
  minPoolSize: 0,
  serverSelectionTimeoutMS: 5000,
  connectTimeoutMS: 5000,
});

let connectionPromise = null;

export async function getDb() {
  if (!connectionPromise) {
    connectionPromise = client.connect().catch(error => {
      connectionPromise = null;
      throw error;
    });
  }

  await connectionPromise;

  return client.db(DB_NAME);
}

export async function closeDatabase() {
  await client.close();
  connectionPromise = null;
}
