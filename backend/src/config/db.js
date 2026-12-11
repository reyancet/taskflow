import mongoose from 'mongoose';

let cached = globalThis.__taskflowMongoose;
if (!cached) {
  cached = globalThis.__taskflowMongoose = {
    conn: null,
    promise: null,
    uri: null,
  };
}

export async function connectDB(uri) {
  const mongoUri = uri || process.env.MONGODB_URI;
  if (!mongoUri) {
    throw new Error('MONGODB_URI environment variable is required');
  }

  if (mongoose.connection.readyState === 1 && cached.uri === mongoUri) {
    return mongoose.connection;
  }

  if (
    !cached.promise ||
    cached.uri !== mongoUri ||
    mongoose.connection.readyState === 0
  ) {
    mongoose.set('strictQuery', true);
    cached.uri = mongoUri;
    cached.promise = mongoose
      .connect(mongoUri, { bufferCommands: false })
      .then((m) => {
        cached.conn = m.connection;
        return m.connection;
      })
      .catch((err) => {
        cached.promise = null;
        cached.conn = null;
        throw err;
      });
  }

  return cached.promise;
}
