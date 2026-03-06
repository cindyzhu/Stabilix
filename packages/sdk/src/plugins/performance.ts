import type { Plugin, MonitorCore } from './plugin';
import { EventType } from '../types/events';

export class PerformancePlugin implements Plugin {
  name = 'performance';
  private monitor: MonitorCore | null = null;
  private observers: PerformanceObserver[] = [];
  private metrics = {
    lcp: 0,
    fcp: 0,
    cls: 0,
    inp: Infinity,
  };
  private reported = false;

  setup(monitor: MonitorCore): void {
    this.monitor = monitor;

    if (typeof PerformanceObserver === 'undefined') return;

    this.observeLCP();
    this.observeFCP();
    this.observeCLS();
    this.observeINP();

    // Report final metrics when page is about to unload
    document.addEventListener('visibilitychange', () => {
      if (document.visibilityState === 'hidden' && !this.reported) {
        this.reportMetrics();
      }
    });
  }

  teardown(): void {
    this.observers.forEach((o) => o.disconnect());
    this.observers = [];
    if (!this.reported) {
      this.reportMetrics();
    }
    this.monitor = null;
  }

  private observeLCP(): void {
    try {
      const observer = new PerformanceObserver((list) => {
        const entries = list.getEntries();
        const last = entries[entries.length - 1];
        if (last) {
          this.metrics.lcp = last.startTime;
        }
      });
      observer.observe({ type: 'largest-contentful-paint', buffered: true });
      this.observers.push(observer);
    } catch {
      // LCP not supported
    }
  }

  private observeFCP(): void {
    try {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (entry.name === 'first-contentful-paint') {
            this.metrics.fcp = entry.startTime;
          }
        }
      });
      observer.observe({ type: 'paint', buffered: true });
      this.observers.push(observer);
    } catch {
      // Paint timing not supported
    }
  }

  private observeCLS(): void {
    try {
      let clsValue = 0;
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          if (!(entry as any).hadRecentInput) {
            clsValue += (entry as any).value;
          }
        }
        this.metrics.cls = clsValue;
      });
      observer.observe({ type: 'layout-shift', buffered: true });
      this.observers.push(observer);
    } catch {
      // CLS not supported
    }
  }

  private observeINP(): void {
    try {
      const observer = new PerformanceObserver((list) => {
        for (const entry of list.getEntries()) {
          const duration = entry.duration;
          if (duration < this.metrics.inp) {
            this.metrics.inp = duration;
          }
        }
      });
      observer.observe({ type: 'event', buffered: true });
      this.observers.push(observer);
    } catch {
      // Event timing not supported
    }
  }

  private reportMetrics(): void {
    this.reported = true;
    this.monitor?.report({
      type: EventType.PERFORMANCE,
      lcp: this.metrics.lcp || undefined,
      fcp: this.metrics.fcp || undefined,
      cls: this.metrics.cls || undefined,
      inp: this.metrics.inp === Infinity ? undefined : this.metrics.inp,
    });
  }
}
