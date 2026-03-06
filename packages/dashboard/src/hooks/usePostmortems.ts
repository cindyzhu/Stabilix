import { useState, useEffect, useCallback } from 'react';
import { apiGet, apiPost, apiPut, apiDelete } from '../api/client';

export interface Postmortem {
  id: number;
  app_id: string;
  title: string;
  category: string;
  severity: string;
  fingerprint: string | null;
  timeline: string | null;
  root_cause: string | null;
  impact: string | null;
  fix_action: string | null;
  prevention: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface PostmortemStats {
  total: number;
  open: number;
  resolved: number;
  byCategory: { category: string; count: number }[];
}

export function usePostmortems(appId: string, statusFilter?: string) {
  const [list, setList] = useState<Postmortem[]>([]);
  const [stats, setStats] = useState<PostmortemStats | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(() => {
    setLoading(true);
    const params: Record<string, string> = { appId };
    if (statusFilter) params.status = statusFilter;

    Promise.all([
      apiGet<Postmortem[]>('/api/postmortems', params),
      apiGet<PostmortemStats>('/api/postmortems/stats', { appId }),
    ])
      .then(([items, s]) => { setList(items); setStats(s); })
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [appId, statusFilter]);

  useEffect(() => { refresh(); }, [refresh]);

  const create = useCallback(
    async (data: {
      title: string;
      category?: string;
      severity?: string;
      fingerprint?: string;
      timeline?: string;
      rootCause?: string;
      impact?: string;
      fixAction?: string;
      prevention?: string;
    }) => {
      await apiPost('/api/postmortems', { appId, ...data });
      refresh();
    },
    [appId, refresh],
  );

  const update = useCallback(
    async (id: number, data: Partial<{
      title: string;
      category: string;
      severity: string;
      timeline: string;
      rootCause: string;
      impact: string;
      fixAction: string;
      prevention: string;
      status: string;
    }>) => {
      await apiPut(`/api/postmortems/${id}`, data);
      refresh();
    },
    [refresh],
  );

  const remove = useCallback(
    async (id: number) => {
      await apiDelete(`/api/postmortems/${id}`);
      refresh();
    },
    [refresh],
  );

  return { list, stats, loading, create, update, remove, refresh };
}
