import dns from 'node:dns';
dns.setServers(['8.8.8.8','1.1.1.1']);
import 'dotenv/config';
import mongoose from 'mongoose';
import { mkdirSync } from 'fs';
import { homedir } from 'os';
import { join } from 'path';

// Online: set MONGO_URI in .env. Without it, a local database is used.
export async function connect() {
  let uri = process.env.MONGO_URI;
  let local;
  if (!uri) {
    const { MongoMemoryServer } = await import('mongodb-memory-server');
    // Kept on this PC, not on the network drive, so data survives restarts
    const dbPath = join(homedir(), 'article-app-data');
    mkdirSync(dbPath, { recursive: true });
    console.log('Starting local database (first run downloads MongoDB, please wait)...');
    local = await MongoMemoryServer.create({ instance: { dbPath, storageEngine: 'wiredTiger' } });
    uri = local.getUri('articleapp');
    console.log('Local data folder:', dbPath);
  }
  await mongoose.connect(uri);
  return async () => { await mongoose.disconnect(); await local?.stop(); };
}
