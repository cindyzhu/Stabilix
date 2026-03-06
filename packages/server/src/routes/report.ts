import { Router, Request, Response } from 'express';
import { processEvents } from '../services/ingestion';

const router = Router();

router.post('/', (req: Request, res: Response) => {
  try {
    let events: any[];

    // Handle different content types (sendBeacon sends as text/plain or application/json)
    if (typeof req.body === 'string') {
      events = JSON.parse(req.body);
    } else if (Array.isArray(req.body)) {
      events = req.body;
    } else {
      res.status(400).json({ error: 'Invalid payload: expected array' });
      return;
    }

    if (!Array.isArray(events)) {
      res.status(400).json({ error: 'Invalid payload: expected array' });
      return;
    }

    const result = processEvents(events);
    res.json({ ok: true, processed: result.processed, errors: result.errors });
  } catch (error) {
    console.error('[Report] Error processing events:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// Also handle GET with query param (img pixel fallback)
router.get('/', (req: Request, res: Response) => {
  try {
    const data = req.query.data as string;
    if (data) {
      const events = JSON.parse(decodeURIComponent(data));
      if (Array.isArray(events)) {
        processEvents(events);
      }
    }
    // Return 1x1 transparent GIF
    const gif = Buffer.from('R0lGODlhAQABAIAAAAAAAP///yH5BAEAAAAALAAAAAABAAEAAAIBRAA7', 'base64');
    res.set('Content-Type', 'image/gif');
    res.send(gif);
  } catch {
    res.status(204).send();
  }
});

export { router as reportRouter };
