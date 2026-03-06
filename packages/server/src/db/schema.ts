import { getDb } from './connection';

export function initSchema(): void {
  const db = getDb();

  db.exec(`
    CREATE TABLE IF NOT EXISTS events (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      app_id TEXT NOT NULL,
      type TEXT NOT NULL,
      fingerprint TEXT,
      message TEXT,
      stack TEXT,
      url TEXT,
      user_agent TEXT,
      browser TEXT,
      browser_version TEXT,
      os TEXT,
      session_id TEXT,
      version TEXT,
      payload TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_events_type ON events(type);
    CREATE INDEX IF NOT EXISTS idx_events_fingerprint ON events(fingerprint);
    CREATE INDEX IF NOT EXISTS idx_events_app_id ON events(app_id);
    CREATE INDEX IF NOT EXISTS idx_events_created_at ON events(created_at);
    CREATE INDEX IF NOT EXISTS idx_events_session_id ON events(session_id);

    CREATE TABLE IF NOT EXISTS sourcemaps (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      app_id TEXT NOT NULL,
      version TEXT NOT NULL,
      filename TEXT NOT NULL,
      sourcemap TEXT NOT NULL,
      created_at TEXT DEFAULT (datetime('now')),
      UNIQUE(app_id, version, filename)
    );

    CREATE TABLE IF NOT EXISTS alert_rules (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      app_id TEXT NOT NULL,
      name TEXT NOT NULL,
      metric TEXT NOT NULL,
      operator TEXT NOT NULL,
      threshold REAL NOT NULL,
      window_minutes INTEGER DEFAULT 5,
      webhook_url TEXT NOT NULL,
      webhook_type TEXT DEFAULT 'feishu',
      enabled INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS recordings (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      app_id TEXT NOT NULL,
      session_id TEXT NOT NULL,
      events TEXT NOT NULL,
      duration INTEGER,
      error_fingerprint TEXT,
      error_message TEXT,
      url TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_recordings_session ON recordings(session_id);
    CREATE INDEX IF NOT EXISTS idx_recordings_error ON recordings(error_fingerprint);
    CREATE INDEX IF NOT EXISTS idx_recordings_app_id ON recordings(app_id);

    CREATE TABLE IF NOT EXISTS request_logs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      app_id TEXT NOT NULL,
      session_id TEXT NOT NULL,
      method TEXT,
      request_url TEXT,
      status INTEGER,
      duration INTEGER,
      request_headers TEXT,
      response_headers TEXT,
      request_body TEXT,
      response_body TEXT,
      error_message TEXT,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_request_logs_session ON request_logs(session_id);
    CREATE INDEX IF NOT EXISTS idx_request_logs_app_id ON request_logs(app_id);

    CREATE TABLE IF NOT EXISTS sla_configs (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      app_id TEXT NOT NULL UNIQUE,
      js_error_rate_target REAL DEFAULT 0.001,
      api_success_rate_target REAL DEFAULT 0.999,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE TABLE IF NOT EXISTS subscriptions (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      app_id TEXT NOT NULL,
      name TEXT NOT NULL,
      webhook_url TEXT NOT NULL,
      webhook_type TEXT DEFAULT 'feishu',
      schedule TEXT DEFAULT 'weekly',
      enabled INTEGER DEFAULT 1,
      created_at TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_subscriptions_app_id ON subscriptions(app_id);

    CREATE TABLE IF NOT EXISTS postmortems (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      app_id TEXT NOT NULL,
      title TEXT NOT NULL,
      category TEXT DEFAULT 'other',
      severity TEXT DEFAULT 'P2',
      fingerprint TEXT,
      timeline TEXT,
      root_cause TEXT,
      impact TEXT,
      fix_action TEXT,
      prevention TEXT,
      status TEXT DEFAULT 'open',
      created_at TEXT DEFAULT (datetime('now')),
      updated_at TEXT DEFAULT (datetime('now'))
    );

    CREATE INDEX IF NOT EXISTS idx_postmortems_app_id ON postmortems(app_id);
    CREATE INDEX IF NOT EXISTS idx_postmortems_category ON postmortems(category);
    CREATE INDEX IF NOT EXISTS idx_postmortems_status ON postmortems(status);
  `);

  // Migration: add version column to events table if missing (Phase 2 upgrade)
  const columns = db.prepare(`PRAGMA table_info(events)`).all() as { name: string }[];
  const hasVersion = columns.some((col) => col.name === 'version');
  if (!hasVersion) {
    db.exec(`ALTER TABLE events ADD COLUMN version TEXT`);
  }
}
