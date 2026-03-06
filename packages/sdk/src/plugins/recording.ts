import type { Plugin, MonitorCore } from './plugin';
import type { Monitor } from '../core/monitor';
import { EventType } from '../types/events';
import { transport } from '../reporter/transport';

interface RRWebEvent {
  type: number;
  data: any;
  timestamp: number;
}

/**
 * 操作录制插件 — 基于 rrweb 录制用户操作
 *
 * 使用循环缓冲区保留最近 N 秒的录制事件，
 * 当错误发生时快照缓冲区并上报。
 */
export class RecordingPlugin implements Plugin {
  name = 'recording';
  private monitor: MonitorCore | null = null;
  private stopFn: (() => void) | null = null;
  private buffer: RRWebEvent[] = [];
  private maxDuration = 30000;

  setup(monitor: MonitorCore): void {
    this.monitor = monitor;
    this.maxDuration = monitor.config.recordingMaxDuration || 30000;

    // 注册快照函数到 Monitor
    if ('setRecordingSnapshotFn' in monitor) {
      (monitor as Monitor).setRecordingSnapshotFn(() => this.getSnapshot());
    }

    this.startRecording();
  }

  teardown(): void {
    this.stopFn?.();
    this.stopFn = null;
    this.buffer = [];
    this.monitor = null;
  }

  /** 获取缓冲区快照（复制） */
  getSnapshot(): RRWebEvent[] | null {
    if (this.buffer.length === 0) return null;
    return [...this.buffer];
  }

  /** 上报录制快照，关联错误指纹 */
  reportSnapshot(errorFingerprint?: string): void {
    const snapshot = this.getSnapshot();
    if (!snapshot || snapshot.length === 0 || !this.monitor) return;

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
      errorFingerprint,
    };

    // 录制数据量大，直接 POST 到独立接口
    try {
      const data = JSON.stringify(payload);
      const xhr = new XMLHttpRequest();
      xhr.open('POST', recordingUrl, true);
      xhr.setRequestHeader('Content-Type', 'application/json');
      xhr.send(data);
    } catch {
      // 静默失败，不影响主流程
    }
  }

  private async startRecording(): Promise<void> {
    try {
      // 动态导入 rrweb，避免不使用时增加包体积
      const rrweb = await import('rrweb');

      const stop = rrweb.record({
        emit: (event: RRWebEvent) => {
          this.buffer.push(event);
          this.trimBuffer();
        },
        sampling: {
          mousemove: false,
          mouseInteraction: true,
          scroll: 150,
          input: 'last',
        },
        blockClass: 'rr-block',
        maskInputOptions: {
          password: true,
        },
      });
      this.stopFn = stop || null;
    } catch {
      // rrweb 未安装或加载失败，静默降级
      console.warn('[Monitor] rrweb not available, recording disabled');
    }
  }

  /** 裁剪缓冲区，只保留最近 maxDuration 时长的事件 */
  private trimBuffer(): void {
    if (this.buffer.length < 2) return;
    const now = this.buffer[this.buffer.length - 1].timestamp;
    const cutoff = now - this.maxDuration;

    // 找到第一个在 cutoff 之后的事件（但保留 type=2 的全量快照）
    let startIdx = 0;
    for (let i = 0; i < this.buffer.length; i++) {
      if (this.buffer[i].timestamp >= cutoff) {
        startIdx = i;
        break;
      }
    }

    // 保留全量快照（type=2）以确保回放正确
    if (startIdx > 0) {
      let snapshotIdx = -1;
      for (let i = startIdx - 1; i >= 0; i--) {
        if (this.buffer[i].type === 2) {
          snapshotIdx = i;
          break;
        }
      }
      if (snapshotIdx >= 0) {
        startIdx = snapshotIdx;
      }
    }

    if (startIdx > 0) {
      this.buffer = this.buffer.slice(startIdx);
    }
  }
}
