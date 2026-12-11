import express from 'express';
import cors from 'cors';
import healthRouter from './routes/health.js';
import authRouter from './routes/auth.js';
import projectsRouter from './routes/projects.js';
import tasksRouter from './routes/tasks.js';
import dashboardRouter from './routes/dashboard.js';
import { errorHandler, notFoundHandler } from './middleware/errorHandler.js';

export function createApp() {
  const app = express();

  const rawOrigin = process.env.CLIENT_ORIGIN || 'http://localhost:5173';
  const allowedOrigins = rawOrigin
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  app.use(
    cors((req, callback) => {
      const origin = req.headers.origin;
      if (!origin) {
        return callback(null, { origin: true, credentials: true });
      }

      const normalizedOrigin = origin.replace(/\/+$/, '');
      const host = req.headers.host;
      const isSameHost =
        Boolean(host) &&
        (normalizedOrigin === `https://${host}` ||
          normalizedOrigin === `http://${host}`);

      if (allowedOrigins.includes(normalizedOrigin) || isSameHost) {
        return callback(null, { origin: true, credentials: true });
      }

      return callback(new Error(`CORS origin denied: ${origin}`));
    })
  );

  app.use(express.json({ limit: '1mb' }));

  app.get('/', (_req, res) => {
    res.json({
      status: 'ok',
      service: 'taskflow-api',
      health: '/api/health',
    });
  });

  app.use('/api/health', healthRouter);
  app.use('/api/auth', authRouter);
  app.use('/api/projects', projectsRouter);
  app.use('/api/tasks', tasksRouter);
  app.use('/api/dashboard', dashboardRouter);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}
