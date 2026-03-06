import type { Plugin, MonitorCore } from './plugin';
import type { Monitor } from '../core/monitor';
import { EventType } from '../types/events';

export class JsErrorPlugin implements Plugin {
  name = 'js-error';
  private monitor: MonitorCore | null = null;
  private onerrorHandler: OnErrorEventHandler = null;
  private rejectionHandler: ((e: PromiseRejectionEvent) => void) | null = null;
  private lastReportTime = 0;
  private lastMessage = '';

  setup(monitor: MonitorCore): void {
    this.monitor = monitor;

    // window.onerror — captures synchronous JS errors
    const prevOnerror = window.onerror;
    this.onerrorHandler = (
      message: string | Event,
      filename?: string,
      lineno?: number,
      colno?: number,
      error?: Error,
    ) => {
      // Call previous handler if exists
      if (prevOnerror) {
        prevOnerror(message, filename, lineno, colno, error);
      }

      const msg = typeof message === 'string' ? message : message.type;
      // Dedup: skip if same message within 500ms
      if (this.isDuplicate(msg)) return;

      this.monitor?.report({
        type: EventType.JS_ERROR,
        message: msg,
        stack: error?.stack || '',
        filename: filename || '',
        lineno: lineno || 0,
        colno: colno || 0,
      });

      // 错误发生时触发录制快照上报
      this.triggerRecordingSnapshot(msg);
    };
    window.onerror = this.onerrorHandler;

    // unhandledrejection — captures unhandled Promise rejections
    this.rejectionHandler = (event: PromiseRejectionEvent) => {
      const reason = event.reason;
      const message = reason instanceof Error ? reason.message : String(reason);
      const stack = reason instanceof Error ? reason.stack || '' : '';

      if (this.isDuplicate(message)) return;

      this.monitor?.report({
        type: EventType.JS_ERROR,
        message: `Unhandled Rejection: ${message}`,
        stack,
        filename: '',
        lineno: 0,
        colno: 0,
      });

      // 错误发生时触发录制快照上报
      this.triggerRecordingSnapshot(`Unhandled Rejection: ${message}`);
    };
    window.addEventListener('unhandledrejection', this.rejectionHandler);
  }

  teardown(): void {
    if (this.onerrorHandler) {
      window.onerror = null;
    }
    if (this.rejectionHandler) {
      window.removeEventListener('unhandledrejection', this.rejectionHandler);
    }
    this.monitor = null;
  }

  private isDuplicate(message: string): boolean {
    const now = Date.now();
    if (message === this.lastMessage && now - this.lastReportTime < 500) {
      return true;
    }
    this.lastMessage = message;
    this.lastReportTime = now;
    return false;
  }

  /** 错误发生时，触发录制插件上报快照 */
  private triggerRecordingSnapshot(errorMessage: string): void {
    if (!this.monitor?.config.enableRecording) return;

    const snapshot = this.monitor.getRecordingSnapshot?.();
    if (!snapshot || snapshot.length === 0) return;

    const first = snapshot[0];
    const last = snapshot[snapshot.length - 1];
    const duration = last.timestamp - first.timestamp;

    const ctx = this.monitor.getContext();
    const recordingUrl = this.monitor.config.reportUrl.replace('/api/report', '/api/report/recording');

    const payload = {
      ...ctx,
      type: EventType.RECORDING,
      recordingEvents: snapshot,
      duration,
      errorMessage,
    };

    try {
      const data = JSON.stringify(payload);
      const xhr = new XMLHttpRequest();
      xhr.open('POST', recordingUrl, true);
      xhr.setRequestHeader('Content-Type', 'application/json');
      xhr.send(data);
    } catch {
      // 静默失败
    }
  }
}
