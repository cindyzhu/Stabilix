import { Router, Request, Response } from 'express';
import { getAlertRules, createAlertRule, updateAlertRule, deleteAlertRule } from '../db/queries';

const router = Router();

// GET /api/alerts?appId=x
router.get('/', (req: Request, res: Response) => {
  try {
    const { appId } = req.query as { appId?: string };
    const rules = getAlertRules(appId);
    res.json(rules);
  } catch (error) {
    console.error('[Alerts] List error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/alerts
router.post('/', (req: Request, res: Response) => {
  try {
    const { appId, name, metric, operator, threshold, windowMinutes, webhookUrl, webhookType } =
      req.body;

    if (!appId || !name || !metric || !operator || threshold === undefined || !webhookUrl) {
      res.status(400).json({
        error: 'Missing required fields: appId, name, metric, operator, threshold, webhookUrl',
      });
      return;
    }

    const rule = createAlertRule({
      app_id: appId,
      name,
      metric,
      operator,
      threshold,
      window_minutes: windowMinutes,
      webhook_url: webhookUrl,
      webhook_type: webhookType,
    });

    res.json(rule);
  } catch (error) {
    console.error('[Alerts] Create error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/alerts/:id
router.put('/:id', (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    const { name, metric, operator, threshold, windowMinutes, webhookUrl, webhookType, enabled } =
      req.body;

    updateAlertRule(id, {
      name,
      metric,
      operator,
      threshold,
      window_minutes: windowMinutes,
      webhook_url: webhookUrl,
      webhook_type: webhookType,
      enabled,
    });

    res.json({ ok: true });
  } catch (error) {
    console.error('[Alerts] Update error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/alerts/:id
router.delete('/:id', (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id as string, 10);
    deleteAlertRule(id);
    res.json({ ok: true });
  } catch (error) {
    console.error('[Alerts] Delete error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export { router as alertsRouter };
