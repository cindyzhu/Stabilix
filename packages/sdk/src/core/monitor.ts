import type { MonitorConfig, MonitorOptions, PageContext } from '../types/common';
import type { MonitorEvent } from '../types/events';
import type { Plugin, MonitorCore } from '../plugins/plugin';
import { mergeConfig } from './config';
import { getContext } from './context';
import { Reporter } from '../reporter/reporter';

export class Monitor implements MonitorCore {
  config: MonitorConfig;
  private plugins: Plugin[] = [];
  private reporter: Reporter;
  private recordingSnapshotFn: (() => any[] | null) | null = null;

  constructor(options: MonitorOptions) {
    this.config = mergeConfig(options);
    this.reporter = new Reporter(this.config);
  }

  use(plugin: Plugin): this {
    this.plugins.push(plugin);
    return this;
  }

  init(): void {
    this.plugins.forEach((p) => p.setup(this));
  }

  report(event: Partial<MonitorEvent> & { type: MonitorEvent['type'] }): void {
    const ctx = this.getContext();
    const enriched = { ...ctx, ...event } as MonitorEvent;
    this.reporter.send(enriched);
  }

  getContext(): PageContext {
    return getContext(this.config);
  }

  /** 注册录制快照获取函数（由 RecordingPlugin 调用） */
  setRecordingSnapshotFn(fn: () => any[] | null): void {
    this.recordingSnapshotFn = fn;
  }

  /** 获取当前录制缓冲区快照 */
  getRecordingSnapshot(): any[] | null {
    return this.recordingSnapshotFn?.() || null;
  }

  destroy(): void {
    this.plugins.forEach((p) => p.teardown?.());
    this.reporter.destroy();
  }
}
