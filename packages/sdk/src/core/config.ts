import type { MonitorConfig, MonitorOptions } from '../types/common';

export const DEFAULT_CONFIG: Omit<MonitorConfig, 'appId' | 'reportUrl'> = {
  version: '',
  sampleRate: 0.1,
  errorSampleRate: 1.0,
  maxBatchSize: 10,
  flushInterval: 5000,
  enableJsError: true,
  enableResource: true,
  enableApi: true,
  enablePerformance: true,
  enableWhiteScreen: false,
  apiTimeout: 10000,
  enableRecording: false,
  recordingMaxDuration: 30000,
  enableRequestLog: false,
  enableResilience: false,
  retryCount: 2,
  retryDelay: 1000,
  retryOn: [500, 502, 503, 504],
  cdnFallbackMap: {},
  cacheApis: [],
  cacheTTL: 300000,
};

export function mergeConfig(options: MonitorOptions): MonitorConfig {
  return { ...DEFAULT_CONFIG, ...options } as MonitorConfig;
}
