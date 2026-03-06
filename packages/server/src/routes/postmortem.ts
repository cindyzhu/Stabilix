import { Router, Request, Response } from 'express';
import {
  getPostmortems,
  getPostmortem,
  createPostmortem,
  updatePostmortem,
  deletePostmortem,
  getPostmortemStats,
} from '../db/queries';

const router = Router();

// GET /api/postmortems?appId=x&status=open
router.get('/', (req: Request, res: Response) => {
  try {
    const { appId, status } = req.query as { appId: string; status?: string };
    if (!appId) { res.status(400).json({ error: 'Missing appId' }); return; }
    res.json(getPostmortems(appId, status));
  } catch (error) {
    console.error('[Postmortem] List error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/postmortems/stats?appId=x
router.get('/stats', (req: Request, res: Response) => {
  try {
    const { appId } = req.query as { appId: string };
    if (!appId) { res.status(400).json({ error: 'Missing appId' }); return; }
    res.json(getPostmortemStats(appId));
  } catch (error) {
    console.error('[Postmortem] Stats error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/postmortems/:id
router.get('/:id', (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id, 10);
    const pm = getPostmortem(id);
    if (!pm) { res.status(404).json({ error: 'Not found' }); return; }
    res.json(pm);
  } catch (error) {
    console.error('[Postmortem] Detail error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// POST /api/postmortems
router.post('/', (req: Request, res: Response) => {
  try {
    const { appId, title, category, severity, fingerprint, timeline, rootCause, impact, fixAction, prevention } = req.body;
    if (!appId || !title) { res.status(400).json({ error: 'Missing required fields' }); return; }

    const pm = createPostmortem({
      app_id: appId,
      title,
      category,
      severity,
      fingerprint,
      timeline,
      root_cause: rootCause,
      impact,
      fix_action: fixAction,
      prevention,
    });
    res.json(pm);
  } catch (error) {
    console.error('[Postmortem] Create error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// PUT /api/postmortems/:id
router.put('/:id', (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id, 10);
    const { title, category, severity, timeline, rootCause, impact, fixAction, prevention, status } = req.body;
    updatePostmortem(id, {
      title,
      category,
      severity,
      timeline,
      root_cause: rootCause,
      impact,
      fix_action: fixAction,
      prevention,
      status,
    });
    res.json({ ok: true });
  } catch (error) {
    console.error('[Postmortem] Update error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// DELETE /api/postmortems/:id
router.delete('/:id', (req: Request, res: Response) => {
  try {
    const id = parseInt(req.params.id, 10);
    deletePostmortem(id);
    res.json({ ok: true });
  } catch (error) {
    console.error('[Postmortem] Delete error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export { router as postmortemRouter };
