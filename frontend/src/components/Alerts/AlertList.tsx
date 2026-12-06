import React, { useState } from 'react';
import { Alert, AlertStats } from '../../types';
import { 
  AlertTriangle, 
  CheckCircle2, 
  Clock, 
  ShieldAlert, 
  Filter, 
  CheckCheck, 
  Search 
} from 'lucide-react';

interface AlertListProps {
  alerts: Alert[];
  stats: AlertStats | null;
  onAcknowledge: (id: number) => Promise<void>;
  onResolve: (id: number) => Promise<void>;
  onClearAll: () => Promise<void>;
  canManage?: boolean;
}

export const AlertList: React.FC<AlertListProps> = ({
  alerts,
  stats,
  onAcknowledge,
  onResolve,
  onClearAll,
  canManage = true,
}) => {
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [severityFilter, setSeverityFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const filteredAlerts = alerts.filter((a) => {
    if (statusFilter !== 'ALL' && a.status !== statusFilter) return false;
    if (severityFilter !== 'ALL' && a.severity !== severityFilter) return false;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      const matchSource = a.source_name?.toLowerCase().includes(term);
      const matchMsg = a.message.toLowerCase().includes(term);
      const matchParam = a.parameter.toLowerCase().includes(term);
      if (!matchSource && !matchMsg && !matchParam) return false;
    }
    return true;
  });

  const getSeverityBadge = (sev: string) => {
    switch (sev) {
      case 'CRITICAL':
        return <span className="px-2.5 py-0.5 text-[10px] font-bold rounded-md bg-rose-50 text-rose-700 border border-rose-200">CRITICAL</span>;
      case 'HIGH':
        return <span className="px-2.5 py-0.5 text-[10px] font-bold rounded-md bg-orange-50 text-orange-700 border border-orange-200">HIGH</span>;
      case 'MEDIUM':
        return <span className="px-2.5 py-0.5 text-[10px] font-semibold rounded-md bg-amber-50 text-amber-700 border border-amber-200">MEDIUM</span>;
      default:
        return <span className="px-2.5 py-0.5 text-[10px] font-medium rounded-md bg-sky-50 text-sky-700 border border-sky-200">LOW</span>;
    }
  };

  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'NEW':
        return <span className="px-2.5 py-0.5 text-[10px] font-bold rounded-full bg-rose-600 text-white shadow-sm animate-pulse">NEW</span>;
      case 'ACKNOWLEDGED':
        return <span className="px-2.5 py-0.5 text-[10px] font-semibold rounded-full bg-amber-50 text-amber-800 border border-amber-200">ACKNOWLEDGED</span>;
      case 'RESOLVED':
      default:
        return <span className="px-2.5 py-0.5 text-[10px] font-semibold rounded-full bg-teal-50 text-teal-800 border border-teal-200">RESOLVED</span>;
    }
  };

  return (
    <div className="space-y-5">
      {/* Summary KPI Badges */}
      {stats && (
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-card">
            <span className="text-[11px] text-slate-500 uppercase tracking-wider block font-semibold">Total Logged</span>
            <span className="text-2xl font-bold text-navy-900 font-mono mt-1 block">{stats.total}</span>
          </div>
          <div className="p-4 rounded-xl bg-rose-50/60 border border-rose-200/80 shadow-card">
            <span className="text-[11px] text-rose-700 uppercase tracking-wider block font-semibold">Critical Unresolved</span>
            <span className="text-2xl font-bold text-rose-700 font-mono mt-1 block">{stats.critical_count}</span>
          </div>
          <div className="p-4 rounded-xl bg-amber-50/60 border border-amber-200/80 shadow-card">
            <span className="text-[11px] text-amber-800 uppercase tracking-wider block font-semibold">Active High/Medium</span>
            <span className="text-2xl font-bold text-amber-800 font-mono mt-1 block">{stats.high_count + stats.medium_count}</span>
          </div>
          <div className="p-4 rounded-xl bg-teal-50/60 border border-teal-200/80 shadow-card">
            <span className="text-[11px] text-teal-800 uppercase tracking-wider block font-semibold">Resolved Incidents</span>
            <span className="text-2xl font-bold text-teal-800 font-mono mt-1 block">{stats.resolved_count}</span>
          </div>
        </div>
      )}

      {/* Filter and search bar */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-card flex flex-col md:flex-row items-center justify-between gap-3">
        {/* Status Filter Tabs */}
        <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200 text-xs font-semibold">
          {['ALL', 'NEW', 'ACKNOWLEDGED', 'RESOLVED'].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg transition ${
                statusFilter === st
                  ? 'bg-navy-900 text-white shadow-sm font-bold'
                  : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              {st}
            </button>
          ))}
        </div>

        {/* Severity dropdown, Search input & Resolve All */}
        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          {/* Search */}
          <div className="relative flex-1 sm:w-56">
            <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-2.5" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter alerts..."
              className="w-full pl-8 pr-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
            />
          </div>

          {/* Severity */}
          <select
            value={severityFilter}
            onChange={(e) => setSeverityFilter(e.target.value)}
            className="px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
          >
            <option value="ALL">All Severities</option>
            <option value="CRITICAL">Critical</option>
            <option value="HIGH">High</option>
            <option value="MEDIUM">Medium</option>
            <option value="LOW">Low</option>
          </select>

          {/* Clear all */}
          {canManage && (
            <button
              onClick={onClearAll}
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold border border-slate-200 transition flex items-center space-x-1.5 cursor-pointer"
              title="Mark all unresolved alerts as resolved"
            >
              <CheckCheck className="w-3.5 h-3.5 text-teal-600" />
              <span>Resolve All</span>
            </button>
          )}
        </div>
      </div>

      {/* Table */}
      <div className="rounded-2xl border border-slate-200 bg-white overflow-hidden shadow-card">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase tracking-wider text-[10px] font-bold border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Severity</th>
                <th className="py-3 px-4">Timestamp</th>
                <th className="py-3 px-4">Source</th>
                <th className="py-3 px-4">Parameter</th>
                <th className="py-3 px-4">Trigger Value</th>
                <th className="py-3 px-4">Incident Message</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredAlerts.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400 font-medium">
                    No alerts match the selected criteria.
                  </td>
                </tr>
              ) : (
                filteredAlerts.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-4">{getSeverityBadge(a.severity)}</td>
                    <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap">
                      {new Date(a.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                    </td>
                    <td className="py-3 px-4 font-semibold text-slate-800 whitespace-nowrap">
                      {a.source_name || `Source #${a.source_id}`}
                    </td>
                    <td className="py-3 px-4 font-mono font-medium text-teal-700">{a.parameter}</td>
                    <td className="py-3 px-4 font-mono text-slate-700 font-medium">
                      {a.value !== undefined && a.value !== null ? a.value.toFixed(2) : 'N/A'}
                    </td>
                    <td className="py-3 px-4 text-slate-600 max-w-xs truncate" title={a.message}>
                      {a.message}
                    </td>
                    <td className="py-3 px-4">{getStatusBadge(a.status)}</td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="flex items-center justify-end space-x-1.5">
                        {!canManage ? (
                          <span className="text-[11px] text-slate-400 italic">Read-only</span>
                        ) : (
                          <>
                            {a.status === 'NEW' && (
                              <button
                                onClick={() => onAcknowledge(a.id)}
                                className="px-2.5 py-1 rounded-md bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-semibold border border-amber-200 transition cursor-pointer"
                              >
                                Ack
                              </button>
                            )}
                            {a.status !== 'RESOLVED' && (
                              <button
                                onClick={() => onResolve(a.id)}
                                className="px-2.5 py-1 rounded-md bg-teal-50 hover:bg-teal-100 text-teal-800 text-[11px] font-semibold border border-teal-200 transition flex items-center space-x-1 cursor-pointer"
                              >
                                <CheckCircle2 className="w-3 h-3 text-teal-600" />
                                <span>Resolve</span>
                              </button>
                            )}
                            {a.status === 'RESOLVED' && (
                              <span className="text-[11px] text-slate-400 italic">
                                By {a.resolved_by || 'Operator'}
                              </span>
                            )}
                          </>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
