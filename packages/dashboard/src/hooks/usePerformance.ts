import { useState, useEffect } from 'react';
import { apiGet } from '../api/client';
import { getTimeRange } from '../utils/format';

interface PerformanceOverview {
  lcp: { p50: number; p75: number; p90: number };
  fcp: { p50: number; p75: number; p90: number };
  cls: { avg: number; p75: number };
  inp: { p75: number; p90: number };
}

interface PerformanceTrend {
  data: { time: string; p50: number; p75: number }[];
}

export function usePerformanceOverview(appId: string, hours = 24) {
  const [data, setData] = useState<PerformanceOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { from, to } = getTimeRange(hours);
    setLoading(true);
    apiGet<PerformanceOverview>('/api/performance/overview', { appId, from, to })
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [appId, hours]);

  return { data, loading };
}

export function usePerformanceTrend(appId: string, metric: string, hours = 24, interval = '1h') {
  const [data, setData] = useState<PerformanceTrend | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { from, to } = getTimeRange(hours);
    setLoading(true);
    apiGet<PerformanceTrend>('/api/performance/trend', { appId, metric, from, to, interval })
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [appId, metric, hours, interval]);

  return { data, loading };
}
