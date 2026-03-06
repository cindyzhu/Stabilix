import { useState } from 'react';
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  ReferenceLine,
} from 'recharts';
import MetricCard from '../components/MetricCard';
import FilterBar from '../components/FilterBar';
import { useStabilityMetrics, useStabilityTrend } from '../hooks/useStability';
import { useSlaConfig } from '../hooks/useSlaConfig';
import { useSubscriptions } from '../hooks/useSubscriptions';
import { formatPercent, formatNumber } from '../utils/format';

function SlaCard({
  label,
  target,
  current,
  pass,
  formatFn,
}: {
  label: string;
  target: number;
  current: number;
  pass: boolean;
  formatFn: (n: number) => string;
}) {
  return (
    <div
      className={`rounded-lg p-4 shadow-sm border-l-4 ${
        pass ? 'border-green-500 bg-green-50' : 'border-red-500 bg-red-50'
      }`}
    >
      <div className="flex items-center justify-between">
        <div>
          <div className="text-sm text-gray-500">{label}</div>
          <div className="text-2xl font-bold mt-1">{formatFn(current)}</div>
        </div>
        <div className="text-right">
          <div
            className={`text-xs font-medium px-2 py-1 rounded ${
              pass ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
            }`}
          >
            {pass ? 'SLA PASS' : 'SLA FAIL'}
          </div>
          <div className="text-xs text-gray-400 mt-1">
            Target: {formatFn(target)}
          </div>
        </div>
      </div>
    </div>
  );
}

const webhookTypeOptions = [
  { value: 'feishu', label: 'Feishu' },
  { value: 'dingtalk', label: 'DingTalk' },
  { value: 'wecom', label: 'WeCom' },
  { value: 'teams', label: 'Microsoft Teams' },
];

export default function Stability() {
  const [appId, setAppId] = useState('demo-app');
  const [hours, setHours] = useState(24);

  const { data: metrics, loading: metricsLoading } = useStabilityMetrics(appId, hours);
  const { data: trend, loading: trendLoading } = useStabilityTrend(
    appId,
    hours,
    hours > 48 ? '1d' : '1h',
  );
  const { config: slaConfig, update: updateSla } = useSlaConfig(appId);
  const { list: subscriptions, create: createSub, toggle: toggleSub, remove: removeSub } = useSubscriptions(appId);

  const loading = metricsLoading || trendLoading;

  // SLA settings form
  const [showSlaForm, setShowSlaForm] = useState(false);
  const [slaForm, setSlaForm] = useState({ jsErrorRate: '', apiSuccessRate: '' });

  const handleSlaOpen = () => {
    if (slaConfig) {
      setSlaForm({
        jsErrorRate: String(slaConfig.js_error_rate_target * 100),
        apiSuccessRate: String(slaConfig.api_success_rate_target * 100),
      });
    }
    setShowSlaForm(true);
  };

  const handleSlaSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await updateSla(
      parseFloat(slaForm.jsErrorRate) / 100,
      parseFloat(slaForm.apiSuccessRate) / 100,
    );
    setShowSlaForm(false);
  };

  // Subscription form
  const [showSubForm, setShowSubForm] = useState(false);
  const [subForm, setSubForm] = useState({
    name: '',
    webhookUrl: '',
    webhookType: 'feishu',
  });

  const handleSubSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await createSub({
      name: subForm.name,
      webhookUrl: subForm.webhookUrl,
      webhookType: subForm.webhookType,
    });
    setSubForm({ name: '', webhookUrl: '', webhookType: 'feishu' });
    setShowSubForm(false);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl font-bold text-gray-800">Stability Dashboard</h2>
        <button
          onClick={handleSlaOpen}
          className="px-3 py-1.5 text-sm text-gray-600 bg-white border rounded hover:bg-gray-50"
        >
          SLA Settings
        </button>
      </div>

      <FilterBar appId={appId} onAppIdChange={setAppId} hours={hours} onHoursChange={setHours} />

      {/* SLA Settings Form */}
      {showSlaForm && (
        <form onSubmit={handleSlaSubmit} className="bg-white rounded-lg p-4 shadow-sm mb-6">
          <h3 className="text-sm font-medium text-gray-600 mb-3">SLA Target Configuration</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-600 mb-1">JS Error Rate Limit (%)</label>
              <input
                type="number"
                step="0.001"
                value={slaForm.jsErrorRate}
                onChange={(e) => setSlaForm({ ...slaForm, jsErrorRate: e.target.value })}
                className="w-full border rounded px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">API Success Rate Min (%)</label>
              <input
                type="number"
                step="0.001"
                value={slaForm.apiSuccessRate}
                onChange={(e) => setSlaForm({ ...slaForm, apiSuccessRate: e.target.value })}
                className="w-full border rounded px-3 py-2 text-sm"
                required
              />
            </div>
          </div>
          <div className="mt-3 flex gap-2">
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700">
              Save
            </button>
            <button type="button" onClick={() => setShowSlaForm(false)} className="px-4 py-2 text-gray-600 bg-gray-100 rounded text-sm hover:bg-gray-200">
              Cancel
            </button>
          </div>
        </form>
      )}

      {/* SLA Cards */}
      {metrics && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-6">
          <SlaCard
            label="JS Error Rate"
            target={metrics.sla.jsErrorRate.target}
            current={metrics.sla.jsErrorRate.current}
            pass={metrics.sla.jsErrorRate.pass}
            formatFn={formatPercent}
          />
          <SlaCard
            label="API Success Rate"
            target={metrics.sla.apiSuccessRate.target}
            current={metrics.sla.apiSuccessRate.current}
            pass={metrics.sla.apiSuccessRate.pass}
            formatFn={formatPercent}
          />
        </div>
      )}

      {/* Overview Metric Cards */}
      {metrics && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <MetricCard title="Total Events" value={formatNumber(metrics.totalEvents)} color="blue" />
          <MetricCard
            title="Total Errors"
            value={formatNumber(metrics.totalErrors)}
            color={metrics.totalErrors > 0 ? 'red' : 'green'}
          />
          <MetricCard
            title="Resource Errors"
            value={String(metrics.resourceErrorCount)}
            color={metrics.resourceErrorCount > 0 ? 'yellow' : 'green'}
          />
          <MetricCard
            title="White Screens"
            value={String(metrics.whiteScreenCount)}
            color={metrics.whiteScreenCount > 0 ? 'red' : 'green'}
          />
        </div>
      )}

      {/* Error Rate Trend */}
      {trend && trend.data.length > 0 && (
        <div className="bg-white rounded-lg p-4 shadow-sm mb-6">
          <h3 className="text-sm font-medium text-gray-600 mb-3">Error Rate Trend</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={trend.data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis
                dataKey="time"
                fontSize={12}
                tickFormatter={(val) => {
                  const d = new Date(val);
                  return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:00`;
                }}
              />
              <YAxis fontSize={12} tickFormatter={(val) => `${(val * 100).toFixed(2)}%`} />
              <Tooltip
                labelFormatter={(val) => new Date(val).toLocaleString('en-US')}
                formatter={(value: number) => [`${(value * 100).toFixed(3)}%`]}
              />
              <ReferenceLine
                y={metrics?.sla.jsErrorRate.target || 0.001}
                stroke="#EF4444"
                strokeDasharray="5 5"
                label={{ value: 'SLA', position: 'right', fontSize: 10, fill: '#EF4444' }}
              />
              <Line type="monotone" dataKey="errorRate" stroke="#F59E0B" strokeWidth={2} dot={false} name="Error Rate" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {/* API Success Rate Trend */}
      {trend && trend.data.length > 0 && (
        <div className="bg-white rounded-lg p-4 shadow-sm mb-6">
          <h3 className="text-sm font-medium text-gray-600 mb-3">API Success Rate Trend</h3>
          <ResponsiveContainer width="100%" height={250}>
            <LineChart data={trend.data}>
              <CartesianGrid strokeDasharray="3 3" stroke="#f0f0f0" />
              <XAxis
                dataKey="time"
                fontSize={12}
                tickFormatter={(val) => {
                  const d = new Date(val);
                  return `${d.getMonth() + 1}/${d.getDate()} ${d.getHours()}:00`;
                }}
              />
              <YAxis fontSize={12} domain={[0.9, 1]} tickFormatter={(val) => `${(val * 100).toFixed(1)}%`} />
              <Tooltip
                labelFormatter={(val) => new Date(val).toLocaleString('en-US')}
                formatter={(value: number) => [`${(value * 100).toFixed(3)}%`]}
              />
              <ReferenceLine
                y={metrics?.sla.apiSuccessRate.target || 0.999}
                stroke="#10B981"
                strokeDasharray="5 5"
                label={{ value: 'SLA', position: 'right', fontSize: 10, fill: '#10B981' }}
              />
              <Line type="monotone" dataKey="apiSuccessRate" stroke="#3B82F6" strokeWidth={2} dot={false} name="API Success Rate" />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}

      {loading && <div className="text-center text-gray-400 py-8">Loading...</div>}

      {/* Subscription Management */}
      <div className="mt-8">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-lg font-bold text-gray-800">Weekly Report Subscriptions</h3>
          <button
            onClick={() => setShowSubForm(!showSubForm)}
            className="px-4 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
          >
            {showSubForm ? 'Cancel' : 'New Subscription'}
          </button>
        </div>

        {showSubForm && (
          <form onSubmit={handleSubSubmit} className="bg-white rounded-lg p-4 shadow-sm mb-4">
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-sm text-gray-600 mb-1">Subscription Name</label>
                <input
                  type="text"
                  value={subForm.name}
                  onChange={(e) => setSubForm({ ...subForm, name: e.target.value })}
                  className="w-full border rounded px-3 py-2 text-sm"
                  placeholder="e.g. Frontend Team Weekly"
                  required
                />
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Webhook Type</label>
                <select
                  value={subForm.webhookType}
                  onChange={(e) => setSubForm({ ...subForm, webhookType: e.target.value })}
                  className="w-full border rounded px-3 py-2 text-sm"
                >
                  {webhookTypeOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>{opt.label}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-sm text-gray-600 mb-1">Webhook URL</label>
                <input
                  type="url"
                  value={subForm.webhookUrl}
                  onChange={(e) => setSubForm({ ...subForm, webhookUrl: e.target.value })}
                  className="w-full border rounded px-3 py-2 text-sm"
                  placeholder="https://..."
                  required
                />
              </div>
            </div>
            <div className="mt-3">
              <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700">
                Create
              </button>
            </div>
          </form>
        )}

        <div className="bg-white rounded-lg shadow-sm overflow-hidden">
          <table className="w-full">
            <thead>
              <tr className="bg-gray-50 text-left text-xs text-gray-500">
                <th className="px-4 py-2 font-medium">Name</th>
                <th className="px-4 py-2 font-medium">Channel</th>
                <th className="px-4 py-2 font-medium">Frequency</th>
                <th className="px-4 py-2 font-medium w-20">Status</th>
                <th className="px-4 py-2 font-medium w-20">Action</th>
              </tr>
            </thead>
            <tbody>
              {subscriptions.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-4 py-8 text-center text-gray-400 text-sm">
                    No subscriptions. Weekly stability reports are sent every Monday at 9:00 AM.
                  </td>
                </tr>
              )}
              {subscriptions.map((sub) => (
                <tr key={sub.id} className="border-t border-gray-50">
                  <td className="px-4 py-3 text-sm">{sub.name}</td>
                  <td className="px-4 py-3 text-sm text-gray-600">
                    {webhookTypeOptions.find((w) => w.value === sub.webhook_type)?.label || sub.webhook_type}
                  </td>
                  <td className="px-4 py-3 text-sm text-gray-600">Weekly</td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => toggleSub(sub.id, !sub.enabled)}
                      className={`text-xs px-2 py-1 rounded ${
                        sub.enabled ? 'bg-green-100 text-green-700' : 'bg-gray-100 text-gray-500'
                      }`}
                    >
                      {sub.enabled ? 'Enabled' : 'Disabled'}
                    </button>
                  </td>
                  <td className="px-4 py-3">
                    <button
                      onClick={() => removeSub(sub.id)}
                      className="text-xs text-red-500 hover:text-red-700"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
