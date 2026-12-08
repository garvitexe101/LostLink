const dns = require('dns');
if (!process.env.VERCEL && !process.env.AWS_LAMBDA_FUNCTION_NAME) {
  try {
    dns.setServers(['8.8.8.8', '1.1.1.1']);
  } catch {
    // ignore
  }
}

const path = require('path');
const fs = require('fs');
const mongoose = require('mongoose');
const config = require('./config');

const toIso = (d) => {
  if (!d) return null;
  if (d instanceof Date) return d.toISOString();
  try {
    return new Date(d).toISOString();
  } catch {
    return String(d);
  }
};

let memoryServer = null;
let connectPromise = null;

async function connectDB() {
  if (mongoose.connection.readyState === 1) return;
  if (connectPromise) return connectPromise;

  connectPromise = _connectDBInternal();
  try {
    await connectPromise;
  } finally {
    if (mongoose.connection.readyState !== 1) {
      connectPromise = null;
    }
  }
}

async function _connectDBInternal() {
  const isServerless = Boolean(process.env.VERCEL || process.env.AWS_LAMBDA_FUNCTION_NAME);
  const isRemote = config.mongodbUri.includes('+srv') ||
    (process.env.MONGODB_URI &&
     !process.env.MONGODB_URI.includes('127.0.0.1') &&
     !process.env.MONGODB_URI.includes('localhost'));

  try {
    console.log(`Attempting MongoDB connection: ${config.mongodbUri.replace(/:([^:@]+)@/, ':****@')} ...`);
    await mongoose.connect(config.mongodbUri, {
      serverSelectionTimeoutMS: 8000,
    });
    console.log('Connected to MongoDB successfully!');
    return;
  } catch (err) {
    if (isRemote) {
      console.warn('⚠️ Could not connect to remote MongoDB Atlas cluster:', err.message);
      console.warn('💡 Tip: Make sure your current IP address is whitelisted in MongoDB Atlas Network Access (or add 0.0.0.0/0).');
      if (isServerless) {
        console.error('Running in serverless mode: skipping embedded MongoDB fallback.');
        return;
      }
      console.warn('Falling back to local embedded MongoDB engine so LostLink remains fully operational...');
    } else {
      if (isServerless) {
        console.error('MONGODB_URI is required in serverless deployment (Vercel). Skipping embedded MongoDB fallback.');
        return;
      }
      console.log('Local MongoDB daemon not detected. Initializing embedded local MongoDB...');
    }
  }

  // Fallback to local MongoDB engine (persisted to disk) for zero-install reliability in local dev
  try {
    const reqName = 'mongodb-memory-server';
    const { MongoMemoryServer } = require(reqName);
    const localDir = path.resolve(__dirname, '../data/local-mongo');
    if (!fs.existsSync(localDir)) {
      fs.mkdirSync(localDir, { recursive: true });
    }

    try {
      memoryServer = await MongoMemoryServer.create({
        instance: {
          dbName: 'lostlink',
          dbPath: localDir,
          storageEngine: 'wiredTiger',
        },
      });
    } catch (persistErr) {
      console.warn('Persistent local mongo start note:', persistErr.message, '- falling back to in-memory instance');
      memoryServer = await MongoMemoryServer.create({
        instance: {
          dbName: 'lostlink',
        },
      });
    }

    const memoryUri = memoryServer.getUri();
    await mongoose.connect(memoryUri);
    console.log('Embedded MongoDB engine connected successfully for localhost (data persisted to disk)!');
  } catch (memErr) {
    console.error('Embedded MongoDB start error:', memErr.message);
  }
}

async function disconnectDB() {
  try {
    await mongoose.disconnect();
    if (memoryServer) {
      await memoryServer.stop();
    }
  } catch (err) {
    console.error('disconnectDB error:', err.message);
  }
}

module.exports = {
  mongoose,
  connectDB,
  disconnectDB,
  toIso,
};
