import { useParams, useSearchParams, useNavigate } from 'react-router-dom';
import { useInvestigation } from '../hooks/useInvestigation';
import StackTrace from '../components/StackTrace';
import ReplayPlayer from '../components/ReplayPlayer';
import RequestTimeline from '../components/RequestTimeline';
import { formatDate } from '../utils/format';

export default function Investigation() {
  const { fingerprint } = useParams<{ fingerprint: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const appId = searchParams.get('appId') || 'demo-app';

  const { data, loading } = useInvestigation(appId, fingerprint!);

  if (loading) {
    return <div className="text-center text-gray-400 py-8">Loading investigation data...</div>;
  }

  if (!data) {
    return <div className="text-center text-gray-400 py-8">Investigation data not found</div>;
  }

  const { error, recordings, requestLogs } = data;
  const latestRecording = recordings[0];

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-xl font-bold text-gray-800">Investigation</h2>
          <p className="text-sm text-gray-500 mt-1">
            Fingerprint: {error.fingerprint}
            {data.sessionId && <span className="ml-4">Session: {data.sessionId}</span>}
          </p>
        </div>
        <button
          onClick={() => navigate(-1)}
          className="px-4 py-2 text-sm text-gray-600 bg-white border rounded-lg hover:bg-gray-50"
        >
          Back
        </button>
      </div>

      {/* Error info */}
      <div className="bg-red-50 border border-red-200 rounded-lg p-4">
        <div className="text-red-800 font-medium">{error.message}</div>
        {error.samples[0] && (
          <div className="text-xs text-red-500 mt-2">
            Last seen: {formatDate(error.samples[0].created_at)} |
            Page: {error.samples[0].url} |
            Browser: {error.samples[0].browser || 'Unknown'}
          </div>
        )}
      </div>

      {/* Stack trace */}
      <div>
        <StackTrace
          stack={error.stack}
          title={error.originalStack ? 'Stack Trace (Restored)' : 'Stack Trace'}
        />
        {error.originalStack && (
          <details className="mt-2">
            <summary className="text-xs text-gray-400 cursor-pointer hover:text-gray-600">
              View original stack
            </summary>
            <pre className="bg-gray-800 text-gray-400 rounded p-3 text-xs overflow-x-auto mt-1">
              {error.originalStack}
            </pre>
          </details>
        )}
      </div>

      {/* Session replay */}
      <div>
        <h3 className="text-sm font-medium text-gray-600 mb-3">
          Session Replay
          {latestRecording && (
            <span className="text-xs text-gray-400 ml-2">
              (Duration: {Math.round((latestRecording.duration || 0) / 1000)}s)
            </span>
          )}
        </h3>
        <ReplayPlayer events={latestRecording?.events || []} duration={latestRecording?.duration} />
      </div>

      {/* Request logs timeline */}
      <div>
        <h3 className="text-sm font-medium text-gray-600 mb-3">
          Request Logs
          <span className="text-xs text-gray-400 ml-2">({requestLogs.length} entries)</span>
        </h3>
        <RequestTimeline logs={requestLogs} />
      </div>

      {/* Recording list */}
      {recordings.length > 1 && (
        <div>
          <h3 className="text-sm font-medium text-gray-600 mb-3">
            Recording History ({recordings.length} entries)
          </h3>
          <div className="space-y-2">
            {recordings.map((rec) => (
              <div key={rec.id} className="bg-white rounded-lg p-3 shadow-sm flex items-center justify-between text-sm">
                <div>
                  <span className="text-gray-700">{formatDate(rec.createdAt)}</span>
                  <span className="text-gray-400 ml-3">{Math.round((rec.duration || 0) / 1000)}s</span>
                  {rec.url && <span className="text-gray-400 ml-3 text-xs">{rec.url}</span>}
                </div>
                {rec.errorMessage && (
                  <span className="text-red-500 text-xs truncate max-w-xs">{rec.errorMessage}</span>
                )}
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
