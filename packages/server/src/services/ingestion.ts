import UAParser from 'ua-parser-js';
import { insertEvents } from '../db/queries';
import { generateFingerprint } from '../utils/fingerprint';
import type { IncomingEvent } from '../types';

const ERROR_TYPES = new Set(['js_error', 'resource_error', 'api_error', 'white_screen']);

export function processEvents(events: IncomingEvent[]): { processed: number; errors: string[] } {
  const errors: string[] = [];
  const rows: Parameters<typeof insertEvents>[0] = [];

  for (const event of events) {
    // Basic validation
    if (!event.type || !event.appId) {
      errors.push(`Invalid event: missing type or appId`);
      continue;
    }

    // Parse User-Agent
    const ua = new UAParser(event.userAgent || '');
    const browser = ua.getBrowser();
    const os = ua.getOS();

    // Generate fingerprint for error events
    let fingerprint: string | undefined;
    if (event.type === 'js_error' && event.message) {
      fingerprint = generateFingerprint(event.message, event.stack || '');
    }

    // Build payload for type-specific data
    const payload: Record<string, any> = {};
    if (event.type === 'api_error' || event.type === 'api_metric') {
      payload.method = event.method;
      payload.requestUrl = event.requestUrl;
      payload.status = event.status;
      payload.duration = event.duration;
      payload.isTimeout = event.isTimeout;
    } else if (event.type === 'performance') {
      if (event.lcp !== undefined) payload.lcp = event.lcp;
      if (event.fcp !== undefined) payload.fcp = event.fcp;
      if (event.cls !== undefined) payload.cls = event.cls;
      if (event.inp !== undefined) payload.inp = event.inp;
    } else if (event.type === 'resource_error') {
      payload.tagName = event.tagName;
      payload.src = event.src;
    } else if (event.type === 'white_screen') {
      payload.rootSelector = event.rootSelector;
      payload.emptyPoints = event.emptyPoints;
      payload.totalPoints = event.totalPoints;
    }

    rows.push({
      app_id: event.appId,
      type: event.type,
      fingerprint,
      message: event.message,
      stack: event.stack,
      url: event.url,
      user_agent: event.userAgent,
      browser: browser.name || undefined,
      browser_version: browser.version || undefined,
      os: os.name || undefined,
      session_id: event.sessionId,
      version: event.version,
      payload: Object.keys(payload).length > 0 ? JSON.stringify(payload) : undefined,
    });
  }

  if (rows.length > 0) {
    insertEvents(rows);
  }

  return { processed: rows.length, errors };
}
