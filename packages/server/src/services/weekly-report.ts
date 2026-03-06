import cron from 'node-cron';
import { getEnabledSubscriptions, getStabilityMetrics, getSlaConfig } from '../db/queries';
import { sendWebhook } from '../utils/webhook';

/**
 * Start weekly report cron (every Monday 9:00 AM)
 */
export function startWeeklyReportCron(): void {
  cron.schedule('0 9 * * 1', async () => {
    try {
      await sendWeeklyReports();
    } catch (error) {
      console.error('[WeeklyReport] Cron failed:', error);
    }
  });
  console.log('[WeeklyReport] Weekly report cron started (Mon 9:00)');
}

async function sendWeeklyReports(): Promise<void> {
  const subscriptions = getEnabledSubscriptions();

  // Group subscriptions by app_id
  const byApp: Record<string, typeof subscriptions> = {};
  for (const sub of subscriptions) {
    if (!byApp[sub.app_id]) byApp[sub.app_id] = [];
    byApp[sub.app_id].push(sub);
  }

  const to = new Date().toISOString();
  const from = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString();

  for (const [appId, subs] of Object.entries(byApp)) {
    const slaConfig = getSlaConfig(appId);
    const slaTargets = slaConfig
      ? { jsErrorRateTarget: slaConfig.js_error_rate_target, apiSuccessRateTarget: slaConfig.api_success_rate_target }
      : undefined;

    const metrics = getStabilityMetrics(appId, from, to, slaTargets);
    const message = formatWeeklyReport(appId, metrics);

    for (const sub of subs) {
      try {
        await sendWebhook(sub.webhook_url, sub.webhook_type, message);
      } catch (error) {
        console.error(`[WeeklyReport] Failed to send to ${sub.name}:`, error);
      }
    }
  }
}

function formatWeeklyReport(
  appId: string,
  metrics: ReturnType<typeof getStabilityMetrics>,
): string {
  const jsErrorRateStr = `${(metrics.jsErrorRate * 100).toFixed(3)}%`;
  const apiSuccessStr = `${(metrics.apiSuccessRate * 100).toFixed(3)}%`;
  const jsTarget = `${(metrics.sla.jsErrorRate.target * 100).toFixed(2)}%`;
  const apiTarget = `${(metrics.sla.apiSuccessRate.target * 100).toFixed(2)}%`;
  const jsPass = metrics.sla.jsErrorRate.pass ? 'PASS' : 'FAIL';
  const apiPass = metrics.sla.apiSuccessRate.pass ? 'PASS' : 'FAIL';

  return [
    `[${appId}] Weekly Stability Report`,
    `---`,
    `Total Events: ${metrics.totalEvents}`,
    `Total Errors: ${metrics.totalErrors}`,
    ``,
    `JS Error Rate: ${jsErrorRateStr} (target < ${jsTarget}) [${jsPass}]`,
    `API Success Rate: ${apiSuccessStr} (target > ${apiTarget}) [${apiPass}]`,
    `Resource Errors: ${metrics.resourceErrorCount}`,
    `White Screens: ${metrics.whiteScreenCount}`,
  ].join('\n');
}

/**
 * Manually trigger a report for testing
 */
export { sendWeeklyReports };
