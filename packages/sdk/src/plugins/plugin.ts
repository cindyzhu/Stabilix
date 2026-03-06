import type { MonitorConfig, PageContext } from '../types/common';
import type { MonitorEvent } from '../types/events';

export interface MonitorCore {
  config: MonitorConfig;
  report(event: Partial<MonitorEvent> & { type: MonitorEvent['type'] }): void;
  getContext(): PageContext;
  getRecordingSnapshot?(): any[] | null;
}

export interface Plugin {
  name: string;
  setup(monitor: MonitorCore): void;
  teardown?(): void;
}
