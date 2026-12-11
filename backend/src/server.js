import 'dotenv/config';
import { createApp } from './app.js';
import { connectDB } from './config/db.js';
import { getJwtSecret } from './middleware/auth.js';

const PORT = Number(process.env.PORT) || 5000;

async function startServer() {
  getJwtSecret();
  await connectDB(process.env.MONGODB_URI);

  const app = createApp();
  app.listen(PORT, () => {
    console.log(`TaskFlow API listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start TaskFlow backend:', err.message);
  process.exit(1);
});
