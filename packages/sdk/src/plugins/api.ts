import type { Plugin, MonitorCore } from './plugin';
import { EventType } from '../types/events';

export class ApiPlugin implements Plugin {
  name = 'api';
  private monitor: MonitorCore | null = null;
  private originalXhrOpen: typeof XMLHttpRequest.prototype.open | null = null;
  private originalXhrSend: typeof XMLHttpRequest.prototype.send | null = null;
  private originalFetch: typeof window.fetch | null = null;

  setup(monitor: MonitorCore): void {
    this.monitor = monitor;
    this.patchXHR();
    this.patchFetch();
  }

  teardown(): void {
    // Restore originals
    if (this.originalXhrOpen) {
      XMLHttpRequest.prototype.open = this.originalXhrOpen;
    }
    if (this.originalXhrSend) {
      XMLHttpRequest.prototype.send = this.originalXhrSend;
    }
    if (this.originalFetch) {
      window.fetch = this.originalFetch;
    }
    this.monitor = null;
  }

  private patchXHR(): void {
    const self = this;
    const originalOpen = XMLHttpRequest.prototype.open;
    const originalSend = XMLHttpRequest.prototype.send;
    this.originalXhrOpen = originalOpen;
    this.originalXhrSend = originalSend;

    XMLHttpRequest.prototype.open = function (
      method: string,
      url: string | URL,
      ...rest: any[]
    ) {
      const xhr = this as XMLHttpRequest & {
        __monitor_method?: string;
        __monitor_url?: string;
      };
      xhr.__monitor_method = method;
      xhr.__monitor_url = typeof url === 'string' ? url : url.toString();
      return originalOpen.apply(this, [method, url, ...rest] as any);
    };

    XMLHttpRequest.prototype.send = function (body?: Document | XMLHttpRequestBodyInit | null) {
      const xhr = this as XMLHttpRequest & {
        __monitor_method?: string;
        __monitor_url?: string;
      };
      const method = xhr.__monitor_method || 'GET';
      const requestUrl = xhr.__monitor_url || '';

      // Skip monitoring our own report requests
      if (requestUrl.includes(self.monitor?.config.reportUrl || '__no_match__')) {
        return originalSend.call(this, body);
      }

      const startTime = Date.now();
      const timeout = self.monitor?.config.apiTimeout || 10000;

      const timeoutTimer = setTimeout(() => {
        self.reportApi(method, requestUrl, 0, Date.now() - startTime, true);
      }, timeout);

      xhr.addEventListener('loadend', function () {
        clearTimeout(timeoutTimer);
        const duration = Date.now() - startTime;
        const status = xhr.status;
        self.reportApi(method, requestUrl, status, duration, false);

        // 详细请求日志
        self.reportRequestLog({
          method: method.toUpperCase(),
          requestUrl,
          status,
          duration,
          requestBody: typeof body === 'string' ? body : undefined,
        });
      });

      xhr.addEventListener('error', function () {
        clearTimeout(timeoutTimer);
        const duration = Date.now() - startTime;
        self.reportApi(method, requestUrl, 0, duration, false);

        self.reportRequestLog({
          method: method.toUpperCase(),
          requestUrl,
          status: 0,
          duration,
          errorMessage: 'Network Error',
        });
      });

      return originalSend.call(this, body);
    };
  }

  private patchFetch(): void {
    if (typeof window.fetch !== 'function') return;

    const self = this;
    const originalFetch = window.fetch;
    this.originalFetch = originalFetch;

    window.fetch = function (input: RequestInfo | URL, init?: RequestInit): Promise<Response> {
      const method = init?.method || 'GET';
      const requestUrl =
        typeof input === 'string'
          ? input
          : input instanceof URL
            ? input.toString()
            : input.url;

      // Skip monitoring our own report requests
      if (requestUrl.includes(self.monitor?.config.reportUrl || '__no_match__')) {
        return originalFetch.call(this, input, init);
      }

      const startTime = Date.now();
      const timeout = self.monitor?.config.apiTimeout || 10000;

      // Create an AbortController for timeout if none provided
      const controller = new AbortController();
      const timeoutTimer = setTimeout(() => {
        controller.abort();
      }, timeout);

      const fetchInit: RequestInit = {
        ...init,
        signal: init?.signal || controller.signal,
      };

      const reqBody = typeof init?.body === 'string' ? init.body : undefined;

      return originalFetch
        .call(this, input, fetchInit)
        .then((response) => {
          clearTimeout(timeoutTimer);
          const duration = Date.now() - startTime;
          self.reportApi(method, requestUrl, response.status, duration, false);

          // 详细请求日志
          self.reportRequestLog({
            method: method.toUpperCase(),
            requestUrl,
            status: response.status,
            duration,
            requestBody: reqBody,
          });

          return response;
        })
        .catch((error) => {
          clearTimeout(timeoutTimer);
          const duration = Date.now() - startTime;
          const isTimeout = error?.name === 'AbortError';
          self.reportApi(method, requestUrl, 0, duration, isTimeout);

          self.reportRequestLog({
            method: method.toUpperCase(),
            requestUrl,
            status: 0,
            duration,
            errorMessage: isTimeout ? 'Timeout' : error?.message || 'Network Error',
          });

          throw error;
        });
    };
  }

  private reportApi(
    method: string,
    requestUrl: string,
    status: number,
    duration: number,
    isTimeout: boolean,
  ): void {
    const isError = status === 0 || status >= 400 || isTimeout;
    this.monitor?.report({
      type: isError ? EventType.API_ERROR : EventType.API_METRIC,
      method: method.toUpperCase(),
      requestUrl,
      status,
      duration,
      isTimeout,
    });
  }

  /** 上报详细请求日志到独立接口（用于一站式排查） */
  private reportRequestLog(params: {
    method: string;
    requestUrl: string;
    status: number;
    duration: number;
    requestHeaders?: string;
    responseHeaders?: string;
    requestBody?: string;
    responseBody?: string;
    errorMessage?: string;
  }): void {
    if (!this.monitor?.config.enableRequestLog) return;

    const ctx = this.monitor.getContext();
    const sanitizer = this.monitor.config.requestLogSanitizer;
    const logUrl = this.monitor.config.reportUrl.replace('/api/report', '/api/report/request-logs');

    let payload: any = {
      appId: ctx.appId,
      sessionId: ctx.sessionId,
      ...params,
    };

    if (sanitizer) {
      payload = sanitizer(payload);
    }

    try {
      const data = JSON.stringify(payload);
      if (navigator.sendBeacon) {
        const blob = new Blob([data], { type: 'text/plain' });
        navigator.sendBeacon(logUrl, blob);
      } else {
        const xhr = new XMLHttpRequest();
        xhr.open('POST', logUrl, true);
        xhr.setRequestHeader('Content-Type', 'application/json');
        xhr.send(data);
      }
    } catch {
      // 静默失败
    }
  }
}
