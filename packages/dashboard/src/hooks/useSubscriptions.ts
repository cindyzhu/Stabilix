import { useState, useEffect, useCallback } from 'react';
import { apiGet, apiPost, apiPut, apiDelete } from '../api/client';

export interface Subscription {
  id: number;
  app_id: string;
  name: string;
  webhook_url: string;
  webhook_type: string;
  schedule: string;
  enabled: number;
  created_at: string;
}

export function useSubscriptions(appId: string) {
  const [list, setList] = useState<Subscription[]>([]);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(() => {
    setLoading(true);
    apiGet<Subscription[]>('/api/stability/subscriptions', { appId })
      .then(setList)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [appId]);

  useEffect(() => { refresh(); }, [refresh]);

  const create = useCallback(
    async (data: { name: string; webhookUrl: string; webhookType?: string; schedule?: string }) => {
      await apiPost('/api/stability/subscriptions', { appId, ...data });
      refresh();
    },
    [appId, refresh],
  );

  const toggle = useCallback(
    async (id: number, enabled: boolean) => {
      await apiPut(`/api/stability/subscriptions/${id}`, { enabled: enabled ? 1 : 0 });
      refresh();
    },
    [refresh],
  );

  const remove = useCallback(
    async (id: number) => {
      await apiDelete(`/api/stability/subscriptions/${id}`);
      refresh();
    },
    [refresh],
  );

  return { list, loading, create, toggle, remove, refresh };
}
