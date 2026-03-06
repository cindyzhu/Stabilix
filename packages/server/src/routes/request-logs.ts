import { Router, Request, Response } from 'express';
import { insertRequestLog, insertRequestLogs } from '../db/queries';
import type { IncomingRequestLog } from '../types';

const router = Router();

// POST /api/report/request-logs — 接收详细请求日志
router.post('/', (req: Request, res: Response) => {
  try {
    let data: IncomingRequestLog | IncomingRequestLog[];

    if (typeof req.body === 'string') {
      data = JSON.parse(req.body);
    } else {
      data = req.body;
    }

    const logs = Array.isArray(data) ? data : [data];
    const rows = logs
      .filter((log) => log.appId && log.sessionId)
      .map((log) => ({
        app_id: log.appId,
        session_id: log.sessionId,
        method: log.method,
        request_url: log.requestUrl,
        status: log.status,
        duration: log.duration,
        request_headers: log.requestHeaders,
        response_headers: log.responseHeaders,
        request_body: log.requestBody,
        response_body: log.responseBody,
        error_message: log.errorMessage,
      }));

    if (rows.length > 0) {
      insertRequestLogs(rows);
    }

    res.json({ ok: true, processed: rows.length });
  } catch (error) {
    console.error('[RequestLogs] Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export { router as requestLogsRouter };
