import type { MonitorConfig } from '../types/common';
import type { MonitorEvent } from '../types/events';
import { EventType } from '../types/events';
import { transport } from './transport';

const ERROR_TYPES: Set<string> = new Set([
  EventType.JS_ERROR,
  EventType.RESOURCE_ERROR,
  EventType.API_ERROR,
  EventType.WHITE_SCREEN,
]);

export class Reporter {
  private queue: MonitorEvent[] = [];
  private timer: ReturnType<typeof setInterval> | null = null;
  private visibilityHandler: (() => void) | null = null;

  constructor(private config: MonitorConfig) {
    this.timer = setInterval(() => this.flush(), config.flushInterval);

    this.visibilityHandler = () => {
      if (document.visibilityState === 'hidden') {
        this.flush();
      }
    };
    document.addEventListener('visibilitychange', this.visibilityHandler);
  }

  send(event: MonitorEvent): void {
    if (!this.shouldSample(event)) return;
    const isError = ERROR_TYPES.has(event.type);
    // Error events flush immediately for reliability
    if (isError) {
      transport(this.config.reportUrl, [event]);
      return;
    }
    this.queue.push(event);
    if (this.queue.length >= this.config.maxBatchSize) {
      this.flush();
    }
  }

  flush(): void {
    if (this.queue.length === 0) return;
    const batch = this.queue.splice(0);
    transport(this.config.reportUrl, batch);
  }

  destroy(): void {
    if (this.timer) {
      clearInterval(this.timer);
      this.timer = null;
    }
    if (this.visibilityHandler) {
      document.removeEventListener('visibilitychange', this.visibilityHandler);
      this.visibilityHandler = null;
    }
    this.flush();
  }

  private shouldSample(event: MonitorEvent): boolean {
    const isError = ERROR_TYPES.has(event.type);
    const rate = isError ? this.config.errorSampleRate : this.config.sampleRate;
    return Math.random() < rate;
  }
}
