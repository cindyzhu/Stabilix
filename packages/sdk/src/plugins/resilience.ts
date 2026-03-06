import type { Plugin, MonitorCore } from './plugin';

interface CacheEntry {
  data: string;
  timestamp: number;
}

/**
 * 容灾插件 — 提供接口重试、资源 CDN fallback、本地缓存降级能力
 */
export class ResiliencePlugin implements Plugin {
  name = 'resilience';
  private monitor: MonitorCore | null = null;
  private originalFetch: typeof window.fetch | null = null;
  private resourceObserver: ((e: Event) => void) | null = null;
  private cache: Map<string, CacheEntry> = new Map();

  setup(monitor: MonitorCore): void {
    this.monitor = monitor;

    if (monitor.config.retryCount > 0) {
      this.patchFetchWithRetry();
    }
    if (Object.keys(monitor.config.cdnFallbackMap).length > 0) {
      this.setupCdnFallback();
    }
    if (monitor.config.cacheApis.length > 0) {
      this.loadCacheFromStorage();
    }
  }

  teardown(): void {
    if (this.originalFetch) {
      window.fetch = this.originalFetch;
    }
    if (this.resourceObserver) {
      document.removeEventListener('error', this.resourceObserver, true);
    }
    this.monitor = null;
  }

  // ==================== 接口重试 ====================

  private patchFetchWithRetry(): void {
    const self = this;
    const originalFetch = window.fetch;
    this.originalFetch = originalFetch;

    window.fetch = function (
      input: RequestInfo | URL,
      init?: RequestInit,
    ): Promise<Response> {
      const requestUrl =
        typeof input === 'string'
          ? input
          : input instanceof URL
            ? input.toString()
            : input.url;

      // 不重试监控自身的上报请求
      const reportUrl = self.monitor?.config.reportUrl || '';
      if (reportUrl && requestUrl.includes(reportUrl)) {
        return originalFetch.call(this, input, init);
      }

      return self.fetchWithRetry(originalFetch, input, init, 0);
    };
  }

  private fetchWithRetry(
    originalFetch: typeof window.fetch,
    input: RequestInfo | URL,
    init: RequestInit | undefined,
    attempt: number,
  ): Promise<Response> {
    const config = this.monitor?.config;
    if (!config) return originalFetch.call(window, input, init);

    const maxRetries = config.retryCount;
    const retryDelay = config.retryDelay;
    const retryOn = config.retryOn;

    return originalFetch.call(window, input, init).then((response) => {
      // 检查是否需要重试
      if (attempt < maxRetries && retryOn.includes(response.status)) {
        const delay = retryDelay * Math.pow(2, attempt);
        return new Promise<Response>((resolve) => {
          setTimeout(() => {
            resolve(this.fetchWithRetry(originalFetch, input, init, attempt + 1));
          }, delay);
        });
      }

      // 如果配置了缓存且请求成功，缓存响应
      if (response.ok) {
        this.tryCacheResponse(input, response.clone());
      }

      return response;
    }).catch((error) => {
      // 网络错误时重试
      if (attempt < maxRetries) {
        const delay = retryDelay * Math.pow(2, attempt);
        return new Promise<Response>((resolve, reject) => {
          setTimeout(() => {
            this.fetchWithRetry(originalFetch, input, init, attempt + 1)
              .then(resolve)
              .catch(reject);
          }, delay);
        });
      }

      // 重试耗尽，尝试返回缓存
      const cached = this.getCachedResponse(input);
      if (cached) {
        return new Response(cached, {
          status: 200,
          headers: { 'X-Cache': 'fallback' },
        });
      }

      throw error;
    });
  }

  // ==================== CDN Fallback ====================

  private setupCdnFallback(): void {
    const fallbackMap = this.monitor?.config.cdnFallbackMap || {};

    this.resourceObserver = (event: Event) => {
      const target = event.target as HTMLElement;
      if (!target || !('tagName' in target)) return;

      const tagName = target.tagName.toLowerCase();
      if (tagName !== 'script' && tagName !== 'link' && tagName !== 'img') return;

      const src = this.getResourceSrc(target);
      if (!src) return;

      // 检查是否有备用 CDN 可用
      for (const [primaryDomain, fallbackDomains] of Object.entries(fallbackMap)) {
        if (src.includes(primaryDomain)) {
          this.tryFallbackDomains(target, src, primaryDomain, fallbackDomains);
          break;
        }
      }
    };

    document.addEventListener('error', this.resourceObserver, true);
  }

  private getResourceSrc(el: HTMLElement): string {
    if (el instanceof HTMLScriptElement) return el.src;
    if (el instanceof HTMLLinkElement) return el.href;
    if (el instanceof HTMLImageElement) return el.src;
    return '';
  }

  private tryFallbackDomains(
    element: HTMLElement,
    originalSrc: string,
    primaryDomain: string,
    fallbackDomains: string[],
  ): void {
    // 获取已尝试的 fallback 索引
    const attempted = parseInt(
      element.getAttribute('data-fallback-idx') || '0',
      10,
    );

    if (attempted >= fallbackDomains.length) return;

    const newSrc = originalSrc.replace(primaryDomain, fallbackDomains[attempted]);
    element.setAttribute('data-fallback-idx', String(attempted + 1));

    if (element instanceof HTMLScriptElement) {
      const newScript = document.createElement('script');
      newScript.src = newSrc;
      newScript.setAttribute('data-fallback-idx', String(attempted + 1));
      element.parentNode?.replaceChild(newScript, element);
    } else if (element instanceof HTMLLinkElement) {
      element.href = newSrc;
    } else if (element instanceof HTMLImageElement) {
      element.src = newSrc;
    }
  }

  // ==================== 本地缓存降级 ====================

  private tryCacheResponse(input: RequestInfo | URL, response: Response): void {
    const url = this.getRequestUrl(input);
    if (!this.shouldCache(url)) return;

    response.text().then((text) => {
      const entry: CacheEntry = { data: text, timestamp: Date.now() };
      this.cache.set(url, entry);
      try {
        localStorage.setItem(
          `__monitor_cache_${url}`,
          JSON.stringify(entry),
        );
      } catch {
        // localStorage 可能满或不可用
      }
    }).catch(() => {});
  }

  private getCachedResponse(input: RequestInfo | URL): string | null {
    const url = this.getRequestUrl(input);
    if (!this.shouldCache(url)) return null;

    const ttl = this.monitor?.config.cacheTTL || 300000;

    // 先查内存缓存
    const memEntry = this.cache.get(url);
    if (memEntry && Date.now() - memEntry.timestamp < ttl) {
      return memEntry.data;
    }

    // 再查 localStorage
    try {
      const stored = localStorage.getItem(`__monitor_cache_${url}`);
      if (stored) {
        const entry: CacheEntry = JSON.parse(stored);
        if (Date.now() - entry.timestamp < ttl) {
          this.cache.set(url, entry);
          return entry.data;
        }
      }
    } catch {
      // 静默失败
    }

    return null;
  }

  private shouldCache(url: string): boolean {
    const patterns = this.monitor?.config.cacheApis || [];
    return patterns.some((pattern) => url.includes(pattern));
  }

  private loadCacheFromStorage(): void {
    const patterns = this.monitor?.config.cacheApis || [];
    if (patterns.length === 0) return;

    try {
      for (let i = 0; i < localStorage.length; i++) {
        const key = localStorage.key(i);
        if (key?.startsWith('__monitor_cache_')) {
          const url = key.replace('__monitor_cache_', '');
          if (this.shouldCache(url)) {
            const stored = localStorage.getItem(key);
            if (stored) {
              const entry: CacheEntry = JSON.parse(stored);
              this.cache.set(url, entry);
            }
          }
        }
      }
    } catch {
      // 静默失败
    }
  }

  private getRequestUrl(input: RequestInfo | URL): string {
    if (typeof input === 'string') return input;
    if (input instanceof URL) return input.toString();
    return input.url;
  }
}
