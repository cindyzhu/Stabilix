import { useState } from 'react';
import MetricCard from '../components/MetricCard';
import TrendChart from '../components/TrendChart';
import ErrorTable from '../components/ErrorTable';
import FilterBar from '../components/FilterBar';
import { useErrorOverview, useErrorTrend } from '../hooks/useErrors';
import { formatNumber, formatPercent } from '../utils/format';

export default function Overview() {
  const [appId, setAppId] = useState('demo-app');
  const [hours, setHours] = useState(24);

  const { data: overview, loading: overviewLoading } = useErrorOverview(appId, hours);
  const { data: trend, loading: trendLoading } = useErrorTrend(appId, hours);

  return (
    <div>
      <h2 className="text-xl font-bold text-gray-800 mb-4">Error Overview</h2>
      <FilterBar appId={appId} onAppIdChange={setAppId} hours={hours} onHoursChange={setHours} />

      {/* Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
        <MetricCard
          title="Total Errors"
          value={overview ? formatNumber(overview.totalErrors) : '-'}
          color={overview && overview.totalErrors > 0 ? 'red' : 'green'}
        />
        <MetricCard
          title="Error Rate"
          value={overview ? formatPercent(overview.errorRate) : '-'}
          color={
            overview
              ? overview.errorRate > 0.01
                ? 'red'
                : overview.errorRate > 0.001
                  ? 'yellow'
                  : 'green'
              : 'gray'
          }
        />
        <MetricCard
          title="Error Types"
          value={overview ? String(overview.topErrors.length) : '-'}
          color="blue"
        />
      </div>

      {/* Trend Chart */}
      {trend && trend.data.length > 0 && (
        <div className="mb-6">
          <TrendChart data={trend.data} dataKey="count" title="Error Trend" color="#EF4444" />
        </div>
      )}

      {/* Top Errors Table */}
      {overview && <ErrorTable errors={overview.topErrors} appId={appId} />}

      {(overviewLoading || trendLoading) && (
        <div className="text-center text-gray-400 py-8">Loading...</div>
      )}
    </div>
  );
}
