import { useState } from 'react';
import { useAlerts } from '../hooks/useAlerts';

const metricOptions = [
  { value: 'error_count', label: 'Error Count' },
  { value: 'error_rate', label: 'Error Rate' },
  { value: 'api_success_rate', label: 'API Success Rate' },
];

const operatorOptions = [
  { value: 'gt', label: 'Greater than' },
  { value: 'lt', label: 'Less than' },
];

const webhookTypes = [
  { value: 'feishu', label: 'Feishu' },
  { value: 'dingtalk', label: 'DingTalk' },
  { value: 'wecom', label: 'WeCom' },
  { value: 'teams', label: 'Microsoft Teams' },
];

export default function Alerts() {
  const [appId] = useState('demo-app');
  const { rules, loading, create, toggle, remove } = useAlerts(appId);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: '',
    metric: 'error_count',
    operator: 'gt',
    threshold: '',
    windowMinutes: '5',
    webhookUrl: '',
    webhookType: 'feishu',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await create({
      name: form.name,
      metric: form.metric,
      operator: form.operator,
      threshold: parseFloat(form.threshold),
      windowMinutes: parseInt(form.windowMinutes, 10),
      webhookUrl: form.webhookUrl,
      webhookType: form.webhookType,
    });
    setForm({
      name: '',
      metric: 'error_count',
      operator: 'gt',
      threshold: '',
      windowMinutes: '5',
      webhookUrl: '',
      webhookType: 'feishu',
    });
    setShowForm(false);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-800">Alert Management</h2>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
        >
          {showForm ? 'Cancel' : 'New Alert'}
        </button>
      </div>

      {/* Create Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-lg p-6 shadow-sm mb-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-600 mb-1">Alert Name</label>
              <input
                type="text"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                className="w-full border rounded px-3 py-2 text-sm"
                required
              />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Metric</label>
              <select
                value={form.metric}
                onChange={(e) => setForm({ ...form, metric: e.target.value })}
                className="w-full border rounded px-3 py-2 text-sm"
              >
                {metricOptions.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Condition</label>
              <div className="flex gap-2">
                <select
                  value={form.operator}
                  onChange={(e) => setForm({ ...form, operator: e.target.value })}
                  className="border rounded px-3 py-2 text-sm"
                >
                  {operatorOptions.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
                <input
                  type="number"
                  step="any"
                  value={form.threshold}
                  onChange={(e) => setForm({ ...form, threshold: e.target.value })}
                  className="flex-1 border rounded px-3 py-2 text-sm"
                  placeholder="Threshold"
                  required
                />
              </div>
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Window (minutes)</label>
              <input
                type="number"
                value={form.windowMinutes}
                onChange={(e) => setForm({ ...form, windowMinutes: e.target.value })}
                className="w-full border rounded px-3 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Webhook Type</label>
              <select
                value={form.webhookType}
                onChange={(e) => setForm({ ...form, webhookType: e.target.value })}
                className="w-full border rounded px-3 py-2 text-sm"
              >
                {webhookTypes.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Webhook URL</label>
              <input
                type="url"
                value={form.webhookUrl}
                onChange={(e) => setForm({ ...form, webhookUrl: e.target.value })}
                className="w-full border rounded px-3 py-2 text-sm"
                placeholder="https://..."
                required
              />
            </div>
          </div>
          <div className="mt-4">
            <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700">
              Create
            </button>
          </div>
        </form>
      )}

      {/* Rules Table */}
      <div className="bg-white rounded-lg shadow-sm overflow-hidden">
        <table className="w-full">
          <thead>
            <tr className="bg-gray-50 text-left text-xs text-gray-500">
              <th className="px-4 py-2 font-medium">Name</th>
              <th className="px-4 py-2 font-medium">Metric</th>
              <th className="px-4 py-2 font-medium">Condition</th>
              <th className="px-4 py-2 font-medium">Notification</th>
              <th className="px-4 py-2 font-medium w-20">Status</th>
              <th className="px-4 py-2 font-medium w-20">Action</th>
            </tr>
          </thead>
          <tbody>
            {loading && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-400 text-sm">
                  Loading...
                </td>
              </tr>
            )}
            {!loading && rules.length === 0 && (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-gray-400 text-sm">
                  No alert rules configured
                </td>
              </tr>
            )}
            {rules.map((rule) => (
              <tr key={rule.id} className="border-t border-gray-50">
                <td className="px-4 py-3 text-sm">{rule.name}</td>
                <td className="px-4 py-3 text-sm text-gray-600">
                  {metricOptions.find((m) => m.value === rule.metric)?.label || rule.metric}
                </td>
                <td className="px-4 py-3 text-sm text-gray-600">
                  {rule.operator === 'gt' ? '>' : '<'} {rule.threshold} ({rule.window_minutes}min)
                </td>
                <td className="px-4 py-3 text-sm text-gray-600">
                  {webhookTypes.find((w) => w.value === rule.webhook_type)?.label || rule.webhook_type}
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => toggle(rule.id, !rule.enabled)}
                    className={`text-xs px-2 py-1 rounded ${
                      rule.enabled
                        ? 'bg-green-100 text-green-700'
                        : 'bg-gray-100 text-gray-500'
                    }`}
                  >
                    {rule.enabled ? 'Enabled' : 'Disabled'}
                  </button>
                </td>
                <td className="px-4 py-3">
                  <button
                    onClick={() => remove(rule.id)}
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
  );
}
