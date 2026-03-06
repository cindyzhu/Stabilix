# Stabilix

**A self-hosted frontend stability platform — designed from a full-lifecycle stability methodology, implemented as a production-ready monitoring system.**

---

## Frontend Stability System

Stabilix is built on a four-phase stability methodology. The system diagram below shows the complete lifecycle — Stabilix currently covers the **Detect** and **Measure** phases, with partial coverage of **Prevent** and **Mitigate**.

```mermaid
graph LR
    subgraph Prevent ["🛡 Prevent"]
        direction TB
        P1[Static Code Analysis]
        P2[Unit Testing]
        P3[Defensive Programming]
        P4[Code Review]
        P5[Logic Validation]
    end

    subgraph Detect ["🔍 Detect"]
        direction TB
        subgraph Monitoring ["Monitoring System"]
            D1[SDK Integration]
            D2[Static Resources]
            D3[API Requests]
            D4[User Path Tracking]
            D5[White Screen Detection]
            D6[Business Metrics]
        end
        subgraph Alerting ["Alert Strategy"]
            D7[Alert Bot]
            D8[Rule Configuration]
            D9[Alert Dashboard]
            D10[Subscriptions]
        end
        subgraph ChaosTest ["Chaos Testing"]
            D11[UI Automation]
            D12[Flow Automation]
            D13[Resource Hijacking]
            D14[API Data Hijacking]
            D15[Traffic Replay]
        end
    end

    subgraph Mitigate ["⚡ Mitigate"]
        direction TB
        subgraph Investigation ["One-Stop Investigation"]
            M1[Feedback SDK]
            M2[Issue Routing]
            M3[Session Replay]
            M4[Request Log Restoration]
        end
        subgraph Resilience ["Resilience Layer"]
            M5[Resilience SDK]
            M6[Resource Retry]
            M7[API Retry]
            M8[CDN Fallback]
            M9[Local Cache]
        end
    end

    subgraph Measure ["📊 Measure"]
        direction TB
        subgraph Metrics ["Stability Metrics"]
            E1[KPI Framework]
            E2[Stability Dashboard]
            E3[Custom Views]
            E4[Report Subscriptions]
        end
        subgraph Postmortem ["Postmortem"]
            E5[Case Review]
            E6[Pattern Classification]
            E7[Solution Database]
            E8[Scenario Accumulation]
        end
    end

    Prevent -->|"shift left"| Detect
    Detect -->|"discover issues"| Mitigate
    Mitigate -->|"provide data"| Measure
    Measure -->|"drive improvement"| Prevent

    style Detect fill:#dbeafe,stroke:#3b82f6,stroke-width:2px
    style Measure fill:#dbeafe,stroke:#3b82f6,stroke-width:2px
    style Prevent fill:#f3f4f6,stroke:#9ca3af,stroke-width:1px,stroke-dasharray: 5 5
    style Mitigate fill:#fef3c7,stroke:#f59e0b,stroke-width:1px,stroke-dasharray: 5 5
```

> **Legend:** Solid blue = fully implemented in Stabilix &nbsp;|&nbsp; Dashed yellow = partially implemented &nbsp;|&nbsp; Dashed gray = planned

---

## System Architecture

The technical architecture shows how Stabilix's three packages work together: the SDK captures data in the browser, the server processes and stores it, and the dashboard visualizes everything.

```mermaid
graph TB
    subgraph Browser ["Browser (Client)"]
        App[Web Application]
        SDK["@stabilix/sdk"]
        SDK --> ErrPlugin[Error Plugin]
        SDK --> PerfPlugin[Performance Plugin]
        SDK --> ApiPlugin[API Plugin]
        SDK --> ResPlugin[Resource Plugin]
        SDK --> WSPlugin[White Screen Detection]
        SDK --> RRWeb[rrweb Recording]
        SDK --> ResiliencePlugin[Resilience Plugin]
        App --> SDK
    end

    subgraph Server ["Server (@stabilix/server)"]
        Express[Express.js]
        Express --> ReportAPI[Report API]
        Express --> ErrorAPI[Error API]
        Express --> PerfAPI[Perf API]
        Express --> StabilityAPI[Stability API]
        Express --> AlertAPI[Alert API]
        Express --> PostmortemAPI[Postmortem API]
        SourceMap[Source Map Restoration]
        Fingerprint[Error Fingerprinting]
        AlertCron["Alert Cron (60s)"]
        WeeklyCron[Weekly Report Cron]
        DB[(SQLite)]
        ReportAPI --> SourceMap
        ReportAPI --> Fingerprint
        ReportAPI --> DB
        AlertCron --> DB
        WeeklyCron --> DB
    end

    subgraph Dashboard ["Dashboard (@stabilix/dashboard)"]
        React[React + React Router + Tailwind]
        React --> PageError[Error Overview]
        React --> PagePerf[Performance Metrics]
        React --> PageStability[Stability Dashboard]
        React --> PageAlerts[Alert Management]
        React --> PagePostmortem[Postmortem]
        React --> PageInvestigation[Investigation View]
        Charts[Recharts]
        Replay[rrweb-player]
        SLA[SLA Pass/Fail Cards]
    end

    subgraph Webhooks ["Webhook Notifications"]
        Feishu[Feishu]
        DingTalk[DingTalk]
        WeCom[WeCom]
        Teams[MS Teams]
    end

    subgraph Shared ["@stabilix/shared"]
        Types[TypeScript Types]
    end

    SDK -->|"HTTP POST /api/report"| Express
    React -->|"REST API"| Express
    AlertCron -->|"Webhook POST"| Webhooks
    WeeklyCron -->|"Webhook POST"| Webhooks
    Shared -.-> SDK
    Shared -.-> Server
    Shared -.-> Dashboard
```

**Data Flow:**
1. SDK captures errors, performance metrics, API calls, and session recordings in the browser
2. Events are batched and sent to the server via `HTTP POST /api/report`
3. Server stores data in SQLite, computes error fingerprints, and restores source maps
4. Cron jobs check alert rules and send weekly stability reports via webhooks
5. Dashboard visualizes metrics, SLA status, trends, and session replays

---

## Features

### SDK (`@stabilix/sdk`)
- **Error Monitoring** — JS errors, unhandled promise rejections, resource load failures
- **Performance Metrics** — Core Web Vitals (LCP, FCP, CLS, INP) via `PerformanceObserver`
- **API Monitoring** — Intercepts `fetch`/`XMLHttpRequest`, tracks status codes, latency, and timeouts
- **Session Recording** — Records user interactions via [rrweb](https://github.com/rrweb-io/rrweb) for replay
- **White Screen Detection** — Sampling-based blank page detection
- **Resilience Plugin** — Fetch retry with exponential backoff, CDN fallback, local cache
- **Lightweight** — < 10KB gzipped (enforced by CI)
- **Batched Transport** — Events are queued and sent in batches to minimize network overhead

### Server (`@stabilix/server`)
- **Event Ingestion** — Single `/api/report` endpoint accepts batched events
- **Error Fingerprinting** — Groups similar errors by message + stack signature
- **Source Map Restoration** — Upload source maps to restore minified stack traces
- **Alert System** — Configurable alert rules with 60-second check intervals and 5-minute cooldown
- **Stability Metrics** — JS error rate, API success rate with SLA pass/fail evaluation
- **Weekly Reports** — Automated stability reports sent every Monday at 9:00 AM via webhooks
- **Postmortem Management** — Create, track, and resolve incident postmortems with severity levels (P0–P3)
- **Webhook Integrations** — Feishu, DingTalk, WeCom, Microsoft Teams (Adaptive Cards)
- **SQLite Storage** — Zero-config database via `better-sqlite3`

### Dashboard (`@stabilix/dashboard`)
- **Error Overview** — Error counts, rates, trends, and top errors table
- **Performance Dashboard** — Core Web Vitals P50/P75 with trend charts
- **Stability Dashboard** — SLA pass/fail cards, error rate & API success rate trend charts
- **Alert Management** — Create, enable/disable, and delete alert rules
- **Postmortem Management** — Full CRUD with severity, category, root cause, fix actions, and prevention
- **Investigation View** — One-click deep dive: restored stack trace + session replay + request timeline
- **Weekly Report Subscriptions** — Subscribe webhooks to receive weekly stability reports

---

## Project Structure

```
stabilix/
├── packages/
│   ├── sdk/           # Browser SDK (TypeScript, Rollup)
│   ├── server/        # Express.js API server (TypeScript, SQLite)
│   ├── dashboard/     # React dashboard (Vite, Tailwind CSS, Recharts)
│   └── shared/        # Shared TypeScript types
├── scripts/
│   └── chaos-test.sh  # Chaos testing script (6 failure scenarios)
├── .github/
│   └── workflows/
│       └── ci.yml     # GitHub Actions CI pipeline
└── package.json       # npm workspaces root
```

---

## Quick Start

### Prerequisites

- **Node.js** >= 18
- **npm** >= 9

### Installation

```bash
git clone https://github.com/<your-username>/stabilix.git
cd stabilix
npm install
```

### Development

Start the server and dashboard in separate terminals:

```bash
# Terminal 1: Start the API server (port 3088)
npm run dev:server

# Terminal 2: Start the dashboard (port 3000)
npm run dev:dashboard
```

### Build

```bash
# Build all packages
npm run build

# Or build individually
npm run build:sdk
npm run build:server
npm run build:dashboard
```

### Chaos Testing

Simulate various failure scenarios to populate the dashboard with test data:

```bash
# Start the server first, then run:
bash scripts/chaos-test.sh
```

This sends 6 scenarios: JS error storms, API failures, CDN outages, white screens, performance degradation, and normal baseline traffic.

---

## SDK Integration

Add the SDK to your web application:

```html
<script src="path/to/stabilix-sdk.js"></script>
<script>
  Stabilix.init({
    appId: 'your-app-id',
    reportUrl: 'https://your-server.com/api/report',
  });
</script>
```

Or via npm:

```bash
npm install @stabilix/sdk
```

```typescript
import { init } from '@stabilix/sdk';

init({
  appId: 'your-app-id',
  reportUrl: 'https://your-server.com/api/report',
});
```

---

## Deployment

### Option 1: Git + Vercel (Recommended for Dashboard)

Since Stabilix is a monorepo, the server (Node.js + SQLite) and dashboard (static React app) are deployed separately.

#### Deploy the Dashboard to Vercel

1. **Push to GitHub**

   ```bash
   git init
   git add -A
   git commit -m "Initial commit"
   git remote add origin https://github.com/<your-username>/stabilix.git
   git push -u origin main
   ```

2. **Import project on Vercel**

   - Go to [vercel.com/new](https://vercel.com/new) and import your GitHub repository
   - Configure the project:
     - **Framework Preset**: Vite
     - **Root Directory**: `packages/dashboard`
     - **Build Command**: `cd ../.. && npm install && npm run build:dashboard`
     - **Output Directory**: `dist`
   - Add environment variable:
     - `VITE_API_BASE_URL` = `https://your-server-domain.com` (your deployed server URL)

3. **Deploy** — Vercel will auto-deploy on every push to `main`

#### Deploy the Server

The server requires a persistent Node.js runtime (SQLite needs filesystem access). Options:

- **Railway** / **Render** / **Fly.io** — Deploy as a Node.js app
  - Root directory: `packages/server`
  - Build command: `cd ../.. && npm install && npm run build:server`
  - Start command: `node dist/index.js`
  - Port: `3088`

- **VPS / Docker** — Run directly on a server
  ```bash
  npm install
  npm run build:server
  cd packages/server
  PORT=3088 node dist/index.js
  ```

- **Docker**
  ```dockerfile
  FROM node:20-alpine
  WORKDIR /app
  COPY package*.json ./
  COPY packages/ ./packages/
  RUN npm install && npm run build:server
  EXPOSE 3088
  CMD ["node", "packages/server/dist/index.js"]
  ```

### Option 2: Self-Hosted (All-in-One)

Run everything on a single machine:

```bash
npm install
npm run build

# Start server (serves API on port 3088)
npm run dev:server &

# Start dashboard (dev mode on port 3000, or serve built files)
npm run dev:dashboard
```

For production, use a process manager like PM2:

```bash
npm run build
pm2 start packages/server/dist/index.js --name stabilix-server
```

Serve the dashboard build output (`packages/dashboard/dist/`) via Nginx, Caddy, or any static file server.

---

## Configuration

### Dashboard API URL

The dashboard reads the API base URL from `VITE_API_BASE_URL` environment variable (defaults to `http://localhost:3088`).

### Server Port

Set the `PORT` environment variable (defaults to `3088`).

### SLA Targets

Configure SLA targets through the Stability Dashboard UI:
- **JS Error Rate**: Default target < 0.1%
- **API Success Rate**: Default target > 99.9%

### Alert Rules

Create alert rules through the Alert Management UI:
- Metrics: Error Count, Error Rate, API Success Rate
- Operators: Greater than, Less than
- Window: Configurable time window (minutes)
- Webhook: Feishu, DingTalk, WeCom, Microsoft Teams

---

## CI/CD

GitHub Actions runs on every PR and push to `main`:

| Job | Description |
|-----|-------------|
| **Lint & Build** | Builds SDK, Server, and Dashboard |
| **Type Check** | Runs `tsc --noEmit` on all packages |
| **SDK Size Gate** | Ensures SDK bundle < 10KB gzipped |

---

## Tech Stack

| Component | Technology |
|-----------|-----------|
| SDK | TypeScript, Rollup, rrweb |
| Server | Express.js, better-sqlite3, node-cron |
| Dashboard | React, React Router, Vite, Tailwind CSS, Recharts |
| CI/CD | GitHub Actions |
| Webhooks | Feishu, DingTalk, WeCom, Microsoft Teams |

---

## License

MIT
