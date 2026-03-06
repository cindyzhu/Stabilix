import type { PageContext, MonitorConfig } from '../types/common';
import { getPageUrl } from '../utils/url';
import { getSessionId } from '../utils/id';

export function getContext(config: MonitorConfig): PageContext {
  return {
    url: getPageUrl(),
    userAgent: navigator.userAgent,
    sessionId: getSessionId(),
    appId: config.appId,
    version: config.version || '',
    timestamp: Date.now(),
  };
}
