import mongoose from 'mongoose';
import { env } from './env.js';

let memoryServer: { stop: () => Promise<boolean>; getUri: () => string } | null = null;

export async function connectDatabase(overrideUri?: string): Promise<string> {
  const uri = overrideUri ?? env.MONGODB_URI;

  if (uri && !(env.USE_MEMORY_DB && env.NODE_ENV !== 'production')) {
    await mongoose.connect(uri);
    return uri;
  }

  if (env.NODE_ENV === 'production') {
    throw new Error('Refusing to start in-memory MongoDB in production. Set MONGODB_URI.');
  }

  // Lazy-import mongodb-memory-server only in dev/test so production builds never depend on it
  const { MongoMemoryServer } = await import('mongodb-memory-server');
  const instance = await MongoMemoryServer.create({
    instance: { dbName: 'beforeyoubuy' },
  });
  memoryServer = instance;
  const memUri = instance.getUri();
  await mongoose.connect(memUri);
  if (env.NODE_ENV !== 'test') {
    console.warn(
      '[BeforeYouBuy] MONGODB_URI not set — running with temporary in-memory MongoDB for local development.'
    );
  }
  return memUri;
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
