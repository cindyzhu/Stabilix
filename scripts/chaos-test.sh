#!/bin/bash
# ============================================================
# Chaos Test Script - Simulate various failure scenarios
# Usage: bash scripts/chaos-test.sh [server_url]
# ============================================================

SERVER=${1:-"http://localhost:3088"}
APP_ID="demo-app"

echo "=== Chaos Test: Frontend Stability System ==="
echo "Server: $SERVER"
echo "AppId: $APP_ID"
echo ""

# ---- Scenario 1: JS Error Storm ----
echo "[Scenario 1] JS Error Storm - Simulating burst of JS errors..."
for i in $(seq 1 5); do
  curl -s -X POST "$SERVER/api/report" \
    -H "Content-Type: application/json" \
    -d "[
      {\"type\":\"js_error\",\"appId\":\"$APP_ID\",\"message\":\"TypeError: Cannot read property 'data' of undefined\",\"stack\":\"TypeError: Cannot read property 'data' of undefined\\n    at fetchData (app.js:42:15)\",\"url\":\"/dashboard\",\"userAgent\":\"Mozilla/5.0\",\"sessionId\":\"chaos-session-$i\"},
      {\"type\":\"js_error\",\"appId\":\"$APP_ID\",\"message\":\"RangeError: Maximum call stack size exceeded\",\"stack\":\"RangeError: Maximum call stack size exceeded\\n    at recursive (util.js:10:3)\",\"url\":\"/settings\",\"userAgent\":\"Mozilla/5.0\",\"sessionId\":\"chaos-session-$i\"},
      {\"type\":\"js_error\",\"appId\":\"$APP_ID\",\"message\":\"SyntaxError: Unexpected token '<'\",\"stack\":\"SyntaxError: Unexpected token '<'\\n    at JSON.parse (<anonymous>)\",\"url\":\"/api-page\",\"userAgent\":\"Mozilla/5.0\",\"sessionId\":\"chaos-session-$i\"}
    ]" > /dev/null
done
echo "  -> Sent 15 JS errors (5 batches x 3 errors)"

# ---- Scenario 2: API Failures ----
echo "[Scenario 2] API Failures - Simulating 500/502/503 errors..."
for i in $(seq 1 3); do
  curl -s -X POST "$SERVER/api/report" \
    -H "Content-Type: application/json" \
    -d "[
      {\"type\":\"api_error\",\"appId\":\"$APP_ID\",\"method\":\"GET\",\"requestUrl\":\"/api/users\",\"status\":500,\"duration\":1200,\"sessionId\":\"chaos-api-$i\"},
      {\"type\":\"api_error\",\"appId\":\"$APP_ID\",\"method\":\"POST\",\"requestUrl\":\"/api/orders\",\"status\":502,\"duration\":30000,\"isTimeout\":true,\"sessionId\":\"chaos-api-$i\"},
      {\"type\":\"api_error\",\"appId\":\"$APP_ID\",\"method\":\"GET\",\"requestUrl\":\"/api/config\",\"status\":503,\"duration\":5000,\"sessionId\":\"chaos-api-$i\"},
      {\"type\":\"api_metric\",\"appId\":\"$APP_ID\",\"method\":\"GET\",\"requestUrl\":\"/api/products\",\"status\":200,\"duration\":150,\"sessionId\":\"chaos-api-$i\"},
      {\"type\":\"api_metric\",\"appId\":\"$APP_ID\",\"method\":\"GET\",\"requestUrl\":\"/api/home\",\"status\":200,\"duration\":80,\"sessionId\":\"chaos-api-$i\"}
    ]" > /dev/null
done
echo "  -> Sent 9 API errors + 6 API successes (API success rate ~40%)"

# ---- Scenario 3: Resource Load Failures ----
echo "[Scenario 3] Resource Load Failures - Simulating CDN outage..."
curl -s -X POST "$SERVER/api/report" \
  -H "Content-Type: application/json" \
  -d "[
    {\"type\":\"resource_error\",\"appId\":\"$APP_ID\",\"tagName\":\"script\",\"src\":\"https://cdn.example.com/js/vendor.js\",\"url\":\"/home\",\"userAgent\":\"Mozilla/5.0\"},
    {\"type\":\"resource_error\",\"appId\":\"$APP_ID\",\"tagName\":\"link\",\"src\":\"https://cdn.example.com/css/main.css\",\"url\":\"/home\",\"userAgent\":\"Mozilla/5.0\"},
    {\"type\":\"resource_error\",\"appId\":\"$APP_ID\",\"tagName\":\"img\",\"src\":\"https://cdn.example.com/img/banner.png\",\"url\":\"/home\",\"userAgent\":\"Mozilla/5.0\"},
    {\"type\":\"resource_error\",\"appId\":\"$APP_ID\",\"tagName\":\"script\",\"src\":\"https://cdn.example.com/js/app.js\",\"url\":\"/dashboard\",\"userAgent\":\"Mozilla/5.0\"}
  ]" > /dev/null
echo "  -> Sent 4 resource load errors (CDN outage simulation)"

# ---- Scenario 4: White Screen ----
echo "[Scenario 4] White Screen - Simulating blank page detection..."
curl -s -X POST "$SERVER/api/report" \
  -H "Content-Type: application/json" \
  -d "[
    {\"type\":\"white_screen\",\"appId\":\"$APP_ID\",\"url\":\"/home\",\"userAgent\":\"Mozilla/5.0\",\"rootSelector\":\"#app\",\"emptyPoints\":16,\"totalPoints\":16,\"sessionId\":\"chaos-ws-1\"},
    {\"type\":\"white_screen\",\"appId\":\"$APP_ID\",\"url\":\"/dashboard\",\"userAgent\":\"Mozilla/5.0\",\"rootSelector\":\"#root\",\"emptyPoints\":14,\"totalPoints\":16,\"sessionId\":\"chaos-ws-2\"}
  ]" > /dev/null
echo "  -> Sent 2 white screen events"

# ---- Scenario 5: Performance Degradation ----
echo "[Scenario 5] Performance Degradation - Simulating slow pages..."
curl -s -X POST "$SERVER/api/report" \
  -H "Content-Type: application/json" \
  -d "[
    {\"type\":\"performance\",\"appId\":\"$APP_ID\",\"lcp\":8500,\"fcp\":4200,\"cls\":0.35,\"inp\":800,\"url\":\"/home\",\"userAgent\":\"Mozilla/5.0\"},
    {\"type\":\"performance\",\"appId\":\"$APP_ID\",\"lcp\":6200,\"fcp\":3500,\"cls\":0.22,\"inp\":600,\"url\":\"/dashboard\",\"userAgent\":\"Mozilla/5.0\"},
    {\"type\":\"performance\",\"appId\":\"$APP_ID\",\"lcp\":1200,\"fcp\":800,\"cls\":0.05,\"inp\":120,\"url\":\"/settings\",\"userAgent\":\"Mozilla/5.0\"}
  ]" > /dev/null
echo "  -> Sent 3 performance events (2 degraded + 1 normal)"

# ---- Scenario 6: Normal traffic (baseline) ----
echo "[Scenario 6] Normal Traffic - Sending baseline events..."
for i in $(seq 1 10); do
  curl -s -X POST "$SERVER/api/report" \
    -H "Content-Type: application/json" \
    -d "[
      {\"type\":\"api_metric\",\"appId\":\"$APP_ID\",\"method\":\"GET\",\"requestUrl\":\"/api/feed\",\"status\":200,\"duration\":$((50 + RANDOM % 200)),\"sessionId\":\"normal-$i\"},
      {\"type\":\"api_metric\",\"appId\":\"$APP_ID\",\"method\":\"GET\",\"requestUrl\":\"/api/profile\",\"status\":200,\"duration\":$((30 + RANDOM % 150)),\"sessionId\":\"normal-$i\"},
      {\"type\":\"performance\",\"appId\":\"$APP_ID\",\"lcp\":$((800 + RANDOM % 600)),\"fcp\":$((400 + RANDOM % 400)),\"cls\":0.0$((RANDOM % 10)),\"inp\":$((50 + RANDOM % 100)),\"url\":\"/home\",\"userAgent\":\"Mozilla/5.0\"}
    ]" > /dev/null
done
echo "  -> Sent 20 normal API metrics + 10 normal performance events"

echo ""
echo "=== Chaos Test Complete ==="
echo ""
echo "Verify the results:"
echo "  1. Error Overview:    $SERVER/api/errors/overview?appId=$APP_ID"
echo "  2. Stability Metrics: $SERVER/api/stability/metrics?appId=$APP_ID"
echo "  3. Dashboard:         http://localhost:3000/overview"
echo "  4. Stability:         http://localhost:3000/stability"
echo ""
echo "Expected outcomes:"
echo "  - JS Error Rate should be elevated (SLA FAIL expected)"
echo "  - API Success Rate should be below 99.9% (SLA FAIL expected)"
echo "  - Resource errors and white screens should appear"
echo "  - Alert rules (if configured) should trigger notifications"
