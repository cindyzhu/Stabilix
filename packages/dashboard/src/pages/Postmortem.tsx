import { useState } from 'react';
import MetricCard from '../components/MetricCard';
import { usePostmortems } from '../hooks/usePostmortems';
import { formatDate } from '../utils/format';

const categoryOptions = [
  { value: 'js_error', label: 'JS Error' },
  { value: 'api_error', label: 'API Error' },
  { value: 'resource_error', label: 'Resource Load' },
  { value: 'white_screen', label: 'White Screen' },
  { value: 'performance', label: 'Performance' },
  { value: 'other', label: 'Other' },
];

const severityOptions = [
  { value: 'P0', label: 'P0 - Critical' },
  { value: 'P1', label: 'P1 - Major' },
  { value: 'P2', label: 'P2 - Moderate' },
  { value: 'P3', label: 'P3 - Minor' },
];

const severityColors: Record<string, string> = {
  P0: 'bg-red-100 text-red-700',
  P1: 'bg-orange-100 text-orange-700',
  P2: 'bg-yellow-100 text-yellow-700',
  P3: 'bg-gray-100 text-gray-600',
};

const statusColors: Record<string, string> = {
  open: 'bg-red-100 text-red-700',
  resolved: 'bg-green-100 text-green-700',
};

export default function Postmortem() {
  const [appId] = useState('demo-app');
  const [statusFilter, setStatusFilter] = useState<string>('');
  const { list, stats, loading, create, update, remove } = usePostmortems(appId, statusFilter || undefined);

  const [showForm, setShowForm] = useState(false);
  const [expandedId, setExpandedId] = useState<number | null>(null);
  const [form, setForm] = useState({
    title: '',
    category: 'other',
    severity: 'P2',
    fingerprint: '',
    timeline: '',
    rootCause: '',
    impact: '',
    fixAction: '',
    prevention: '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    await create(form);
    setForm({ title: '', category: 'other', severity: 'P2', fingerprint: '', timeline: '', rootCause: '', impact: '', fixAction: '', prevention: '' });
    setShowForm(false);
  };

  return (
    <div>
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-bold text-gray-800">Postmortem Management</h2>
        <button
          onClick={() => setShowForm(!showForm)}
          className="px-4 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700"
        >
          {showForm ? 'Cancel' : 'New Postmortem'}
        </button>
      </div>

      {/* Stats Cards */}
      {stats && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <MetricCard title="Total" value={String(stats.total)} color="blue" />
          <MetricCard title="Open" value={String(stats.open)} color={stats.open > 0 ? 'red' : 'green'} />
          <MetricCard title="Resolved" value={String(stats.resolved)} color="green" />
          <MetricCard
            title="Top Category"
            value={stats.byCategory[0]?.category ? categoryOptions.find((c) => c.value === stats.byCategory[0].category)?.label || stats.byCategory[0].category : '-'}
            subtitle={stats.byCategory[0] ? `${stats.byCategory[0].count} cases` : undefined}
            color="yellow"
          />
        </div>
      )}

      {/* Filter */}
      <div className="flex gap-2 mb-4">
        {['', 'open', 'resolved'].map((s) => (
          <button
            key={s}
            onClick={() => setStatusFilter(s)}
            className={`px-3 py-1 rounded text-sm ${
              statusFilter === s ? 'bg-blue-600 text-white' : 'bg-white text-gray-600 border hover:bg-gray-50'
            }`}
          >
            {s === '' ? 'All' : s === 'open' ? 'Open' : 'Resolved'}
          </button>
        ))}
      </div>

      {/* Create Form */}
      {showForm && (
        <form onSubmit={handleSubmit} className="bg-white rounded-lg p-6 shadow-sm mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-4">
            <div className="md:col-span-3">
              <label className="block text-sm text-gray-600 mb-1">Title</label>
              <input
                type="text"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
                className="w-full border rounded px-3 py-2 text-sm"
                placeholder="Brief description"
                required
              />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Category</label>
              <select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} className="w-full border rounded px-3 py-2 text-sm">
                {categoryOptions.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Severity</label>
              <select value={form.severity} onChange={(e) => setForm({ ...form, severity: e.target.value })} className="w-full border rounded px-3 py-2 text-sm">
                {severityOptions.map((opt) => <option key={opt.value} value={opt.value}>{opt.label}</option>)}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Related Fingerprint</label>
              <input
                type="text"
                value={form.fingerprint}
                onChange={(e) => setForm({ ...form, fingerprint: e.target.value })}
                className="w-full border rounded px-3 py-2 text-sm"
                placeholder="Optional"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="block text-sm text-gray-600 mb-1">Timeline</label>
              <textarea value={form.timeline} onChange={(e) => setForm({ ...form, timeline: e.target.value })} className="w-full border rounded px-3 py-2 text-sm h-20" placeholder="Discovery time, resolution process..." />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Impact</label>
              <textarea value={form.impact} onChange={(e) => setForm({ ...form, impact: e.target.value })} className="w-full border rounded px-3 py-2 text-sm h-20" placeholder="Affected users, duration..." />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Root Cause</label>
              <textarea value={form.rootCause} onChange={(e) => setForm({ ...form, rootCause: e.target.value })} className="w-full border rounded px-3 py-2 text-sm h-20" placeholder="Root cause analysis..." />
            </div>
            <div>
              <label className="block text-sm text-gray-600 mb-1">Fix Action</label>
              <textarea value={form.fixAction} onChange={(e) => setForm({ ...form, fixAction: e.target.value })} className="w-full border rounded px-3 py-2 text-sm h-20" placeholder="How it was fixed..." />
            </div>
            <div className="md:col-span-2">
              <label className="block text-sm text-gray-600 mb-1">Prevention</label>
              <textarea value={form.prevention} onChange={(e) => setForm({ ...form, prevention: e.target.value })} className="w-full border rounded px-3 py-2 text-sm h-20" placeholder="How to prevent similar issues..." />
            </div>
          </div>

          <button type="submit" className="px-4 py-2 bg-blue-600 text-white rounded text-sm hover:bg-blue-700">
            Create Postmortem
          </button>
        </form>
      )}

      {/* List */}
      {loading && <div className="text-center text-gray-400 py-8">Loading...</div>}

      <div className="space-y-3">
        {!loading && list.length === 0 && (
          <div className="text-center text-gray-400 py-8 bg-white rounded-lg shadow-sm">No postmortem records</div>
        )}
        {list.map((pm) => (
          <div key={pm.id} className="bg-white rounded-lg shadow-sm">
            <div
              className="flex items-center justify-between p-4 cursor-pointer hover:bg-gray-50"
              onClick={() => setExpandedId(expandedId === pm.id ? null : pm.id)}
            >
              <div className="flex items-center gap-3">
                <span className={`text-xs px-2 py-0.5 rounded font-medium ${severityColors[pm.severity] || severityColors.P2}`}>
                  {pm.severity}
                </span>
                <span className="text-sm font-medium text-gray-800">{pm.title}</span>
                <span className="text-xs text-gray-400">
                  {categoryOptions.find((c) => c.value === pm.category)?.label || pm.category}
                </span>
              </div>
              <div className="flex items-center gap-3">
                <span className="text-xs text-gray-400">{formatDate(pm.created_at)}</span>
                <span className={`text-xs px-2 py-0.5 rounded ${statusColors[pm.status] || 'bg-gray-100 text-gray-600'}`}>
                  {pm.status === 'open' ? 'Open' : 'Resolved'}
                </span>
              </div>
            </div>

            {expandedId === pm.id && (
              <div className="border-t px-4 py-4 space-y-3 text-sm">
                {pm.fingerprint && (
                  <div><span className="text-gray-500 font-medium">Fingerprint:</span> <span className="text-gray-700 font-mono text-xs">{pm.fingerprint}</span></div>
                )}
                {pm.timeline && (
                  <div><span className="text-gray-500 font-medium">Timeline:</span><pre className="text-gray-700 whitespace-pre-wrap mt-1">{pm.timeline}</pre></div>
                )}
                {pm.impact && (
                  <div><span className="text-gray-500 font-medium">Impact:</span><pre className="text-gray-700 whitespace-pre-wrap mt-1">{pm.impact}</pre></div>
                )}
                {pm.root_cause && (
                  <div><span className="text-gray-500 font-medium">Root Cause:</span><pre className="text-gray-700 whitespace-pre-wrap mt-1">{pm.root_cause}</pre></div>
                )}
                {pm.fix_action && (
                  <div><span className="text-gray-500 font-medium">Fix Action:</span><pre className="text-gray-700 whitespace-pre-wrap mt-1">{pm.fix_action}</pre></div>
                )}
                {pm.prevention && (
                  <div><span className="text-gray-500 font-medium">Prevention:</span><pre className="text-gray-700 whitespace-pre-wrap mt-1">{pm.prevention}</pre></div>
                )}
                <div className="flex gap-2 pt-2 border-t">
                  {pm.status === 'open' ? (
                    <button onClick={() => update(pm.id, { status: 'resolved' })} className="text-xs px-3 py-1 bg-green-600 text-white rounded hover:bg-green-700">
                      Mark Resolved
                    </button>
                  ) : (
                    <button onClick={() => update(pm.id, { status: 'open' })} className="text-xs px-3 py-1 bg-yellow-500 text-white rounded hover:bg-yellow-600">
                      Reopen
                    </button>
                  )}
                  <button onClick={() => remove(pm.id)} className="text-xs px-3 py-1 text-red-500 border border-red-200 rounded hover:bg-red-50">
                    Delete
                  </button>
                </div>
              </div>
            )}
          </div>
        ))}
      </div>
    </div>
  );
}
