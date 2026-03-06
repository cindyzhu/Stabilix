import { useState, useEffect, useCallback } from 'react';
import { apiGet, apiPut } from '../api/client';

export interface SlaConfig {
  app_id: string;
  js_error_rate_target: number;
  api_success_rate_target: number;
}

export function useSlaConfig(appId: string) {
  const [config, setConfig] = useState<SlaConfig | null>(null);
  const [loading, setLoading] = useState(true);

  const refresh = useCallback(() => {
    setLoading(true);
    apiGet<SlaConfig>('/api/stability/sla', { appId })
      .then(setConfig)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [appId]);

  useEffect(() => { refresh(); }, [refresh]);

  const update = useCallback(
    async (jsErrorRateTarget: number, apiSuccessRateTarget: number) => {
      await apiPut('/api/stability/sla', { appId, jsErrorRateTarget, apiSuccessRateTarget });
      refresh();
    },
    [appId, refresh],
  );

  return { config, loading, update, refresh };
}
