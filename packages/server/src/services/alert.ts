import cron from 'node-cron';
import {
  getAlertRules,
  getErrorCount,
  getErrorRate,
  getApiSuccessRate,
} from '../db/queries';
import { sendWebhook } from '../utils/webhook';

// Track last alert time per rule to avoid spam
const lastAlertTime: Map<number, number> = new Map();
const COOLDOWN_MS = 5 * 60 * 1000; // 5 minutes

/**
 * Start the alert checking cron job (runs every 60 seconds)
 */
export function startAlertCron(): void {
  cron.schedule('* * * * *', async () => {
    try {
      await checkAlerts();
    } catch (error) {
      console.error('[Alert] Cron check failed:', error);
    }
  });
  console.log('[Alert] Alert cron started (every 60s)');
}

async function checkAlerts(): Promise<void> {
  const rules = getAlertRules();

  for (const rule of rules) {
    if (!rule.enabled) continue;

    // Cooldown check
    const lastTime = lastAlertTime.get(rule.id) || 0;
    if (Date.now() - lastTime < COOLDOWN_MS) continue;

    let currentValue: number;

    switch (rule.metric) {
      case 'error_count':
        currentValue = getErrorCount(rule.app_id, rule.window_minutes);
        break;
      case 'error_rate':
        currentValue = getErrorRate(rule.app_id, rule.window_minutes);
        break;
      case 'api_success_rate':
        currentValue = getApiSuccessRate(rule.app_id, rule.window_minutes);
        break;
      default:
        continue;
    }

    const triggered =
      rule.operator === 'gt'
        ? currentValue > rule.threshold
        : currentValue < rule.threshold;

    if (triggered) {
      const message = formatAlertMessage(rule.name, rule.metric, currentValue, rule.threshold, rule.operator);
      console.log(`[Alert] Rule "${rule.name}" triggered: ${currentValue} ${rule.operator} ${rule.threshold}`);

      const sent = await sendWebhook(rule.webhook_url, rule.webhook_type, message);
      if (sent) {
        lastAlertTime.set(rule.id, Date.now());
      }
    }
  }
}

function formatAlertMessage(
  name: string,
  metric: string,
  current: number,
  threshold: number,
  operator: string,
): string {
  const metricNames: Record<string, string> = {
    error_count: 'Error Count',
    error_rate: 'Error Rate',
    api_success_rate: 'API Success Rate',
  };

  const opStr = operator === 'gt' ? 'exceeds' : 'below';
  const metricName = metricNames[metric] || metric;
  const currentStr = metric.includes('rate') ? `${(current * 100).toFixed(2)}%` : String(current);
  const thresholdStr = metric.includes('rate') ? `${(threshold * 100).toFixed(2)}%` : String(threshold);

  return `🚨 [Alert] ${name}\n${metricName} ${opStr} threshold\nCurrent: ${currentStr}\nThreshold: ${thresholdStr}`;
}
