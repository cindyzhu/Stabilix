import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import StackTrace from '../components/StackTrace';
import { useErrorDetail } from '../hooks/useErrors';
import { formatDate } from '../utils/format';

export default function ErrorDetail() {
  const { fingerprint } = useParams<{ fingerprint: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const appId = searchParams.get('appId') || 'demo-app';

  const { data, loading } = useErrorDetail(appId, fingerprint!);

  if (loading) {
    return <div className="text-center text-gray-400 py-8">Loading...</div>;
  }

  if (!data || data.samples.length === 0) {
    return <div className="text-center text-gray-400 py-8">Error details not found</div>;
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-xl font-bold text-gray-800">Error Detail</h2>
        <button
          onClick={() => navigate(`/investigation/${fingerprint}?appId=${appId}`)}
          className="px-4 py-2 text-sm text-white bg-blue-600 rounded-lg hover:bg-blue-700"
        >
          Investigate
        </button>
      </div>
      <p className="text-sm text-gray-500 mb-6">Fingerprint: {data.fingerprint}</p>

      {/* Error message */}
      <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
        <div className="text-red-800 font-medium">{data.message}</div>
      </div>

      {/* Stack trace */}
      <div className="mb-6">
        <StackTrace stack={data.stack} />
      </div>

      {/* Dimension breakdown */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        {/* Browser distribution */}
        <div className="bg-white rounded-lg p-4 shadow-sm">
          <h3 className="text-sm font-medium text-gray-600 mb-3">Browser Distribution</h3>
          {data.browsers.length === 0 ? (
            <p className="text-sm text-gray-400">No data</p>
          ) : (
            <div className="space-y-2">
              {data.browsers.map((b) => (
                <div key={b.browser} className="flex items-center justify-between text-sm">
                  <span className="text-gray-700">{b.browser || 'Unknown'}</span>
                  <span className="text-gray-500">{b.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Page distribution */}
        <div className="bg-white rounded-lg p-4 shadow-sm">
          <h3 className="text-sm font-medium text-gray-600 mb-3">Page Distribution</h3>
          {data.pages.length === 0 ? (
            <p className="text-sm text-gray-400">No data</p>
          ) : (
            <div className="space-y-2">
              {data.pages.map((p) => (
                <div key={p.url} className="flex items-center justify-between text-sm">
                  <span className="text-gray-700 truncate max-w-xs" title={p.url}>
                    {p.url}
                  </span>
                  <span className="text-gray-500">{p.count}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Recent occurrences */}
      <div className="bg-white rounded-lg p-4 shadow-sm">
        <h3 className="text-sm font-medium text-gray-600 mb-3">Recent Occurrences</h3>
        <div className="space-y-2">
          {data.samples.map((s, i) => (
            <div key={i} className="flex items-center text-sm text-gray-600 gap-4 py-1 border-b border-gray-50 last:border-0">
              <span className="text-gray-400 w-36">{formatDate(s.created_at)}</span>
              <span className="text-gray-500">{s.browser || 'Unknown'} / {s.os || 'Unknown'}</span>
              <span className="text-gray-400 truncate">{s.url}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
