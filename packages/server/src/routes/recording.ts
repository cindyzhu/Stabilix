import { Router, Request, Response } from 'express';
import { insertRecording } from '../db/queries';
import { generateFingerprint } from '../utils/fingerprint';
import type { IncomingRecording } from '../types';

const router = Router();

// POST /api/report/recording — 接收 rrweb 录制数据
router.post('/', (req: Request, res: Response) => {
  try {
    let data: IncomingRecording;

    if (typeof req.body === 'string') {
      data = JSON.parse(req.body);
    } else {
      data = req.body;
    }

    if (!data.appId || !data.sessionId || !data.recordingEvents) {
      res.status(400).json({ error: 'Missing required fields: appId, sessionId, recordingEvents' });
      return;
    }

    // 根据错误消息自动生成 fingerprint（与 ingestion 一致）
    const fingerprint = data.errorFingerprint
      || (data.errorMessage ? generateFingerprint(data.errorMessage, '') : undefined);

    insertRecording({
      app_id: data.appId,
      session_id: data.sessionId,
      events: JSON.stringify(data.recordingEvents),
      duration: data.duration,
      error_fingerprint: fingerprint,
      error_message: data.errorMessage,
      url: data.url,
    });

    res.json({ ok: true });
  } catch (error) {
    console.error('[Recording] Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export { router as recordingRouter };
