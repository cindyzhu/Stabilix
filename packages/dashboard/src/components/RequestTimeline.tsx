import { useState } from 'react';
import type { RequestLogData } from '../hooks/useInvestigation';
import { formatDate, formatMs } from '../utils/format';

interface RequestTimelineProps {
  logs: RequestLogData[];
}

function getStatusColor(status: number): string {
  if (status >= 200 && status < 300) return 'text-green-600';
  if (status >= 400 && status < 500) return 'text-yellow-600';
  if (status >= 500) return 'text-red-600';
  if (status === 0) return 'text-red-600';
  return 'text-gray-600';
}

function getStatusBg(status: number): string {
  if (status >= 200 && status < 300) return 'bg-green-50';
  if (status >= 400) return 'bg-red-50';
  if (status === 0) return 'bg-red-50';
  return 'bg-gray-50';
}

function getMethodBadge(method: string): string {
  const map: Record<string, string> = {
    GET: 'bg-blue-100 text-blue-700',
    POST: 'bg-green-100 text-green-700',
    PUT: 'bg-yellow-100 text-yellow-700',
    DELETE: 'bg-red-100 text-red-700',
    PATCH: 'bg-purple-100 text-purple-700',
  };
  return map[method] || 'bg-gray-100 text-gray-700';
}

export default function RequestTimeline({ logs }: RequestTimelineProps) {
  const [expandedId, setExpandedId] = useState<number | null>(null);

  if (logs.length === 0) {
    return (
      <div className="bg-gray-100 rounded-lg p-8 text-center text-gray-400 text-sm">
        No request logs
      </div>
    );
  }

  return (
    <div className="space-y-2">
      {logs.map((log) => (
        <div key={log.id} className={`rounded-lg border ${getStatusBg(log.status)}`}>
          <button
            className="w-full flex items-center gap-3 px-4 py-3 text-left text-sm"
            onClick={() => setExpandedId(expandedId === log.id ? null : log.id)}
          >
            {/* 方法标签 */}
            <span className={`px-2 py-0.5 rounded text-xs font-mono font-medium ${getMethodBadge(log.method)}`}>
              {log.method}
            </span>

            {/* URL */}
            <span className="text-gray-700 truncate flex-1 font-mono text-xs" title={log.requestUrl}>
              {log.requestUrl}
            </span>

            {/* 状态码 */}
            <span className={`font-mono font-medium ${getStatusColor(log.status)}`}>
              {log.status || 'ERR'}
            </span>

            {/* 耗时 */}
            <span className="text-gray-400 text-xs w-16 text-right">
              {formatMs(log.duration)}
            </span>

            {/* 时间 */}
            <span className="text-gray-400 text-xs w-28 text-right">
              {formatDate(log.createdAt)}
            </span>

            {/* 展开箭头 */}
            <span className="text-gray-400 text-xs">
              {expandedId === log.id ? '▼' : '▶'}
            </span>
          </button>

          {/* 展开详情 */}
          {expandedId === log.id && (
            <div className="border-t px-4 py-3 space-y-3 bg-white">
              {log.errorMessage && (
                <div>
                  <div className="text-xs font-medium text-red-600 mb-1">Error Message</div>
                  <div className="text-xs text-red-500 font-mono">{log.errorMessage}</div>
                </div>
              )}
              {log.requestHeaders && (
                <div>
                  <div className="text-xs font-medium text-gray-500 mb-1">Request Headers</div>
                  <pre className="text-xs text-gray-600 bg-gray-50 p-2 rounded overflow-auto max-h-32">
                    {JSON.stringify(log.requestHeaders, null, 2)}
                  </pre>
                </div>
              )}
              {log.requestBody && (
                <div>
                  <div className="text-xs font-medium text-gray-500 mb-1">Request Body</div>
                  <pre className="text-xs text-gray-600 bg-gray-50 p-2 rounded overflow-auto max-h-32">
                    {log.requestBody}
                  </pre>
                </div>
              )}
              {log.responseHeaders && (
                <div>
                  <div className="text-xs font-medium text-gray-500 mb-1">Response Headers</div>
                  <pre className="text-xs text-gray-600 bg-gray-50 p-2 rounded overflow-auto max-h-32">
                    {JSON.stringify(log.responseHeaders, null, 2)}
                  </pre>
                </div>
              )}
              {log.responseBody && (
                <div>
                  <div className="text-xs font-medium text-gray-500 mb-1">Response Body</div>
                  <pre className="text-xs text-gray-600 bg-gray-50 p-2 rounded overflow-auto max-h-32">
                    {log.responseBody}
                  </pre>
                </div>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}
