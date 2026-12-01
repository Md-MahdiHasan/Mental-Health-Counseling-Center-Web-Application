import mongoose from 'mongoose';

export const dbStatus = { connected: false, error: null };

// Connects to MongoDB. On failure the server keeps running (instead of crash-looping on hosts like
// Render) and reports the problem at GET /api/health, then keeps retrying every 15 seconds.
export default async function connectDB() {
  const uri = process.env.MONGO_URI || 'mongodb://127.0.0.1:27017/counseling-center-db';
  try {
    await mongoose.connect(uri, { serverSelectionTimeoutMS: 15000 });
    dbStatus.connected = true;
    dbStatus.error = null;
    console.log(`MongoDB connected: ${mongoose.connection.host}/${mongoose.connection.name}`);
    return true;
  } catch (err) {
    // Never expose the connection string (it contains the password).
    dbStatus.error = String(err.message || err).replace(/mongodb(\+srv)?:\/\/\S+/g, '[connection string hidden]');
    console.error('MongoDB connection failed:', dbStatus.error);
    console.error('Check MONGO_URI (see README) and, on MongoDB Atlas, Network Access (allow 0.0.0.0/0).');
    if (process.argv[1]?.endsWith('seed.js')) process.exit(1);
    return false;
  }
}

export async function connectWithRetry(onConnected) {
  if (await connectDB()) return onConnected();
  const timer = setInterval(async () => {
    if (await connectDB()) { clearInterval(timer); onConnected(); }
  }, 15000);
}
