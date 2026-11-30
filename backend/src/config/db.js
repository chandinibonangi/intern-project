const mongoose = require('mongoose');
const path = require('path');

let memoryServer = null;

/**
 * Connects Mongoose to either an external MongoDB instance (MONGO_URI)
 * or an in-memory MongoDB server when USE_IN_MEMORY_DB=true.
 */
async function connectDB() {
  const useInMemory = process.env.USE_IN_MEMORY_DB === 'true';
  const mongoUri = process.env.MONGO_URI;

  if (!useInMemory && mongoUri) {
    try {
      await mongoose.connect(mongoUri, {
        serverSelectionTimeoutMS: 5000,
      });
      console.log(`MongoDB connected: ${mongoose.connection.host}`);
      return { mode: 'external', uri: mongoUri };
    } catch (err) {
      if (process.env.NODE_ENV === 'production') {
        throw err;
      }
      console.warn(
        `Could not connect to MONGO_URI (${err.message}). Falling back to in-memory MongoDB for local development...`
      );
    }
  }

  // In-memory MongoDB fallback for local demo & automated testing
  const { MongoMemoryServer } = require('mongodb-memory-server');
  const downloadDir =
    process.env.MONGOMS_DOWNLOAD_DIR ||
    path.resolve(__dirname, '../../.mongodb-binaries');
  memoryServer = await MongoMemoryServer.create({
    binary: {
      downloadDir,
    },
    instance: {
      launchTimeout: 30000,
    },
  });
  const memUri = memoryServer.getUri();
  await mongoose.connect(memUri);
  console.log(`MongoDB Memory Server started: ${memUri}`);
  return { mode: 'memory', uri: memUri };
}

/**
 * Gracefully disconnects Mongoose and stops any running in-memory server.
 */
async function disconnectDB() {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}

module.exports = {
  connectDB,
  disconnectDB,
};
