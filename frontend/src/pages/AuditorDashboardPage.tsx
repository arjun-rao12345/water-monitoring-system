import React, { useState, useEffect } from 'react';
import { useLiveData } from '../context/LiveDataContext';
import { useAuth } from '../context/AuthContext';
import { auditService, readingService, reportService } from '../services/api';
import { AuditLogEntry } from '../types';
import { 
  ShieldCheck, 
  Layers, 
  CheckCircle2, 
  AlertTriangle, 
  FileText, 
  Download, 
  ScrollText, 
  Lock,
  Activity,
  Database
} from 'lucide-react';

export const AuditorDashboardPage: React.FC<{ onNavigateTab?: (tab: string) => void }> = ({ onNavigateTab }) => {
  const { user } = useAuth();
  const { sources, latestReadings, recentAlerts } = useLiveData();

  const [auditLogs, setAuditLogs] = useState<AuditLogEntry[]>([]);
  const [totalRecords, setTotalRecords] = useState<number>(0);
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);
  const [isExportingCsv, setIsExportingCsv] = useState<boolean>(false);

  const fetchAuditLogs = async () => {
    try {
      const logs = await auditService.getLogs({ limit: 6 });
      setAuditLogs(logs);
    } catch (err) {
      console.error('Failed to load audit logs', err);
    }
  };

  const fetchRecordCount = async () => {
    try {
      const res = await readingService.getHistory({ page: 1, limit: 1 });
      setTotalRecords(res.total ?? 0);
    } catch (err) {
      console.error('Failed to load record count', err);
    }
  };

  useEffect(() => {
    fetchAuditLogs();
    fetchRecordCount();
    const interval = setInterval(fetchAuditLogs, 10000);
    return () => clearInterval(interval);
  }, []);

  const handleDownloadPdf = async () => {
    try {
      setIsExportingPdf(true);
      await reportService.downloadPdf();
    } catch (err) {
      console.error('PDF export error', err);
    } finally {
      setIsExportingPdf(false);
    }
  };

  const handleDownloadCsv = async () => {
    try {
      setIsExportingCsv(true);
      await reportService.downloadCsv();
    } catch (err) {
      console.error('CSV export error', err);
    } finally {
      setIsExportingCsv(false);
    }
  };

  const getWqiStatus = (wqi?: number) =>
    wqi === undefined ? 'Unknown' : wqi >= 85 ? 'Excellent' : wqi >= 70 ? 'Good' : wqi >= 50 ? 'Fair' : wqi >= 30 ? 'Poor' : 'Very Poor';

  const compliantCount = sources.filter((s) => {
    const r = latestReadings[s.id];
    return r ? r.wqi >= 70 : s.status === 'active';
  }).length;
  const nonCompliantCount = sources.length - compliantCount;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl p-6 bg-white border border-slate-200 shadow-card flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
        <div className="flex items-center space-x-4 min-w-0">
          <div className="w-12 h-12 rounded-xl bg-navy-900 flex items-center justify-center text-teal-300 shadow-sm shrink-0">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold text-navy-900 tracking-tight">
                Compliance & Audit Console
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] uppercase font-bold tracking-wider bg-slate-100 text-slate-700 border border-slate-300 whitespace-nowrap flex items-center gap-1">
                <Lock className="w-3 h-3" />
                Read-Only
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5 truncate">
              {user?.full_name || user?.username} — independent review of water-quality records, AI results and audit trails
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
          <button
            onClick={handleDownloadCsv}
            disabled={isExportingCsv}
            className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold border border-slate-300 transition flex items-center space-x-2 disabled:opacity-50 cursor-pointer shadow-subtle"
          >
            <Download className="w-4 h-4 text-slate-500" />
            <span>{isExportingCsv ? 'Exporting...' : 'Export CSV'}</span>
          </button>
          <button
            onClick={handleDownloadPdf}
            disabled={isExportingPdf}
            className="px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-850 text-white text-xs font-semibold shadow-sm transition flex items-center space-x-2 disabled:opacity-50 cursor-pointer"
          >
            <FileText className="w-4 h-4 text-teal-300" />
            <span>{isExportingPdf ? 'Compiling...' : 'Download Compliance PDF'}</span>
          </button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl p-4 bg-white border border-slate-200 shadow-card">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">Total Sources</span>
            <Layers className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-navy-900 font-mono">{sources.length}</div>
          <div className="text-[10px] text-slate-500 mt-2 font-medium truncate">Under regulatory review</div>
        </div>

        <div className="rounded-2xl p-4 bg-white border border-teal-200/90 shadow-card">
          <div className="flex items-center justify-between text-teal-700 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Compliant</span>
            <CheckCircle2 className="w-4 h-4 text-teal-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-teal-800 font-mono">{compliantCount}</div>
          <div className="text-[10px] text-teal-700 mt-2 font-semibold truncate">WQI within WHO standards</div>
        </div>

        <div className="rounded-2xl p-4 bg-white border border-amber-200 shadow-card">
          <div className="flex items-center justify-between text-amber-700 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Non-Compliant</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-amber-800 font-mono">{nonCompliantCount}</div>
          <div className="text-[10px] text-amber-700 mt-2 font-medium truncate">Require remediation</div>
        </div>

        <div className="rounded-2xl p-4 bg-white border border-slate-200 shadow-card">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">Quality Records</span>
            <Database className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-navy-900 font-mono">{totalRecords}</div>
          <div className="text-[10px] text-slate-500 mt-2 font-medium truncate">Immutable sensor log entries</div>
        </div>
      </div>

      {/* Compliance table */}
      <div className="rounded-2xl p-5 bg-white border border-slate-200 shadow-card space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2">
            <Activity className="w-4 h-4 text-teal-600" />
            <h3 className="font-bold text-sm text-navy-900">Source Compliance Register</h3>
          </div>
          <span className="text-xs text-slate-500 font-medium">Latest verified readings</span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">Source</th>
                <th className="py-3 px-4">Type</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4">pH</th>
                <th className="py-3 px-4">Turbidity</th>
                <th className="py-3 px-4">WQI</th>
                <th className="py-3 px-4">Classification</th>
                <th className="py-3 px-4">Last Verified</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {sources.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-8 text-center text-slate-400 font-medium">No water sources available.</td>
                </tr>
              ) : (
                sources.map((s) => {
                  const r = latestReadings[s.id];
                  const wqi = r?.wqi;
                  const classification = getWqiStatus(wqi);
                  const isCompliant = wqi !== undefined ? wqi >= 70 : s.status === 'active';
                  return (
                    <tr key={s.id} className="hover:bg-slate-50/80 transition">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{s.name}</div>
                        <div className="text-[10px] font-mono text-slate-500">{s.code}</div>
                      </td>
                      <td className="py-3 px-4 capitalize text-slate-600">{s.source_type.replace('_', ' ')}</td>
                      <td className="py-3 px-4 text-slate-600 max-w-[12rem] truncate" title={s.location}>{s.location}</td>
                      <td className="py-3 px-4 font-mono text-slate-700">{r ? r.ph : '—'}</td>
                      <td className="py-3 px-4 font-mono text-slate-700">{r ? `${r.turbidity_ntu} NTU` : '—'}</td>
                      <td className={`py-3 px-4 font-mono font-bold ${
                        isCompliant ? 'text-teal-700' : 'text-rose-700'
                      }`}>{wqi !== undefined ? Math.round(wqi) : '—'}</td>
                      <td className="py-3 px-4">
                        <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full border whitespace-nowrap ${
                          isCompliant ? 'bg-teal-50 text-teal-800 border-teal-200' : 'bg-rose-50 text-rose-700 border-rose-200'
                        }`}>
                          {classification}
                        </span>
                      </td>
                      <td className="py-3 px-4 font-mono text-slate-500 whitespace-nowrap">
                        {r ? new Date(r.timestamp).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'No data'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Alerts + Audit trail */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Read-only alerts */}
        <div className="rounded-2xl p-5 bg-white border border-slate-200 shadow-card space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              <h3 className="font-bold text-sm text-navy-900">Contamination Incidents (Read-Only)</h3>
            </div>
            <button
              onClick={() => onNavigateTab?.('alerts')}
              className="text-xs text-teal-700 hover:text-teal-900 font-semibold cursor-pointer"
            >
              View All
            </button>
          </div>

          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {recentAlerts.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400">No contamination incidents recorded.</div>
            ) : (
              recentAlerts.slice(0, 6).map((a) => (
                <div key={a.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <div className="flex items-center flex-wrap gap-2">
                      <span className={`px-2 py-0.5 text-[9px] font-bold rounded border ${
                        a.severity === 'CRITICAL' ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}>{a.severity}</span>
                      <span className="text-xs font-semibold text-slate-800 truncate">{a.source_name || `Source #${a.source_id}`}</span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(a.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-snug">{a.message}</p>
                  </div>
                  <span className={`shrink-0 px-2 py-0.5 text-[10px] font-semibold rounded-full whitespace-nowrap ${
                    a.status === 'RESOLVED' ? 'bg-teal-50 text-teal-800 border border-teal-200' : 'bg-amber-50 text-amber-800 border border-amber-200'
                  }`}>{a.status}</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Recent audit trail */}
        <div className="rounded-2xl p-5 bg-white border border-slate-200 shadow-card space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <ScrollText className="w-4 h-4 text-teal-600" />
              <h3 className="font-bold text-sm text-navy-900">Recent Audit Trail</h3>
            </div>
            <button
              onClick={() => onNavigateTab?.('audit-log')}
              className="text-xs text-teal-700 hover:text-teal-900 font-semibold cursor-pointer"
            >
              Full Log
            </button>
          </div>

          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {auditLogs.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400">No audit events recorded yet.</div>
            ) : (
              auditLogs.map((log) => (
                <div key={log.id} className="p-3 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold font-mono text-teal-700 truncate">{log.action}</span>
                    <span className="text-[10px] text-slate-400 font-mono whitespace-nowrap">
                      {new Date(log.timestamp).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>
                  <div className="text-[11px] text-slate-600 mt-1 truncate">
                    <span className="font-semibold text-slate-800">{log.username}</span>
                    <span className="text-slate-400"> ({log.role})</span>
                    {log.entity ? ` • ${log.entity}${log.entity_id ? ` #${log.entity_id}` : ''}` : ''}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
