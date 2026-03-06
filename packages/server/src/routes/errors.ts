import { Router, Request, Response } from 'express';
import { getErrorOverview, getErrorTrend, getErrorDetail } from '../db/queries';
import { restoreStack } from '../services/sourcemap';

const router = Router();

// GET /api/errors/overview?appId=x&from=&to=
router.get('/overview', (req: Request, res: Response) => {
  try {
    const { appId, from, to } = req.query as { appId: string; from: string; to: string };

    if (!appId) {
      res.status(400).json({ error: 'Missing appId' });
      return;
    }

    const fromDate = from || new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const toDate = to || new Date().toISOString();

    const overview = getErrorOverview(appId, fromDate, toDate);
    res.json(overview);
  } catch (error) {
    console.error('[Errors] Overview error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/errors/trend?appId=x&from=&to=&interval=1h
router.get('/trend', (req: Request, res: Response) => {
  try {
    const { appId, from, to, interval } = req.query as {
      appId: string;
      from: string;
      to: string;
      interval: string;
    };

    if (!appId) {
      res.status(400).json({ error: 'Missing appId' });
      return;
    }

    const fromDate = from || new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const toDate = to || new Date().toISOString();

    const trend = getErrorTrend(appId, fromDate, toDate, interval || '1h');
    res.json({ data: trend });
  } catch (error) {
    console.error('[Errors] Trend error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/errors/:fingerprint?appId=x
router.get('/:fingerprint', async (req: Request, res: Response) => {
  try {
    const { fingerprint } = req.params;
    const { appId } = req.query as { appId: string };

    if (!appId) {
      res.status(400).json({ error: 'Missing appId' });
      return;
    }

    const detail = getErrorDetail(appId as string, fingerprint as string);

    // 自动还原 source map 堆栈
    let restoredStack = detail.stack;
    const firstSample = detail.samples[0];
    const version = firstSample?.version;
    if (version && detail.stack) {
      try {
        restoredStack = await restoreStack(appId, version, detail.stack);
      } catch {
        // 还原失败保留原始堆栈
      }
    }

    res.json({
      ...detail,
      stack: restoredStack,
      originalStack: detail.stack !== restoredStack ? detail.stack : undefined,
    });
  } catch (error) {
    console.error('[Errors] Detail error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export { router as errorsRouter };
