import express from 'express';
import cors from 'cors';
import { reportRouter } from './routes/report';
import { sourcemapRouter } from './routes/sourcemap';
import { errorsRouter } from './routes/errors';
import { performanceRouter } from './routes/performance';
import { alertsRouter } from './routes/alerts';
import { recordingRouter } from './routes/recording';
import { requestLogsRouter } from './routes/request-logs';
import { investigationRouter } from './routes/investigation';
import { stabilityRouter } from './routes/stability';
import { postmortemRouter } from './routes/postmortem';

export function createApp() {
  const app = express();

  app.use(cors());
  app.use(express.json({ limit: '10mb' }));
  app.use(express.text({ type: 'text/plain', limit: '10mb' }));

  // Request logging
  app.use((req, _res, next) => {
    if (req.path !== '/health') {
      console.log(`[${new Date().toLocaleTimeString()}] ${req.method} ${req.path}`);
    }
    next();
  });

  // Data ingestion
  app.use('/api/report', reportRouter);
  app.use('/api/report/recording', recordingRouter);
  app.use('/api/report/request-logs', requestLogsRouter);

  // Source map management
  app.use('/api/sourcemap', sourcemapRouter);

  // Dashboard APIs
  app.use('/api/errors', errorsRouter);
  app.use('/api/performance', performanceRouter);
  app.use('/api/alerts', alertsRouter);
  app.use('/api/investigation', investigationRouter);
  app.use('/api/stability', stabilityRouter);
  app.use('/api/postmortems', postmortemRouter);

  // Health check
  app.get('/health', (_req, res) => res.json({ status: 'ok' }));

  return app;
}
