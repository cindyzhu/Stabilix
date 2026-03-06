import { useState } from 'react';
import MetricCard from '../components/MetricCard';
import TrendChart from '../components/TrendChart';
import FilterBar from '../components/FilterBar';
import { usePerformanceOverview, usePerformanceTrend } from '../hooks/usePerformance';
import { formatMs } from '../utils/format';

// Core Web Vitals thresholds (from Google)
function lcpColor(p75: number): 'green' | 'yellow' | 'red' {
  if (p75 <= 2500) return 'green';
  if (p75 <= 4000) return 'yellow';
  return 'red';
}

function fcpColor(p75: number): 'green' | 'yellow' | 'red' {
  if (p75 <= 1800) return 'green';
  if (p75 <= 3000) return 'yellow';
  return 'red';
}

function clsColor(p75: number): 'green' | 'yellow' | 'red' {
  if (p75 <= 0.1) return 'green';
  if (p75 <= 0.25) return 'yellow';
  return 'red';
}

function inpColor(p75: number): 'green' | 'yellow' | 'red' {
  if (p75 <= 200) return 'green';
  if (p75 <= 500) return 'yellow';
  return 'red';
}

export default function Performance() {
  const [appId, setAppId] = useState('demo-app');
  const [hours, setHours] = useState(24);
  const [selectedMetric, setSelectedMetric] = useState('lcp');

  const { data: overview, loading: overviewLoading } = usePerformanceOverview(appId, hours);
  const { data: trend } = usePerformanceTrend(appId, selectedMetric, hours);

  const metrics = [
    { key: 'lcp', label: 'LCP' },
    { key: 'fcp', label: 'FCP' },
    { key: 'cls', label: 'CLS' },
    { key: 'inp', label: 'INP' },
  ];

  return (
    <div>
      <h2 className="text-xl font-bold text-gray-800 mb-4">Performance Metrics</h2>
      <FilterBar appId={appId} onAppIdChange={setAppId} hours={hours} onHoursChange={setHours} />

      {/* Metric Cards */}
      <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
        <MetricCard
          title="LCP (P75)"
          value={overview ? formatMs(overview.lcp.p75) : '-'}
          subtitle="Largest Contentful Paint"
          color={overview ? lcpColor(overview.lcp.p75) : 'gray'}
        />
        <MetricCard
          title="FCP (P75)"
          value={overview ? formatMs(overview.fcp.p75) : '-'}
          subtitle="First Contentful Paint"
          color={overview ? fcpColor(overview.fcp.p75) : 'gray'}
        />
        <MetricCard
          title="CLS (P75)"
          value={overview ? overview.cls.p75.toFixed(3) : '-'}
          subtitle="Cumulative Layout Shift"
          color={overview ? clsColor(overview.cls.p75) : 'gray'}
        />
        <MetricCard
          title="INP (P75)"
          value={overview ? formatMs(overview.inp.p75) : '-'}
          subtitle="Interaction to Next Paint"
          color={overview ? inpColor(overview.inp.p75) : 'gray'}
        />
      </div>

      {/* Metric selector */}
      <div className="flex gap-2 mb-4">
        {metrics.map((m) => (
          <button
            key={m.key}
            onClick={() => setSelectedMetric(m.key)}
            className={`px-3 py-1.5 rounded text-sm ${
              selectedMetric === m.key
                ? 'bg-blue-600 text-white'
                : 'bg-white text-gray-600 border hover:bg-gray-50'
            }`}
          >
            {m.label}
          </button>
        ))}
      </div>

      {/* Trend Chart */}
      {trend && trend.data.length > 0 && (
        <TrendChart
          data={trend.data}
          dataKey="p75"
          title={`${selectedMetric.toUpperCase()} Trend`}
          color="#3B82F6"
          secondaryDataKey="p50"
          secondaryColor="#9CA3AF"
        />
      )}

      {overviewLoading && <div className="text-center text-gray-400 py-8">Loading...</div>}
    </div>
  );
}
