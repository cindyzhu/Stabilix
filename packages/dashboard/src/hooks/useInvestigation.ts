import { useState, useEffect } from 'react';
import { apiGet } from '../api/client';

interface RecordingData {
  id: number;
  sessionId: string;
  duration: number;
  errorMessage: string | null;
  url: string | null;
  createdAt: string;
  events: any[];
}

interface RequestLogData {
  id: number;
  method: string;
  requestUrl: string;
  status: number;
  duration: number;
  requestHeaders?: Record<string, string>;
  responseHeaders?: Record<string, string>;
  requestBody?: string;
  responseBody?: string;
  errorMessage?: string;
  createdAt: string;
}

interface InvestigationData {
  error: {
    fingerprint: string;
    message: string;
    stack: string;
    originalStack?: string;
    samples: any[];
    browsers: { browser: string; count: number }[];
    pages: { url: string; count: number }[];
  };
  recordings: RecordingData[];
  requestLogs: RequestLogData[];
  sessionId: string | null;
}

export function useInvestigation(appId: string, fingerprint: string) {
  const [data, setData] = useState<InvestigationData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    apiGet<InvestigationData>(`/api/investigation/${fingerprint}`, { appId })
      .then(setData)
      .catch(console.error)
      .finally(() => setLoading(false));
  }, [appId, fingerprint]);

  return { data, loading };
}

export type { InvestigationData, RecordingData, RequestLogData };
