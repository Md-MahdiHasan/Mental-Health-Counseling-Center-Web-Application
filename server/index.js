import express from 'express';
import dotenv from 'dotenv';
import cors from 'cors';
import cookieParser from 'cookie-parser';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import { connectWithRetry, dbStatus } from './config/db.js';
import { UPLOAD_DIR } from './middleware/upload.js';
import { startJobs, expireStaleRequests } from './jobs/maintenance.js';
import authRoutes from './routes/auth.route.js';
import accountRoutes from './routes/account.route.js';
import publicRoutes from './routes/public.route.js';
import patientRoutes from './routes/patient.route.js';
import counselorRoutes from './routes/counselor.route.js';
import adminRoutes from './routes/admin.route.js';
import messageRoutes from './routes/message.route.js';
import notificationRoutes from './routes/notification.route.js';

dotenv.config();
const __dirname = path.dirname(fileURLToPath(import.meta.url));

const app = express();
app.disable('x-powered-by');
app.set('trust proxy', 1); // correct protocol/IP behind hosting proxies (Render, etc.)
app.use(express.json({ limit: '1mb' }));
app.use(cookieParser());

const allowedOrigins = (process.env.CLIENT_URL || 'http://localhost:5173').split(',').map((s) => s.trim());
// CORS only matters for the API. Same-origin requests (e.g. the built React app served by this
// server) are always allowed; other origins must be listed in CLIENT_URL. Unknown origins are
// simply not given CORS headers (the browser then blocks them) instead of causing a 500 error.
app.use('/api', (req, res, next) => cors({
  origin: (origin, cb) => cb(null, !origin || allowedOrigins.includes(origin) || origin === `${req.protocol}://${req.get('host')}`),
  credentials: true,
})(req, res, next));
app.use((req, res, next) => {
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.setHeader('X-Frame-Options', 'DENY');
  res.setHeader('Referrer-Policy', 'same-origin');
  next();
});

app.use('/uploads', express.static(UPLOAD_DIR, { maxAge: '7d' }));

app.get('/api/health', (req, res) => res.json({
  success: dbStatus.connected,
  status: dbStatus.connected ? 'ok' : 'database not connected',
  ...(dbStatus.error ? { databaseError: dbStatus.error } : {}),
  time: new Date().toISOString(),
}));
app.use('/api', (req, res, next) => (dbStatus.connected ? next() : res.status(503).json({
  success: false, statusCode: 503, message: 'The database is not connected yet. Please try again shortly.',
})));
app.use('/api/auth', authRoutes);
app.use('/api/account', accountRoutes);
app.use('/api/counselors', publicRoutes);
app.use('/api/patient', patientRoutes);
app.use('/api/counselor', counselorRoutes);
app.use('/api/admin', adminRoutes);
app.use('/api/messages', messageRoutes);
app.use('/api/notifications', notificationRoutes);
app.use('/api', (req, res) => res.status(404).json({ success: false, statusCode: 404, message: 'API route not found' }));

// In production, serve the built React app from client/dist
const clientDist = path.join(__dirname, '..', 'client', 'dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (req, res) => res.sendFile(path.join(clientDist, 'index.html')));
}

// Central error handler (same response shape as the original project)
// eslint-disable-next-line no-unused-vars
app.use((err, req, res, next) => {
  let statusCode = err.statusCode || 500;
  let message = err.message || 'Internal Server Error';
  if (err.name === 'ValidationError') { statusCode = 400; message = Object.values(err.errors).map((e) => e.message).join(', '); }
  if (err.name === 'CastError') { statusCode = 400; message = `Invalid value for ${err.path}`; }
  if (err.code === 11000) { statusCode = 409; message = 'That record already exists'; }
  if (err.name === 'MulterError') { statusCode = 400; message = err.code === 'LIMIT_FILE_SIZE' ? 'Image must be smaller than 3 MB' : err.message; }
  if (statusCode === 500) console.error(err);
  res.status(statusCode).json({ success: false, statusCode, message: statusCode === 500 && process.env.NODE_ENV === 'production' ? 'Internal Server Error' : message });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Serenade Space API listening on http://localhost:${PORT}`));

connectWithRetry(async () => {
  // On hosts without a shell (e.g. Render free plan), set SEED_DEMO=true to load demo data on the first start.
  if (process.env.SEED_DEMO === 'true') {
    const { default: Admin } = await import('./models/admin.model.js');
    if (!(await Admin.countDocuments())) {
      const { spawnSync } = await import('child_process');
      console.log('SEED_DEMO=true and the database is empty: loading demo data...');
      spawnSync(process.execPath, [path.join(__dirname, 'seed.js')], { stdio: 'inherit', env: process.env });
    }
  }
  await expireStaleRequests().catch(() => {});
  startJobs();
});
