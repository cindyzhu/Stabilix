import { createApp } from './app';
import { initSchema } from './db/schema';
import { startAlertCron } from './services/alert';
import { startWeeklyReportCron } from './services/weekly-report';

const PORT = process.env.PORT || 3088;

// Initialize database schema
initSchema();
console.log('[DB] Schema initialized');

// Start cron jobs
startAlertCron();
startWeeklyReportCron();

// Start server
const app = createApp();
app.listen(PORT, () => {
  console.log(`[Server] Monitor server running on http://localhost:${PORT}`);
  console.log(`[Server] Report endpoint: POST http://localhost:${PORT}/api/report`);
  console.log(`[Server] Health check: http://localhost:${PORT}/health`);
});
