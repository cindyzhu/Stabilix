export interface EventRow {
  id: number;
  app_id: string;
  type: string;
  fingerprint: string | null;
  message: string | null;
  stack: string | null;
  url: string | null;
  user_agent: string | null;
  browser: string | null;
  browser_version: string | null;
  os: string | null;
  session_id: string | null;
  version: string | null;
  payload: string | null;
  created_at: string;
}

export interface SourcemapRow {
  id: number;
  app_id: string;
  version: string;
  filename: string;
  sourcemap: string;
  created_at: string;
}

export interface AlertRuleRow {
  id: number;
  app_id: string;
  name: string;
  metric: string;
  operator: string;
  threshold: number;
  window_minutes: number;
  webhook_url: string;
  webhook_type: string;
  enabled: number;
  created_at: string;
}

export interface IncomingEvent {
  type: string;
  appId: string;
  version?: string;
  url?: string;
  userAgent?: string;
  sessionId?: string;
  timestamp?: number;
  message?: string;
  stack?: string;
  filename?: string;
  lineno?: number;
  colno?: number;
  tagName?: string;
  src?: string;
  method?: string;
  requestUrl?: string;
  status?: number;
  duration?: number;
  isTimeout?: boolean;
  lcp?: number;
  fcp?: number;
  cls?: number;
  inp?: number;
  rootSelector?: string;
  emptyPoints?: number;
  totalPoints?: number;
}

export interface RecordingRow {
  id: number;
  app_id: string;
  session_id: string;
  events: string;
  duration: number | null;
  error_fingerprint: string | null;
  error_message: string | null;
  url: string | null;
  created_at: string;
}

export interface RequestLogRow {
  id: number;
  app_id: string;
  session_id: string;
  method: string | null;
  request_url: string | null;
  status: number | null;
  duration: number | null;
  request_headers: string | null;
  response_headers: string | null;
  request_body: string | null;
  response_body: string | null;
  error_message: string | null;
  created_at: string;
}

export interface IncomingRecording {
  appId: string;
  version?: string;
  sessionId: string;
  url?: string;
  userAgent?: string;
  recordingEvents: any[];
  duration: number;
  errorFingerprint?: string;
  errorMessage?: string;
}

export interface IncomingRequestLog {
  appId: string;
  sessionId: string;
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
