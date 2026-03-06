import { Router, Request, Response } from 'express';
import {
  getErrorDetail,
  getRecordingsByFingerprint,
  getRecordingsBySession,
  getRequestLogsBySession,
  getSessionEvents,
} from '../db/queries';
import { restoreStack } from '../services/sourcemap';

const router = Router();

// GET /api/investigation/:fingerprint?appId=x — 一站式排查：错误详情 + 录制 + 请求日志 + 还原堆栈
router.get('/:fingerprint', async (req: Request, res: Response) => {
  try {
    const { fingerprint } = req.params;
    const { appId } = req.query as { appId: string };

    if (!appId) {
      res.status(400).json({ error: 'Missing appId' });
      return;
    }

    // 获取错误详情
    const errorDetail = getErrorDetail(appId as string, fingerprint as string);
    if (!errorDetail || errorDetail.samples.length === 0) {
      res.status(404).json({ error: 'Error not found' });
      return;
    }

    // 自动还原堆栈
    let restoredStack = errorDetail.stack;
    const firstSample = errorDetail.samples[0];
    const version = firstSample?.version;
    if (version && errorDetail.stack) {
      try {
        restoredStack = await restoreStack(appId, version, errorDetail.stack);
      } catch {
        // 还原失败则保留原始堆栈
      }
    }

    // 获取关联的录制数据（先按 fingerprint 查，再按 session 补充）
    const sessionId = firstSample?.session_id;
    let recordings = getRecordingsByFingerprint(appId as string, fingerprint as string);
    if (recordings.length === 0 && sessionId) {
      recordings = getRecordingsBySession(appId as string, sessionId);
    }

    // 获取关联 session 的请求日志
    const requestLogs = sessionId
      ? getRequestLogsBySession(appId, sessionId)
      : [];

    res.json({
      error: {
        ...errorDetail,
        stack: restoredStack,
        originalStack: errorDetail.stack,
      },
      recordings: recordings.map((r) => ({
        id: r.id,
        sessionId: r.session_id,
        duration: r.duration,
        errorMessage: r.error_message,
        url: r.url,
        createdAt: r.created_at,
        events: JSON.parse(r.events),
      })),
      requestLogs: requestLogs.map((log) => ({
        id: log.id,
        method: log.method,
        requestUrl: log.request_url,
        status: log.status,
        duration: log.duration,
        requestHeaders: log.request_headers ? JSON.parse(log.request_headers) : null,
        responseHeaders: log.response_headers ? JSON.parse(log.response_headers) : null,
        requestBody: log.request_body,
        responseBody: log.response_body,
        errorMessage: log.error_message,
        createdAt: log.created_at,
      })),
      sessionId,
    });
  } catch (error) {
    console.error('[Investigation] Error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

// GET /api/investigation/session/:sessionId?appId=x — 按 session 查询完整链路
router.get('/session/:sessionId', (req: Request, res: Response) => {
  try {
    const { sessionId } = req.params;
    const { appId } = req.query as { appId: string };

    if (!appId) {
      res.status(400).json({ error: 'Missing appId' });
      return;
    }

    const events = getSessionEvents(appId as string, sessionId as string);
    const recordings = getRecordingsBySession(appId as string, sessionId as string);
    const requestLogs = getRequestLogsBySession(appId as string, sessionId as string);

    res.json({
      sessionId,
      events,
      recordings: recordings.map((r) => ({
        id: r.id,
        duration: r.duration,
        errorMessage: r.error_message,
        url: r.url,
        createdAt: r.created_at,
        events: JSON.parse(r.events),
      })),
      requestLogs: requestLogs.map((log) => ({
        id: log.id,
        method: log.method,
        requestUrl: log.request_url,
        status: log.status,
        duration: log.duration,
        errorMessage: log.error_message,
        createdAt: log.created_at,
      })),
    });
  } catch (error) {
    console.error('[Investigation] Session error:', error);
    res.status(500).json({ error: 'Internal server error' });
  }
});

export { router as investigationRouter };
