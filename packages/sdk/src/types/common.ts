export interface MonitorConfig {
  /** 项目标识 */
  appId: string;
  /** 上报地址 */
  reportUrl: string;
  /** 应用版本号，用于 source map 还原 */
  version: string;
  /** 普通事件采样率 0-1，默认 0.1 (10%) */
  sampleRate: number;
  /** 错误事件采样率 0-1，默认 1.0 (100%) */
  errorSampleRate: number;
  /** 批量上报最大条数 */
  maxBatchSize: number;
  /** 定时刷新间隔 (ms) */
  flushInterval: number;
  /** 启用 JS Error 捕获 */
  enableJsError: boolean;
  /** 启用资源加载监控 */
  enableResource: boolean;
  /** 启用接口监控 */
  enableApi: boolean;
  /** 启用性能指标采集 */
  enablePerformance: boolean;
  /** 启用白屏检测 */
  enableWhiteScreen: boolean;
  /** 白屏检测根节点选择器 */
  whiteScreenSelector?: string;
  /** 接口超时时间 (ms) */
  apiTimeout: number;
  /** 启用 rrweb 操作录制 */
  enableRecording: boolean;
  /** 录制缓冲区最大时长 (ms)，默认 30000 */
  recordingMaxDuration: number;
  /** 启用详细请求日志（用于一站式排查） */
  enableRequestLog: boolean;
  /** 请求日志脱敏函数 */
  requestLogSanitizer?: (data: any) => any;
  /** 启用容灾能力 */
  enableResilience: boolean;
  /** 接口重试次数，默认 2 */
  retryCount: number;
  /** 接口重试延迟基数 (ms)，默认 1000 */
  retryDelay: number;
  /** 触发重试的状态码列表 */
  retryOn: number[];
  /** CDN 备用域名映射：主域名 → 备用域名列表 */
  cdnFallbackMap: Record<string, string[]>;
  /** 需要做本地缓存的 API 路径模式 */
  cacheApis: string[];
  /** 本地缓存过期时间 (ms)，默认 300000 (5分钟) */
  cacheTTL: number;
}

export type MonitorOptions = Partial<MonitorConfig> & Pick<MonitorConfig, 'appId' | 'reportUrl'>;

export interface PageContext {
  url: string;
  userAgent: string;
  sessionId: string;
  appId: string;
  version: string;
  timestamp: number;
}
