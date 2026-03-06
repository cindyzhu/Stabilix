import { useState, useEffect, useCallback } from 'react';
import { apiGet, apiPost, apiPut, apiDelete } from '../api/client';

interface AlertRule {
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

export function useAlerts(appId: string) {
  const [rules, setRules] = useState<AlertRule[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(() => {
    setLoading(true);
    apiGet<AlertRule[]>('/api/alerts', { appId })
      .then(setRules)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [appId]);

  useEffect(() => {
    refresh();
  }, [refresh]);

  const create = useCallback(
    async (data: {
      name: string;
      metric: string;
      operator: string;
      threshold: number;
      windowMinutes?: number;
      webhookUrl: string;
      webhookType?: string;
    }) => {
      await apiPost('/api/alerts', { appId, ...data });
      refresh();
    },
    [appId, refresh],
  );

  const toggle = useCallback(
    async (id: number, enabled: boolean) => {
      await apiPut(`/api/alerts/${id}`, { enabled: enabled ? 1 : 0 });
      refresh();
    },
    [refresh],
  );

  const remove = useCallback(
    async (id: number) => {
      await apiDelete(`/api/alerts/${id}`);
      refresh();
    },
    [refresh],
  );

  return { rules, loading, create, toggle, remove, refresh };
}
