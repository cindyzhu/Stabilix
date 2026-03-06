import { Router, Request, Response } from 'express';
import { getPerformanceOverview, getPerformanceTrend } from '../db/queries';

const router = Router();

// GET /api/performance/overview?appId=x&from=&to=
router.get('/overview', (req: Request, res: Response) => {
  try {
    const { appId, from, to } = req.query as { appId: string; from: string; to: string };

    if (!appId) {
      res.status(400).json({ error: 'Missing appId' });
      return;
    }

    const fromDate = from || new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const toDate = to || new Date().toISOString();

    const overview = getPerformanceOverview(appId, fromDate, toDate);
    res.json(overview);
  } catch (error) {
    console.error('[Performance] Overview error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/performance/trend?appId=x&metric=lcp&from=&to=&interval=1h
router.get('/trend', (req: Request, res: Response) => {
  try {
    const { appId, metric, from, to, interval } = req.query as {
      appId: string;
      metric: string;
      from: string;
      to: string;
      interval: string;
    };

    if (!appId || !metric) {
      res.status(400).json({ error: 'Missing appId or metric' });
      return;
    }

    const fromDate = from || new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const toDate = to || new Date().toISOString();

    const trend = getPerformanceTrend(appId, metric, fromDate, toDate, interval || '1h');
    res.json({ data: trend });
  } catch (error) {
    console.error('[Performance] Trend error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export { router as performanceRouter };
