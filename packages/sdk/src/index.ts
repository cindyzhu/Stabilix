import { Monitor } from './core/monitor';
import { JsErrorPlugin } from './plugins/js-error';
import { ResourcePlugin } from './plugins/resource';
import { ApiPlugin } from './plugins/api';
import { PerformancePlugin } from './plugins/performance';
import { WhiteScreenPlugin } from './plugins/white-screen';
import { RecordingPlugin } from './plugins/recording';
import { ResiliencePlugin } from './plugins/resilience';
import type { MonitorOptions } from './types/common';

export function init(options: MonitorOptions): Monitor {
  const monitor = new Monitor(options);

  // 录制插件需要在错误插件之前初始化，确保错误发生时录制已就绪
  if (options.enableRecording) monitor.use(new RecordingPlugin());
  if (options.enableJsError !== false) monitor.use(new JsErrorPlugin());
  if (options.enableResource !== false) monitor.use(new ResourcePlugin());
  if (options.enableApi !== false) monitor.use(new ApiPlugin());
  if (options.enablePerformance !== false) monitor.use(new PerformancePlugin());
  if (options.enableWhiteScreen) monitor.use(new WhiteScreenPlugin());
  if (options.enableResilience) monitor.use(new ResiliencePlugin());

  monitor.init();
  return monitor;
}

export { Monitor } from './core/monitor';
export { EventType } from './types/events';
export type { MonitorOptions, MonitorConfig } from './types/common';
export type { MonitorEvent } from './types/events';
export type { Plugin } from './plugins/plugin';
