import { Router, Request, Response } from 'express';
import {
  getStabilityMetrics,
  getStabilityTrend,
  getSlaConfig,
  upsertSlaConfig,
  getSubscriptions,
  createSubscription,
  updateSubscription,
  deleteSubscription,
} from '../db/queries';

const router = Router();

// GET /api/stability/metrics?appId=x&from=&to=
router.get('/metrics', (req: Request, res: Response) => {
  try {
    const { appId, from, to } = req.query as { appId: string; from: string; to: string };

    if (!appId) {
      res.status(400).json({ error: 'Missing appId' });
      return;
    }

    const fromDate = from || new Date(Date.now() - 24 * 60 * 60 * 1000).toISOString();
    const toDate = to || new Date().toISOString();

    // Use custom SLA targets if configured
    const slaConfig = getSlaConfig(appId);
    const slaTargets = slaConfig
      ? { jsErrorRateTarget: slaConfig.js_error_rate_target, apiSuccessRateTarget: slaConfig.api_success_rate_target }
      : undefined;

    const metrics = getStabilityMetrics(appId, fromDate, toDate, slaTargets);
    res.json(metrics);
  } catch (error) {
    console.error('[Stability] Metrics error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/stability/trend?appId=x&from=&to=&interval=1h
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

    const trend = getStabilityTrend(appId, fromDate, toDate, interval || '1h');
    res.json({ data: trend });
  } catch (error) {
    console.error('[Stability] Trend error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ========== SLA Config ==========

// GET /api/stability/sla?appId=x
router.get('/sla', (req: Request, res: Response) => {
  try {
    const { appId } = req.query as { appId: string };
    if (!appId) { res.status(400).json({ error: 'Missing appId' }); return; }

    const config = getSlaConfig(appId);
    res.json(config || { app_id: appId, js_error_rate_target: 0.001, api_success_rate_target: 0.999 });
  } catch (error) {
    console.error('[Stability] SLA config error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/stability/sla
router.put('/sla', (req: Request, res: Response) => {
  try {
    const { appId, jsErrorRateTarget, apiSuccessRateTarget } = req.body;
    if (!appId) { res.status(400).json({ error: 'Missing appId' }); return; }

    const config = upsertSlaConfig(appId, jsErrorRateTarget, apiSuccessRateTarget);
    res.json(config);
  } catch (error) {
    console.error('[Stability] SLA update error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// ========== Subscriptions ==========

// GET /api/stability/subscriptions?appId=x
router.get('/subscriptions', (req: Request, res: Response) => {
  try {
    const { appId } = req.query as { appId: string };
    if (!appId) { res.status(400).json({ error: 'Missing appId' }); return; }

    res.json(getSubscriptions(appId));
  } catch (error) {
    console.error('[Stability] Subscriptions error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/stability/subscriptions
router.post('/subscriptions', (req: Request, res: Response) => {
  try {
    const { appId, name, webhookUrl, webhookType, schedule } = req.body;
    if (!appId || !name || !webhookUrl) {
      res.status(400).json({ error: 'Missing required fields' });
      return;
    }

    const sub = createSubscription({
      app_id: appId,
      name,
      webhook_url: webhookUrl,
      webhook_type: webhookType,
      schedule,
    });
    res.json(sub);
  } catch (error) {
    console.error('[Stability] Create subscription error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/stability/subscriptions/:id
router.put('/subscriptions/:id', (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { enabled } = req.body;
    updateSubscription(id, { enabled });
    res.json({ ok: true });
  } catch (error) {
    console.error('[Stability] Update subscription error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/stability/subscriptions/:id
router.delete('/subscriptions/:id', (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id, 10);
    deleteSubscription(id);
    res.json({ ok: true });
  } catch (error) {
    console.error('[Stability] Delete subscription error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/stability/report/trigger — manually trigger weekly report
router.post('/report/trigger', async (req: Request, res: Response) => {
  try {
    const { sendWeeklyReports } = await import('../services/weekly-report');
    await sendWeeklyReports();
    res.json({ ok: true, message: 'Weekly reports sent' });
  } catch (error) {
    console.error('[Stability] Report trigger error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export { router as stabilityRouter };
