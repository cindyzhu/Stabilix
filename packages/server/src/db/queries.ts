import { getDb } from './connection';
import type { EventRow, AlertRuleRow, RecordingRow, RequestLogRow } from '../types';

// ========== Event Queries ==========

export function insertEvent(params: {
  app_id: string;
  type: string;
  fingerprint?: string;
  message?: string;
  stack?: string;
  url?: string;
  user_agent?: string;
  browser?: string;
  browser_version?: string;
  os?: string;
  session_id?: string;
  version?: string;
  payload?: string;
}): void {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO events (app_id, type, fingerprint, message, stack, url, user_agent, browser, browser_version, os, session_id, version, payload)
    VALUES (@app_id, @type, @fingerprint, @message, @stack, @url, @user_agent, @browser, @browser_version, @os, @session_id, @version, @payload)
  `);
  stmt.run({
    app_id: params.app_id,
    type: params.type,
    fingerprint: params.fingerprint || null,
    message: params.message || null,
    stack: params.stack || null,
    url: params.url || null,
    user_agent: params.user_agent || null,
    browser: params.browser || null,
    browser_version: params.browser_version || null,
    os: params.os || null,
    session_id: params.session_id || null,
    version: params.version || null,
    payload: params.payload || null,
  });
}

export function insertEvents(events: Parameters<typeof insertEvent>[0][]): void {
  const db = getDb();
  const stmt = db.prepare(`
    INSERT INTO events (app_id, type, fingerprint, message, stack, url, user_agent, browser, browser_version, os, session_id, version, payload)
    VALUES (@app_id, @type, @fingerprint, @message, @stack, @url, @user_agent, @browser, @browser_version, @os, @session_id, @version, @payload)
  `);

  const insertMany = db.transaction((rows: Parameters<typeof insertEvent>[0][]) => {
    for (const row of rows) {
      stmt.run({
        app_id: row.app_id,
        type: row.type,
        fingerprint: row.fingerprint || null,
        message: row.message || null,
        stack: row.stack || null,
        url: row.url || null,
        user_agent: row.user_agent || null,
        browser: row.browser || null,
        browser_version: row.browser_version || null,
        os: row.os || null,
        session_id: row.session_id || null,
        version: row.version || null,
        payload: row.payload || null,
      });
    }
  });

  insertMany(events);
}

export function getErrorOverview(appId: string, from: string, to: string) {
  const db = getDb();

  const totalErrors = db
    .prepare(
      `SELECT COUNT(*) as count FROM events
       WHERE app_id = ? AND type IN ('js_error', 'resource_error', 'api_error', 'white_screen')
       AND created_at BETWEEN ? AND ?`,
    )
    .get(appId, from, to) as { count: number };

  const totalEvents = db
    .prepare(
      `SELECT COUNT(*) as count FROM events
       WHERE app_id = ? AND created_at BETWEEN ? AND ?`,
    )
    .get(appId, from, to) as { count: number };

  const topErrors = db
    .prepare(
      `SELECT fingerprint, message, COUNT(*) as count, MAX(created_at) as last_seen
       FROM events
       WHERE app_id = ? AND type = 'js_error' AND fingerprint IS NOT NULL
       AND created_at BETWEEN ? AND ?
       GROUP BY fingerprint
       ORDER BY count DESC
       LIMIT 20`,
    )
    .all(appId, from, to) as { fingerprint: string; message: string; count: number; last_seen: string }[];

  return {
    totalErrors: totalErrors.count,
    errorRate: totalEvents.count > 0 ? totalErrors.count / totalEvents.count : 0,
    topErrors,
  };
}

export function getErrorTrend(appId: string, from: string, to: string, interval: string) {
  const db = getDb();
  // SQLite doesn't have interval formatting, use strftime for hourly grouping
  const groupBy = interval === '1d' ? '%Y-%m-%d' : '%Y-%m-%d %H:00:00';

  return db
    .prepare(
      `SELECT strftime('${groupBy}', created_at) as time, COUNT(*) as count
       FROM events
       WHERE app_id = ? AND type IN ('js_error', 'resource_error', 'api_error')
       AND created_at BETWEEN ? AND ?
       GROUP BY time
       ORDER BY time`,
    )
    .all(appId, from, to) as { time: string; count: number }[];
}

export function getErrorDetail(appId: string, fingerprint: string) {
  const db = getDb();

  const samples = db
    .prepare(
      `SELECT * FROM events
       WHERE app_id = ? AND fingerprint = ?
       ORDER BY created_at DESC
       LIMIT 10`,
    )
    .all(appId, fingerprint) as EventRow[];

  const browsers = db
    .prepare(
      `SELECT browser, COUNT(*) as count FROM events
       WHERE app_id = ? AND fingerprint = ?
       GROUP BY browser
       ORDER BY count DESC`,
    )
    .all(appId, fingerprint) as { browser: string; count: number }[];

  const pages = db
    .prepare(
      `SELECT url, COUNT(*) as count FROM events
       WHERE app_id = ? AND fingerprint = ?
       GROUP BY url
       ORDER BY count DESC`,
    )
    .all(appId, fingerprint) as { url: string; count: number }[];

  const first = samples[0];

  return {
    fingerprint,
    message: first?.message || '',
    stack: first?.stack || '',
    samples,
    browsers,
    pages,
  };
}

// ========== Performance Queries ==========

export function getPerformanceOverview(appId: string, from: string, to: string) {
  const db = getDb();

  const rows = db
    .prepare(
      `SELECT payload FROM events
       WHERE app_id = ? AND type = 'performance'
       AND created_at BETWEEN ? AND ?`,
    )
    .all(appId, from, to) as { payload: string }[];

  const metrics = { lcp: [] as number[], fcp: [] as number[], cls: [] as number[], inp: [] as number[] };

  for (const row of rows) {
    try {
      const data = JSON.parse(row.payload);
      if (data.lcp) metrics.lcp.push(data.lcp);
      if (data.fcp) metrics.fcp.push(data.fcp);
      if (data.cls !== undefined) metrics.cls.push(data.cls);
      if (data.inp) metrics.inp.push(data.inp);
    } catch {
      // Skip invalid payloads
    }
  }

  return {
    lcp: computePercentiles(metrics.lcp),
    fcp: computePercentiles(metrics.fcp),
    cls: { avg: average(metrics.cls), p75: percentile(metrics.cls, 75) },
    inp: { p75: percentile(metrics.inp, 75), p90: percentile(metrics.inp, 90) },
  };
}

export function getPerformanceTrend(
  appId: string,
  metric: string,
  from: string,
  to: string,
  interval: string,
) {
  const db = getDb();
  const groupBy = interval === '1d' ? '%Y-%m-%d' : '%Y-%m-%d %H:00:00';

  const rows = db
    .prepare(
      `SELECT strftime('${groupBy}', created_at) as time, payload
       FROM events
       WHERE app_id = ? AND type = 'performance'
       AND created_at BETWEEN ? AND ?
       ORDER BY created_at`,
    )
    .all(appId, from, to) as { time: string; payload: string }[];

  const grouped: Record<string, number[]> = {};
  for (const row of rows) {
    try {
      const data = JSON.parse(row.payload);
      const value = data[metric];
      if (value !== undefined) {
        if (!grouped[row.time]) grouped[row.time] = [];
        grouped[row.time].push(value);
      }
    } catch {
      // Skip
    }
  }

  return Object.entries(grouped).map(([time, values]) => ({
    time,
    p50: percentile(values, 50),
    p75: percentile(values, 75),
  }));
}

// ========== Alert Queries ==========

export function getAlertRules(appId?: string): AlertRuleRow[] {
  const db = getDb();
  if (appId) {
    return db.prepare('SELECT * FROM alert_rules WHERE app_id = ?').all(appId) as AlertRuleRow[];
  }
  return db.prepare('SELECT * FROM alert_rules').all() as AlertRuleRow[];
}

export function createAlertRule(params: {
  app_id: string;
  name: string;
  metric: string;
  operator: string;
  threshold: number;
  window_minutes?: number;
  webhook_url: string;
  webhook_type?: string;
}): AlertRuleRow {
  const db = getDb();
  const result = db
    .prepare(
      `INSERT INTO alert_rules (app_id, name, metric, operator, threshold, window_minutes, webhook_url, webhook_type)
       VALUES (@app_id, @name, @metric, @operator, @threshold, @window_minutes, @webhook_url, @webhook_type)`,
    )
    .run({
      app_id: params.app_id,
      name: params.name,
      metric: params.metric,
      operator: params.operator,
      threshold: params.threshold,
      window_minutes: params.window_minutes || 5,
      webhook_url: params.webhook_url,
      webhook_type: params.webhook_type || 'feishu',
    });

  return db.prepare('SELECT * FROM alert_rules WHERE id = ?').get(result.lastInsertRowid) as AlertRuleRow;
}

export function updateAlertRule(
  id: number,
  params: Partial<{
    name: string;
    metric: string;
    operator: string;
    threshold: number;
    window_minutes: number;
    webhook_url: string;
    webhook_type: string;
    enabled: number;
  }>,
): void {
  const db = getDb();
  const sets: string[] = [];
  const values: any[] = [];

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) {
      sets.push(`${key} = ?`);
      values.push(value);
    }
  }

  if (sets.length === 0) return;
  values.push(id);

  db.prepare(`UPDATE alert_rules SET ${sets.join(', ')} WHERE id = ?`).run(...values);
}

export function deleteAlertRule(id: number): void {
  const db = getDb();
  db.prepare('DELETE FROM alert_rules WHERE id = ?').run(id);
}

// ========== Sourcemap Queries ==========

export function upsertSourcemap(params: {
  app_id: string;
  version: string;
  filename: string;
  sourcemap: string;
}): void {
  const db = getDb();
  db.prepare(
    `INSERT OR REPLACE INTO sourcemaps (app_id, version, filename, sourcemap)
     VALUES (@app_id, @version, @filename, @sourcemap)`,
  ).run(params);
}

export function getSourcemap(appId: string, version: string, filename: string) {
  const db = getDb();
  return db
    .prepare('SELECT * FROM sourcemaps WHERE app_id = ? AND version = ? AND filename = ?')
    .get(appId, version, filename) as { sourcemap: string } | undefined;
}

// ========== Metric computation for alerts ==========

export function getErrorCount(appId: string, windowMinutes: number): number {
  const db = getDb();
  const result = db
    .prepare(
      `SELECT COUNT(*) as count FROM events
       WHERE app_id = ? AND type IN ('js_error', 'resource_error', 'api_error')
       AND created_at >= datetime('now', ? || ' minutes')`,
    )
    .get(appId, `-${windowMinutes}`) as { count: number };
  return result.count;
}

export function getErrorRate(appId: string, windowMinutes: number): number {
  const db = getDb();
  const errors = db
    .prepare(
      `SELECT COUNT(*) as count FROM events
       WHERE app_id = ? AND type IN ('js_error', 'resource_error', 'api_error')
       AND created_at >= datetime('now', ? || ' minutes')`,
    )
    .get(appId, `-${windowMinutes}`) as { count: number };

  const total = db
    .prepare(
      `SELECT COUNT(*) as count FROM events
       WHERE app_id = ? AND created_at >= datetime('now', ? || ' minutes')`,
    )
    .get(appId, `-${windowMinutes}`) as { count: number };

  return total.count > 0 ? errors.count / total.count : 0;
}

export function getApiSuccessRate(appId: string, windowMinutes: number): number {
  const db = getDb();
  const total = db
    .prepare(
      `SELECT COUNT(*) as count FROM events
       WHERE app_id = ? AND type IN ('api_error', 'api_metric')
       AND created_at >= datetime('now', ? || ' minutes')`,
    )
    .get(appId, `-${windowMinutes}`) as { count: number };

  const success = db
    .prepare(
      `SELECT COUNT(*) as count FROM events
       WHERE app_id = ? AND type = 'api_metric'
       AND created_at >= datetime('now', ? || ' minutes')`,
    )
    .get(appId, `-${windowMinutes}`) as { count: number };

  return total.count > 0 ? success.count / total.count : 1;
}

// ========== Recording Queries ==========

export function insertRecording(params: {
  app_id: string;
  session_id: string;
  events: string;
  duration?: number;
  error_fingerprint?: string;
  error_message?: string;
  url?: string;
}): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO recordings (app_id, session_id, events, duration, error_fingerprint, error_message, url)
     VALUES (@app_id, @session_id, @events, @duration, @error_fingerprint, @error_message, @url)`,
  ).run({
    app_id: params.app_id,
    session_id: params.session_id,
    events: params.events,
    duration: params.duration || null,
    error_fingerprint: params.error_fingerprint || null,
    error_message: params.error_message || null,
    url: params.url || null,
  });
}

export function getRecordingsBySession(appId: string, sessionId: string): RecordingRow[] {
  const db = getDb();
  return db
    .prepare(
      `SELECT * FROM recordings WHERE app_id = ? AND session_id = ? ORDER BY created_at DESC`,
    )
    .all(appId, sessionId) as RecordingRow[];
}

export function getRecordingsByFingerprint(appId: string, fingerprint: string): RecordingRow[] {
  const db = getDb();
  return db
    .prepare(
      `SELECT * FROM recordings WHERE app_id = ? AND error_fingerprint = ? ORDER BY created_at DESC LIMIT 10`,
    )
    .all(appId, fingerprint) as RecordingRow[];
}

// ========== Request Log Queries ==========

export function insertRequestLog(params: {
  app_id: string;
  session_id: string;
  method?: string;
  request_url?: string;
  status?: number;
  duration?: number;
  request_headers?: string;
  response_headers?: string;
  request_body?: string;
  response_body?: string;
  error_message?: string;
}): void {
  const db = getDb();
  db.prepare(
    `INSERT INTO request_logs (app_id, session_id, method, request_url, status, duration, request_headers, response_headers, request_body, response_body, error_message)
     VALUES (@app_id, @session_id, @method, @request_url, @status, @duration, @request_headers, @response_headers, @request_body, @response_body, @error_message)`,
  ).run({
    app_id: params.app_id,
    session_id: params.session_id,
    method: params.method || null,
    request_url: params.request_url || null,
    status: params.status ?? null,
    duration: params.duration ?? null,
    request_headers: params.request_headers || null,
    response_headers: params.response_headers || null,
    request_body: params.request_body || null,
    response_body: params.response_body || null,
    error_message: params.error_message || null,
  });
}

export function insertRequestLogs(logs: Parameters<typeof insertRequestLog>[0][]): void {
  const db = getDb();
  const stmt = db.prepare(
    `INSERT INTO request_logs (app_id, session_id, method, request_url, status, duration, request_headers, response_headers, request_body, response_body, error_message)
     VALUES (@app_id, @session_id, @method, @request_url, @status, @duration, @request_headers, @response_headers, @request_body, @response_body, @error_message)`,
  );

  const insertMany = db.transaction((rows: Parameters<typeof insertRequestLog>[0][]) => {
    for (const row of rows) {
      stmt.run({
        app_id: row.app_id,
        session_id: row.session_id,
        method: row.method || null,
        request_url: row.request_url || null,
        status: row.status ?? null,
        duration: row.duration ?? null,
        request_headers: row.request_headers || null,
        response_headers: row.response_headers || null,
        request_body: row.request_body || null,
        response_body: row.response_body || null,
        error_message: row.error_message || null,
      });
    }
  });

  insertMany(logs);
}

export function getRequestLogsBySession(appId: string, sessionId: string): RequestLogRow[] {
  const db = getDb();
  return db
    .prepare(
      `SELECT * FROM request_logs WHERE app_id = ? AND session_id = ? ORDER BY created_at ASC`,
    )
    .all(appId, sessionId) as RequestLogRow[];
}

// ========== Investigation Queries ==========

export function getSessionEvents(appId: string, sessionId: string): EventRow[] {
  const db = getDb();
  return db
    .prepare(
      `SELECT * FROM events WHERE app_id = ? AND session_id = ? ORDER BY created_at ASC`,
    )
    .all(appId, sessionId) as EventRow[];
}

// ========== Stability Metrics ==========

export interface StabilityMetrics {
  jsErrorRate: number;
  apiSuccessRate: number;
  resourceErrorCount: number;
  whiteScreenCount: number;
  totalEvents: number;
  totalErrors: number;
  sla: {
    jsErrorRate: { target: number; current: number; pass: boolean };
    apiSuccessRate: { target: number; current: number; pass: boolean };
  };
}

export function getStabilityMetrics(
  appId: string,
  from: string,
  to: string,
  slaConfig = { jsErrorRateTarget: 0.001, apiSuccessRateTarget: 0.999 },
): StabilityMetrics {
  const db = getDb();

  const totalEvents = (
    db.prepare(`SELECT COUNT(*) as count FROM events WHERE app_id = ? AND created_at BETWEEN ? AND ?`)
      .get(appId, from, to) as { count: number }
  ).count;

  const jsErrors = (
    db.prepare(`SELECT COUNT(*) as count FROM events WHERE app_id = ? AND type = 'js_error' AND created_at BETWEEN ? AND ?`)
      .get(appId, from, to) as { count: number }
  ).count;

  const resourceErrors = (
    db.prepare(`SELECT COUNT(*) as count FROM events WHERE app_id = ? AND type = 'resource_error' AND created_at BETWEEN ? AND ?`)
      .get(appId, from, to) as { count: number }
  ).count;

  const whiteScreens = (
    db.prepare(`SELECT COUNT(*) as count FROM events WHERE app_id = ? AND type = 'white_screen' AND created_at BETWEEN ? AND ?`)
      .get(appId, from, to) as { count: number }
  ).count;

  const apiTotal = (
    db.prepare(`SELECT COUNT(*) as count FROM events WHERE app_id = ? AND type IN ('api_error', 'api_metric') AND created_at BETWEEN ? AND ?`)
      .get(appId, from, to) as { count: number }
  ).count;

  const apiSuccess = (
    db.prepare(`SELECT COUNT(*) as count FROM events WHERE app_id = ? AND type = 'api_metric' AND created_at BETWEEN ? AND ?`)
      .get(appId, from, to) as { count: number }
  ).count;

  const totalErrors = jsErrors + resourceErrors + whiteScreens + (apiTotal - apiSuccess);
  const jsErrorRate = totalEvents > 0 ? jsErrors / totalEvents : 0;
  const apiSuccessRate = apiTotal > 0 ? apiSuccess / apiTotal : 1;

  return {
    jsErrorRate,
    apiSuccessRate,
    resourceErrorCount: resourceErrors,
    whiteScreenCount: whiteScreens,
    totalEvents,
    totalErrors,
    sla: {
      jsErrorRate: {
        target: slaConfig.jsErrorRateTarget,
        current: jsErrorRate,
        pass: jsErrorRate <= slaConfig.jsErrorRateTarget,
      },
      apiSuccessRate: {
        target: slaConfig.apiSuccessRateTarget,
        current: apiSuccessRate,
        pass: apiSuccessRate >= slaConfig.apiSuccessRateTarget,
      },
    },
  };
}

export function getStabilityTrend(appId: string, from: string, to: string, interval: string) {
  const db = getDb();
  const groupBy = interval === '1d' ? '%Y-%m-%d' : '%Y-%m-%d %H:00:00';

  const rows = db.prepare(
    `SELECT strftime('${groupBy}', created_at) as time, type, COUNT(*) as count
     FROM events
     WHERE app_id = ? AND created_at BETWEEN ? AND ?
     GROUP BY time, type
     ORDER BY time`,
  ).all(appId, from, to) as { time: string; type: string; count: number }[];

  const grouped: Record<string, { total: number; errors: number; apiTotal: number; apiSuccess: number }> = {};

  for (const row of rows) {
    if (!grouped[row.time]) {
      grouped[row.time] = { total: 0, errors: 0, apiTotal: 0, apiSuccess: 0 };
    }
    const g = grouped[row.time];
    g.total += row.count;
    if (['js_error', 'resource_error', 'api_error', 'white_screen'].includes(row.type)) {
      g.errors += row.count;
    }
    if (row.type === 'api_metric') {
      g.apiTotal += row.count;
      g.apiSuccess += row.count;
    }
    if (row.type === 'api_error') {
      g.apiTotal += row.count;
    }
  }

  return Object.entries(grouped).map(([time, g]) => ({
    time,
    errorRate: g.total > 0 ? g.errors / g.total : 0,
    apiSuccessRate: g.apiTotal > 0 ? g.apiSuccess / g.apiTotal : 1,
    errorCount: g.errors,
    totalEvents: g.total,
  }));
}

// ========== SLA Config ==========

export interface SlaConfigRow {
  id: number;
  app_id: string;
  js_error_rate_target: number;
  api_success_rate_target: number;
  created_at: string;
}

export function getSlaConfig(appId: string): SlaConfigRow | null {
  const db = getDb();
  return (db.prepare('SELECT * FROM sla_configs WHERE app_id = ?').get(appId) as SlaConfigRow) || null;
}

export function upsertSlaConfig(appId: string, jsErrorRateTarget: number, apiSuccessRateTarget: number): SlaConfigRow {
  const db = getDb();
  db.prepare(
    `INSERT INTO sla_configs (app_id, js_error_rate_target, api_success_rate_target)
     VALUES (?, ?, ?)
     ON CONFLICT(app_id) DO UPDATE SET js_error_rate_target = excluded.js_error_rate_target, api_success_rate_target = excluded.api_success_rate_target`,
  ).run(appId, jsErrorRateTarget, apiSuccessRateTarget);
  return db.prepare('SELECT * FROM sla_configs WHERE app_id = ?').get(appId) as SlaConfigRow;
}

// ========== Subscriptions ==========

export interface SubscriptionRow {
  id: number;
  app_id: string;
  name: string;
  webhook_url: string;
  webhook_type: string;
  schedule: string;
  enabled: number;
  created_at: string;
}

export function getSubscriptions(appId: string): SubscriptionRow[] {
  const db = getDb();
  return db.prepare('SELECT * FROM subscriptions WHERE app_id = ? ORDER BY created_at DESC').all(appId) as SubscriptionRow[];
}

export function createSubscription(params: {
  app_id: string;
  name: string;
  webhook_url: string;
  webhook_type?: string;
  schedule?: string;
}): SubscriptionRow {
  const db = getDb();
  const result = db.prepare(
    `INSERT INTO subscriptions (app_id, name, webhook_url, webhook_type, schedule)
     VALUES (@app_id, @name, @webhook_url, @webhook_type, @schedule)`,
  ).run({
    app_id: params.app_id,
    name: params.name,
    webhook_url: params.webhook_url,
    webhook_type: params.webhook_type || 'feishu',
    schedule: params.schedule || 'weekly',
  });
  return db.prepare('SELECT * FROM subscriptions WHERE id = ?').get(result.lastInsertRowid) as SubscriptionRow;
}

export function updateSubscription(id: number, params: Partial<{ enabled: number }>): void {
  const db = getDb();
  if (params.enabled !== undefined) {
    db.prepare('UPDATE subscriptions SET enabled = ? WHERE id = ?').run(params.enabled, id);
  }
}

export function deleteSubscription(id: number): void {
  const db = getDb();
  db.prepare('DELETE FROM subscriptions WHERE id = ?').run(id);
}

export function getEnabledSubscriptions(): SubscriptionRow[] {
  const db = getDb();
  return db.prepare('SELECT * FROM subscriptions WHERE enabled = 1').all() as SubscriptionRow[];
}

// ========== Postmortems ==========

export interface PostmortemRow {
  id: number;
  app_id: string;
  title: string;
  category: string;
  severity: string;
  fingerprint: string | null;
  timeline: string | null;
  root_cause: string | null;
  impact: string | null;
  fix_action: string | null;
  prevention: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export function getPostmortems(appId: string, status?: string): PostmortemRow[] {
  const db = getDb();
  if (status) {
    return db.prepare('SELECT * FROM postmortems WHERE app_id = ? AND status = ? ORDER BY created_at DESC').all(appId, status) as PostmortemRow[];
  }
  return db.prepare('SELECT * FROM postmortems WHERE app_id = ? ORDER BY created_at DESC').all(appId) as PostmortemRow[];
}

export function getPostmortem(id: number): PostmortemRow | null {
  const db = getDb();
  return (db.prepare('SELECT * FROM postmortems WHERE id = ?').get(id) as PostmortemRow) || null;
}

export function createPostmortem(params: {
  app_id: string;
  title: string;
  category?: string;
  severity?: string;
  fingerprint?: string;
  timeline?: string;
  root_cause?: string;
  impact?: string;
  fix_action?: string;
  prevention?: string;
}): PostmortemRow {
  const db = getDb();
  const result = db.prepare(
    `INSERT INTO postmortems (app_id, title, category, severity, fingerprint, timeline, root_cause, impact, fix_action, prevention)
     VALUES (@app_id, @title, @category, @severity, @fingerprint, @timeline, @root_cause, @impact, @fix_action, @prevention)`,
  ).run({
    app_id: params.app_id,
    title: params.title,
    category: params.category || 'other',
    severity: params.severity || 'P2',
    fingerprint: params.fingerprint || null,
    timeline: params.timeline || null,
    root_cause: params.root_cause || null,
    impact: params.impact || null,
    fix_action: params.fix_action || null,
    prevention: params.prevention || null,
  });
  return db.prepare('SELECT * FROM postmortems WHERE id = ?').get(result.lastInsertRowid) as PostmortemRow;
}

export function updatePostmortem(
  id: number,
  params: Partial<{
    title: string;
    category: string;
    severity: string;
    timeline: string;
    root_cause: string;
    impact: string;
    fix_action: string;
    prevention: string;
    status: string;
  }>,
): void {
  const db = getDb();
  const sets: string[] = [];
  const values: any[] = [];

  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined) {
      sets.push(`${key} = ?`);
      values.push(value);
    }
  }

  if (sets.length === 0) return;
  sets.push(`updated_at = datetime('now')`);
  values.push(id);

  db.prepare(`UPDATE postmortems SET ${sets.join(', ')} WHERE id = ?`).run(...values);
}

export function deletePostmortem(id: number): void {
  const db = getDb();
  db.prepare('DELETE FROM postmortems WHERE id = ?').run(id);
}

export function getPostmortemStats(appId: string) {
  const db = getDb();
  const total = (db.prepare('SELECT COUNT(*) as count FROM postmortems WHERE app_id = ?').get(appId) as { count: number }).count;
  const open = (db.prepare("SELECT COUNT(*) as count FROM postmortems WHERE app_id = ? AND status = 'open'").get(appId) as { count: number }).count;
  const resolved = (db.prepare("SELECT COUNT(*) as count FROM postmortems WHERE app_id = ? AND status = 'resolved'").get(appId) as { count: number }).count;

  const byCategory = db.prepare(
    'SELECT category, COUNT(*) as count FROM postmortems WHERE app_id = ? GROUP BY category ORDER BY count DESC',
  ).all(appId) as { category: string; count: number }[];

  return { total, open, resolved, byCategory };
}

// ========== Helpers ==========

function percentile(arr: number[], p: number): number {
  if (arr.length === 0) return 0;
  const sorted = [...arr].sort((a, b) => a - b);
  const idx = Math.ceil((p / 100) * sorted.length) - 1;
  return sorted[Math.max(0, idx)];
}

function average(arr: number[]): number {
  if (arr.length === 0) return 0;
  return arr.reduce((sum, v) => sum + v, 0) / arr.length;
}

function computePercentiles(arr: number[]) {
  return {
    p50: percentile(arr, 50),
    p75: percentile(arr, 75),
    p90: percentile(arr, 90),
  };
}
