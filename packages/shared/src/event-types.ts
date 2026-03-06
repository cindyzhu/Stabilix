import { EventType } from './constants';

export interface BaseEvent {
  type: EventType;
  appId: string;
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

export type MonitorEvent =
  | JsErrorEvent
  | ResourceErrorEvent
  | ApiEvent
  | PerformanceEvent
  | WhiteScreenEvent;
