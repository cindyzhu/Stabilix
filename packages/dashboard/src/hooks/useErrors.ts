import { useState, useEffect } from 'react';
import { apiGet } from '../api/client';
import { getTimeRange } from '../utils/format';

interface ErrorOverview {
  totalErrors: number;
  errorRate: number;
  topErrors: { fingerprint: string; message: string; count: number; last_seen: string }[];
}

interface ErrorTrend {
  data: { time: string; count: number }[];
}

interface ErrorDetailData {
  fingerprint: string;
  message: string;
  stack: string;
  samples: any[];
  browsers: { browser: string; count: number }[];
  pages: { url: string; count: number }[];
}

export function useErrorOverview(appId: string, hours = 24) {
  const [data, setData] = useState<ErrorOverview | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { from, to } = getTimeRange(hours);
    setLoading(true);
    apiGet<ErrorOverview>('/api/errors/overview', { appId, from, to })
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [appId, hours]);

  return { data, loading };
}

export function useErrorTrend(appId: string, hours = 24, interval = '1h') {
  const [data, setData] = useState<ErrorTrend | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const { from, to } = getTimeRange(hours);
    setLoading(true);
    apiGet<ErrorTrend>('/api/errors/trend', { appId, from, to, interval })
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [appId, hours, interval]);

  return { data, loading };
}

export function useErrorDetail(appId: string, fingerprint: string) {
  const [data, setData] = useState<ErrorDetailData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiGet<ErrorDetailData>(`/api/errors/${fingerprint}`, { appId })
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [appId, fingerprint]);

  return { data, loading };
}
