export enum EventType {
  JS_ERROR = 'js_error',
  RESOURCE_ERROR = 'resource_error',
  API_ERROR = 'api_error',
  API_METRIC = 'api_metric',
  PERFORMANCE = 'performance',
  WHITE_SCREEN = 'white_screen',
  RECORDING = 'recording',
  REQUEST_LOG = 'request_log',
}

export interface BaseEvent {
  type: EventType;
  appId: string;
  version: string;
  url: string;
  userAgent: string;
  sessionId: string;
  timestamp: number;
}

export interface JsErrorEvent extends BaseEvent {
  type: EventType.JS_ERROR;
  message: string;
  stack: string;
  filename: string;
  lineno: number;
  colno: number;
}

export interface ResourceErrorEvent extends BaseEvent {
  type: EventType.RESOURCE_ERROR;
  tagName: string;
  src: string;
}

export interface ApiEvent extends BaseEvent {
  type: EventType.API_ERROR | EventType.API_METRIC;
  method: string;
  requestUrl: string;
  status: number;
  duration: number;
  isTimeout: boolean;
}

export interface PerformanceEvent extends BaseEvent {
  type: EventType.PERFORMANCE;
  lcp?: number;
  fcp?: number;
  cls?: number;
  inp?: number;
}

export interface WhiteScreenEvent extends BaseEvent {
  type: EventType.WHITE_SCREEN;
  rootSelector: string;
  emptyPoints: number;
  totalPoints: number;
}

export interface RecordingEvent extends BaseEvent {
  type: EventType.RECORDING;
  recordingEvents: any[];
  duration: number;
  errorFingerprint?: string;
}

export interface RequestLogEvent extends BaseEvent {
  type: EventType.REQUEST_LOG;
  method: string;
  requestUrl: string;
  status: number;
  duration: number;
  requestHeaders?: string;
  responseHeaders?: string;
  requestBody?: string;
  responseBody?: string;
  errorMessage?: string;
}

export type MonitorEvent =
  | JsErrorEvent
  | ResourceErrorEvent
  | ApiEvent
  | PerformanceEvent
  | WhiteScreenEvent
  | RecordingEvent
  | RequestLogEvent;
