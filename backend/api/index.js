import 'dotenv/config';
import { createApp } from '../src/app.js';
import { connectDB } from '../src/config/db.js';
import { getJwtSecret } from '../src/middleware/auth.js';

const app = createApp();

export default async function handler(req, res) {
  try {
    getJwtSecret();
    await connectDB(process.env.MONGODB_URI);
    return app(req, res);
  } catch (err) {
    console.error('Vercel handler initialization error:', err);
    return res.status(500).json({
      error: err.message || 'Server initialization failed',
    });
  }
}
