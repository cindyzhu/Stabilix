import { useState, useEffect } from 'react';
import { apiGet } from '../api/client';
import { getTimeRange } from '../utils/format';

interface SlaItem {
  target: number;
  current: number;
  pass: boolean;
}

export interface StabilityMetrics {
  jsErrorRate: number;
  apiSuccessRate: number;
  resourceErrorCount: number;
  whiteScreenCount: number;
  totalEvents: number;
  totalErrors: number;
  sla: {
    jsErrorRate: SlaItem;
    apiSuccessRate: SlaItem;
  };
}

export interface StabilityTrendPoint {
  time: string;
  errorRate: number;
  apiSuccessRate: number;
  errorCount: number;
  totalEvents: number;
}

interface StabilityTrend {
  data: StabilityTrendPoint[];
}

export function useStabilityMetrics(appId: string, hours = 24) {
  const [data, setData] = useState<StabilityMetrics | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { from, to } = getTimeRange(hours);
    setLoading(true);
    apiGet<StabilityMetrics>('/api/stability/metrics', { appId, from, to })
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [appId, hours]);

  return { data, loading };
}

export function useStabilityTrend(appId: string, hours = 24, interval = '1h') {
  const [data, setData] = useState<StabilityTrend | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { from, to } = getTimeRange(hours);
    setLoading(true);
    apiGet<StabilityTrend>('/api/stability/trend', { appId, from, to, interval })
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [appId, hours, interval]);

  return { data, loading };
}
