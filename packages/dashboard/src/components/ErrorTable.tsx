import { useNavigate } from 'react-router-dom';
import { formatDate, formatNumber } from '../utils/format';

interface ErrorItem {
  fingerprint: string;
  message: string;
  count: number;
  last_seen: string;
}

interface ErrorTableProps {
  errors: ErrorItem[];
  appId: string;
}

export default function ErrorTable({ errors, appId }: ErrorTableProps) {
  const navigate = useNavigate();

  return (
    <div className="bg-white rounded-lg shadow-sm overflow-hidden">
      <div className="px-4 py-3 border-b border-gray-100">
        <h3 className="text-sm font-medium text-gray-600">Top Errors</h3>
      </div>
      <table className="w-full">
        <thead>
          <tr className="bg-gray-50 text-left text-xs text-gray-500">
            <th className="px-4 py-2 font-medium">Error Message</th>
            <th className="px-4 py-2 font-medium w-24 text-right">Count</th>
            <th className="px-4 py-2 font-medium w-36 text-right">Last Seen</th>
          </tr>
        </thead>
        <tbody>
          {errors.length === 0 && (
            <tr>
              <td colSpan={3} className="px-4 py-8 text-center text-gray-400 text-sm">
                No error data
              </td>
            </tr>
          )}
          {errors.map((error) => (
            <tr
              key={error.fingerprint}
              className="border-t border-gray-50 hover:bg-blue-50 cursor-pointer"
              onClick={() => navigate(`/errors/${error.fingerprint}?appId=${appId}`)}
            >
              <td className="px-4 py-3">
                <div className="text-sm text-gray-800 truncate max-w-lg" title={error.message}>
                  {error.message}
                </div>
                <div className="text-xs text-gray-400 mt-0.5">{error.fingerprint}</div>
              </td>
              <td className="px-4 py-3 text-right text-sm font-medium text-red-600">
                {formatNumber(error.count)}
              </td>
              <td className="px-4 py-3 text-right text-xs text-gray-500">
                {formatDate(error.last_seen)}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
