import React, { useState, useEffect } from 'react';
import { adminService } from '../services/api';
import { ThresholdSetting, SystemSettings } from '../types';
import { 
  Sliders, 
  Plus, 
  Pencil, 
  Trash2, 
  X, 
  Server, 
  Database, 
  Users, 
  Layers, 
  Bell, 
  RefreshCw 
} from 'lucide-react';

const SEVERITIES: ThresholdSetting['severity'][] = ['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'];

const emptyForm = {
  parameter: '',
  display_name: '',
  unit: '',
  min_value: '',
  max_value: '',
  severity: 'HIGH' as ThresholdSetting['severity'],
  is_enabled: true,
};

export const SystemConfigPage: React.FC = () => {
  const [thresholds, setThresholds] = useState<ThresholdSetting[]>([]);
  const [settings, setSettings] = useState<SystemSettings | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editing, setEditing] = useState<ThresholdSetting | null>(null);
  const [form, setForm] = useState<typeof emptyForm>(emptyForm);
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const fetchData = async () => {
    try {
      setIsLoading(true);
      const [thresh, sys] = await Promise.all([
        adminService.getThresholds(),
        adminService.getSystemSettings(),
      ]);
      setThresholds(thresh);
      setSettings(sys);
    } catch (err) {
      console.error('Failed to load system configuration', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const openCreate = () => {
    setEditing(null);
    setForm(emptyForm);
    setIsModalOpen(true);
  };

  const openEdit = (t: ThresholdSetting) => {
    setEditing(t);
    setForm({
      parameter: t.parameter,
      display_name: t.display_name,
      unit: t.unit ?? '',
      min_value: t.min_value !== undefined && t.min_value !== null ? String(t.min_value) : '',
      max_value: t.max_value !== undefined && t.max_value !== null ? String(t.max_value) : '',
      severity: t.severity,
      is_enabled: t.is_enabled,
    });
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.parameter.trim() || !form.display_name.trim()) return;
    const payload = {
      parameter: form.parameter.trim(),
      display_name: form.display_name.trim(),
      unit: form.unit.trim() || undefined,
      min_value: form.min_value === '' ? undefined : Number(form.min_value),
      max_value: form.max_value === '' ? undefined : Number(form.max_value),
      severity: form.severity,
      is_enabled: form.is_enabled,
    };
    try {
      setIsSaving(true);
      if (editing) {
        await adminService.updateThreshold(editing.id, payload);
      } else {
        await adminService.createThreshold(payload);
      }
      setIsModalOpen(false);
      await fetchData();
    } catch (err: any) {
      alert(err?.response?.data?.detail || 'Failed to save threshold');
    } finally {
      setIsSaving(false);
    }
  };

  const handleToggleEnabled = async (t: ThresholdSetting) => {
    try {
      await adminService.updateThreshold(t.id, { is_enabled: !t.is_enabled });
      await fetchData();
    } catch (err) {
      console.error('Failed to toggle threshold', err);
    }
  };

  const handleDelete = async (t: ThresholdSetting) => {
    if (window.confirm(`Delete threshold for "${t.display_name}"?`)) {
      await adminService.deleteThreshold(t.id);
      await fetchData();
    }
  };

  const severityBadge = (sev: ThresholdSetting['severity']) => {
    const map: Record<string, string> = {
      CRITICAL: 'bg-rose-50 text-rose-700 border-rose-200',
      HIGH: 'bg-orange-50 text-orange-700 border-orange-200',
      MEDIUM: 'bg-amber-50 text-amber-700 border-amber-200',
      LOW: 'bg-sky-50 text-sky-700 border-sky-200',
    };
    return `px-2.5 py-0.5 text-[10px] font-bold rounded-md border ${map[sev] || map.LOW}`;
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-navy-900 tracking-tight flex items-center gap-2">
            <Sliders className="w-6 h-6 text-teal-600" />
            <span>Thresholds & System Settings</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Configure alert-generation thresholds and inspect platform-wide system configuration
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={fetchData}
            className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold border border-slate-300 transition flex items-center space-x-2 cursor-pointer shadow-subtle"
          >
            <RefreshCw className={`w-4 h-4 text-slate-500 ${isLoading ? 'animate-spin' : ''}`} />
            <span>Refresh</span>
          </button>
          <button
            onClick={openCreate}
            className="px-4 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-850 text-white text-xs font-semibold shadow-sm transition flex items-center space-x-2 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-teal-300" />
            <span>Add Threshold</span>
          </button>
        </div>
      </div>

      {/* Thresholds Table */}
      <div className="rounded-2xl p-5 bg-white border border-slate-200 shadow-card space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Bell className="w-4 h-4 text-teal-600" />
            <h3 className="font-bold text-sm text-navy-900">Alert Threshold Configuration</h3>
          </div>
          <span className="text-xs text-slate-500 font-medium">{thresholds.length} parameters</span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Parameter</th>
                <th className="py-3 px-4">Safe Range</th>
                <th className="py-3 px-4">Severity</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Updated By</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {thresholds.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-slate-400 font-medium">No thresholds configured.</td>
                </tr>
              ) : (
                thresholds.map((t) => (
                  <tr key={t.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-4">
                      <div className="font-semibold text-slate-900">{t.display_name}</div>
                      <div className="text-[10px] font-mono text-slate-500">{t.parameter}</div>
                    </td>
                    <td className="py-3 px-4 font-mono text-slate-700 whitespace-nowrap">
                      {t.min_value ?? '−∞'} – {t.max_value ?? '+∞'} {t.unit || ''}
                    </td>
                    <td className="py-3 px-4">
                      <span className={severityBadge(t.severity)}>{t.severity}</span>
                    </td>
                    <td className="py-3 px-4">
                      <button
                        onClick={() => handleToggleEnabled(t)}
                        className={`px-2.5 py-1 rounded-full text-[10px] font-bold border transition cursor-pointer ${
                          t.is_enabled ? 'bg-teal-50 text-teal-800 border-teal-200 hover:bg-teal-100' : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200'
                        }`}
                      >
                        {t.is_enabled ? 'ENABLED' : 'DISABLED'}
                      </button>
                    </td>
                    <td className="py-3 px-4 text-slate-600 whitespace-nowrap">
                      {t.updated_by || 'system'}
                      <div className="text-[10px] text-slate-400 font-mono">
                        {t.updated_at ? new Date(t.updated_at).toLocaleDateString() : ''}
                      </div>
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end space-x-1">
                        <button
                          onClick={() => openEdit(t)}
                          className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition cursor-pointer"
                          title="Edit threshold"
                        >
                          <Pencil className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDelete(t)}
                          className="p-1.5 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                          title="Delete threshold"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* System Settings */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Platform info */}
        <div className="rounded-2xl p-5 bg-white border border-slate-200 shadow-card space-y-4">
          <div className="flex items-center space-x-2 pb-2 border-b border-slate-100">
            <Server className="w-4 h-4 text-teal-600" />
            <h3 className="font-bold text-sm text-navy-900">Platform Configuration</h3>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block">Project</span>
              <span className="text-slate-900 font-bold">{settings?.project_name || '—'}</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block">Version</span>
              <span className="text-slate-900 font-bold font-mono">{settings?.version || '—'}</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block">API Prefix</span>
              <span className="text-slate-900 font-bold font-mono">{settings?.api_prefix || '—'}</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block">Token Expiry</span>
              <span className="text-slate-900 font-bold font-mono">{settings?.access_token_expire_minutes ?? '—'} min</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block flex items-center gap-1"><Database className="w-3 h-3" />Database</span>
              <span className="text-slate-900 font-bold font-mono">{settings?.database.dialect || '—'}</span>
            </div>
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
              <span className="text-[10px] uppercase tracking-wider text-slate-500 font-semibold block">Simulation</span>
              <span className={`font-bold font-mono ${settings?.simulation.is_running ? 'text-teal-700' : 'text-amber-700'}`}>
                {settings?.simulation.is_running ? 'RUNNING' : 'PAUSED'} @ {settings?.simulation.interval_seconds ?? '—'}s
              </span>
            </div>
          </div>

          <div className="pt-3 grid grid-cols-3 gap-3 text-center">
            <div className="p-3 rounded-xl bg-teal-50 border border-teal-200/80">
              <div className="text-[10px] uppercase tracking-wider text-teal-700 font-semibold">Users</div>
              <div className="text-xl font-extrabold text-teal-800 font-mono">{settings?.counts.users ?? 0}</div>
            </div>
            <div className="p-3 rounded-xl bg-sky-50 border border-sky-200/80">
              <div className="text-[10px] uppercase tracking-wider text-sky-700 font-semibold">Sources</div>
              <div className="text-xl font-extrabold text-sky-800 font-mono">{settings?.counts.sources ?? 0}</div>
            </div>
            <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200/80">
              <div className="text-[10px] uppercase tracking-wider text-indigo-700 font-semibold">Readings</div>
              <div className="text-xl font-extrabold text-indigo-800 font-mono">{settings?.counts.readings ?? 0}</div>
            </div>
          </div>
        </div>

        {/* Roles reference */}
        <div className="rounded-2xl p-5 bg-white border border-slate-200 shadow-card space-y-4">
          <div className="flex items-center space-x-2 pb-2 border-b border-slate-100">
            <Users className="w-4 h-4 text-teal-600" />
            <h3 className="font-bold text-sm text-navy-900">Role Access Matrix</h3>
          </div>
          <div className="space-y-2.5 text-xs">
            {(settings?.roles
              ? Object.entries(settings.roles)
              : [['admin', 'Full access'], ['operator', 'Operations'], ['viewer', 'Auditor']]
            ).map(([role, desc]) => (
              <div key={role} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="font-bold text-slate-900 uppercase tracking-wide text-[11px]">{role}</div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{desc}</div>
                </div>
                <Layers className="w-4 h-4 text-slate-400 shrink-0" />
              </div>
            ))}
          </div>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            Permissions are enforced at the API layer. Operators and auditors cannot access administrative endpoints even if the UI is bypassed.
          </p>
        </div>
      </div>

      {/* Threshold Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-slate-200 p-6 shadow-2xl relative">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center space-x-3 mb-5">
              <div className="p-2.5 rounded-xl bg-slate-100 text-teal-700 border border-slate-200">
                <Sliders className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-sm text-navy-900">
                {editing ? 'Edit Threshold' : 'New Threshold'}
              </h3>
            </div>

            <form onSubmit={handleSave} className="space-y-3.5 text-xs">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Parameter Key</label>
                  <input
                    type="text"
                    value={form.parameter}
                    onChange={(e) => setForm({ ...form, parameter: e.target.value })}
                    disabled={!!editing}
                    placeholder="e.g. ph"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 font-mono placeholder-slate-400 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100 disabled:bg-slate-100 disabled:cursor-not-allowed"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Display Name</label>
                  <input
                    type="text"
                    value={form.display_name}
                    onChange={(e) => setForm({ ...form, display_name: e.target.value })}
                    placeholder="e.g. pH Balance"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Min Value</label>
                  <input
                    type="number"
                    step="any"
                    value={form.min_value}
                    onChange={(e) => setForm({ ...form, min_value: e.target.value })}
                    placeholder="6.5"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 font-mono placeholder-slate-400 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Max Value</label>
                  <input
                    type="number"
                    step="any"
                    value={form.max_value}
                    onChange={(e) => setForm({ ...form, max_value: e.target.value })}
                    placeholder="8.5"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 font-mono placeholder-slate-400 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Unit</label>
                  <input
                    type="text"
                    value={form.unit}
                    onChange={(e) => setForm({ ...form, unit: e.target.value })}
                    placeholder="e.g. NTU"
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                  />
                </div>
                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Severity</label>
                  <select
                    value={form.severity}
                    onChange={(e) => setForm({ ...form, severity: e.target.value as ThresholdSetting['severity'] })}
                    className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 focus:outline-none focus:border-teal-600 font-medium cursor-pointer shadow-subtle"
                  >
                    {SEVERITIES.map((sev) => (
                      <option key={sev} value={sev}>{sev}</option>
                    ))}
                  </select>
                </div>
              </div>

              <label className="flex items-center space-x-2 cursor-pointer font-medium text-slate-700 pt-1">
                <input
                  type="checkbox"
                  checked={form.is_enabled}
                  onChange={(e) => setForm({ ...form, is_enabled: e.target.checked })}
                  className="rounded bg-slate-50 border-slate-300 text-teal-600 focus:ring-teal-500"
                />
                <span>Enable alert generation for this parameter</span>
              </label>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving || !form.parameter.trim() || !form.display_name.trim()}
                  className="px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-850 text-white text-xs font-semibold cursor-pointer shadow-sm disabled:opacity-50"
                >
                  {isSaving ? 'Saving...' : editing ? 'Update Threshold' : 'Create Threshold'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
