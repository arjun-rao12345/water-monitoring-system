import React, { useState, useEffect } from 'react';
import { useLiveData } from '../context/LiveDataContext';
import { adminService, reportService, analyticsService, sourceService } from '../services/api';
import { AdminOverview, User, TrendPoint, WaterSource } from '../types';
import { ParameterChart } from '../components/Dashboard/ParameterChart';
import { 
  Shield, 
  Users, 
  Layers, 
  Cpu, 
  CheckCircle2, 
  AlertTriangle, 
  AlertOctagon, 
  Droplet, 
  Wind, 
  Thermometer, 
  FileText, 
  Download, 
  Activity, 
  Trash2, 
  Check,
  ChevronDown
} from 'lucide-react';

export const AdminDashboardPage: React.FC<{ onNavigateTab?: (tab: string) => void }> = ({ onNavigateTab }) => {
  const { sources, recentAlerts, acknowledgeAlert, resolveAlert, refreshSources } = useLiveData();
  const [adminData, setAdminData] = useState<AdminOverview | null>(null);
  const [userList, setUserList] = useState<User[]>([]);
  const [trendData, setTrendData] = useState<TrendPoint[]>([]);
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);
  const [isExportingCsv, setIsExportingCsv] = useState<boolean>(false);

  const fetchAdminData = async () => {
    try {
      const [overview, users, trends] = await Promise.all([
        adminService.getOverview(),
        adminService.getUsers(),
        analyticsService.getParameterTrends(undefined, 60),
      ]);
      setAdminData(overview);
      setUserList(users);
      setTrendData(trends);
    } catch (err) {
      console.error('Failed to load admin overview', err);
    }
  };

  useEffect(() => {
    fetchAdminData();
    const interval = setInterval(fetchAdminData, 6000);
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

  const handleRoleChange = async (userId: number, newRole: string) => {
    try {
      await adminService.updateUserRole(userId, newRole);
      await fetchAdminData();
    } catch (err: any) {
      alert(err?.response?.data?.detail || 'Failed to update role');
    }
  };

  const handleDeleteUser = async (userId: number) => {
    if (window.confirm('Are you sure you want to delete this user?')) {
      try {
        await adminService.deleteUser(userId);
        await fetchAdminData();
      } catch (err: any) {
        alert(err?.response?.data?.detail || 'Failed to delete user');
      }
    }
  };

  const handleToggleSourceActive = async (sourceId: number) => {
    try {
      await sourceService.toggleActive(sourceId);
      await refreshSources();
      await fetchAdminData();
    } catch (err) {
      console.error('Failed to toggle source', err);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Admin Header */}
      <div className="rounded-2xl p-6 bg-white border border-slate-200 shadow-card flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
        <div className="flex items-center space-x-4 min-w-0">
          <div className="w-12 h-12 rounded-xl bg-navy-900 flex items-center justify-center text-teal-400 shadow-sm shrink-0">
            <Shield className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold text-navy-900 tracking-tight">
                Admin Console
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] uppercase font-bold tracking-wider bg-teal-50 text-teal-800 border border-teal-200 whitespace-nowrap">
                AquaTrust Executive
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
              System governance, simulated sensor infrastructure, user roles, and compliance reports
            </p>
          </div>
        </div>

        {/* Quick Report Download Actions */}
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
            <span>{isExportingPdf ? 'Compiling...' : 'Download PDF Audit'}</span>
          </button>
        </div>
      </div>

      {/* 6 Core Admin KPI Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        {/* Total Users */}
        <div className="rounded-2xl p-4 bg-white border border-slate-200 shadow-card flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">Total Users</span>
            <Users className="w-4 h-4 text-teal-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-navy-900 font-mono">
            {adminData?.total_users ?? 0}
          </div>
          <div className="text-[10px] text-slate-500 mt-2 truncate font-medium">
            {adminData?.users_by_role.admin} Admins, {adminData?.users_by_role.operator} Operators
          </div>
        </div>

        {/* Total Sources */}
        <div className="rounded-2xl p-4 bg-white border border-slate-200 shadow-card flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">Water Sources</span>
            <Layers className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-navy-900 font-mono">
            {adminData?.total_sources ?? 0}
          </div>
          <div className="text-[10px] text-teal-700 mt-2 truncate font-semibold">
            {adminData?.active_sources ?? 0} Active Monitored
          </div>
        </div>

        {/* Active Monitoring Devices */}
        <div className="rounded-2xl p-4 bg-white border border-slate-200 shadow-card flex flex-col justify-between">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">Virtual Pods</span>
            <Cpu className="w-4 h-4 text-indigo-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-indigo-700 font-mono">
            {adminData?.active_devices ?? 0}
          </div>
          <div className="text-[10px] text-slate-500 mt-2 truncate font-medium">
            Simulated Sensor Nodes
          </div>
        </div>

        {/* Normal Sources */}
        <div className="rounded-2xl p-4 bg-white border border-teal-200/90 shadow-card flex flex-col justify-between">
          <div className="flex items-center justify-between text-teal-700 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Potable Sources</span>
            <CheckCircle2 className="w-4 h-4 text-teal-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-teal-800 font-mono">
            {adminData?.normal_sources ?? 0}
          </div>
          <div className="text-[10px] text-teal-700 mt-2 truncate font-semibold">
            Within WHO Standards
          </div>
        </div>

        {/* Sources Requiring Attention */}
        <div className="rounded-2xl p-4 bg-white border border-amber-200 shadow-card flex flex-col justify-between">
          <div className="flex items-center justify-between text-amber-700 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Attention</span>
            <AlertTriangle className="w-4 h-4 text-amber-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-amber-800 font-mono">
            {adminData?.sources_requiring_attention ?? 0}
          </div>
          <div className="text-[10px] text-amber-700 mt-2 truncate font-medium">
            {adminData?.warning_sources} Warn, {adminData?.contaminated_sources} Contam
          </div>
        </div>

        {/* Critical Contamination Alerts */}
        <div className="rounded-2xl p-4 bg-white border border-rose-200 shadow-card flex flex-col justify-between">
          <div className="flex items-center justify-between text-rose-700 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider">Critical Alerts</span>
            <AlertOctagon className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-rose-700 font-mono">
            {adminData?.critical_alerts_count ?? 0}
          </div>
          <div className="text-[10px] text-rose-600 mt-2 truncate font-medium">
            {adminData?.total_active_alerts ?? 0} Total Active Alerts
          </div>
        </div>
      </div>

      {/* Real-Time Parameter Telemetry Cards */}
      <div className="rounded-2xl p-6 bg-white border border-slate-200 shadow-card space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <Activity className="w-5 h-5 text-teal-600" />
            <h3 className="font-bold text-base text-navy-900">
              Fleet-Wide Real-Time Telemetry
            </h3>
          </div>
          <span className="text-xs text-slate-500 font-medium">
            Current Empirical System Average
          </span>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {/* pH */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="flex items-center justify-between text-xs text-slate-600 mb-1.5 font-medium">
              <span className="flex items-center space-x-1.5">
                <Droplet className="w-3.5 h-3.5 text-teal-600" />
                <span>pH Balance</span>
              </span>
              <span className="text-[10px] text-slate-400">6.5–8.5</span>
            </div>
            <div className="text-2xl font-extrabold font-mono text-navy-900">
              {adminData?.fleet_parameters.ph.value ?? 7.2} <span className="text-xs font-normal text-slate-500">pH</span>
            </div>
            <span className={`inline-block mt-2 text-[10px] font-semibold px-2 py-0.5 rounded border ${
              adminData?.fleet_parameters.ph.status === 'Normal' ? 'bg-teal-50 text-teal-800 border-teal-200' : 'bg-rose-50 text-rose-800 border-rose-200'
            }`}>
              {adminData?.fleet_parameters.ph.status ?? 'Normal'}
            </span>
          </div>

          {/* Turbidity */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="flex items-center justify-between text-xs text-slate-600 mb-1.5 font-medium">
              <span className="flex items-center space-x-1.5">
                <Wind className="w-3.5 h-3.5 text-amber-600" />
                <span>Turbidity</span>
              </span>
              <span className="text-[10px] text-slate-400">&lt; 5.0 NTU</span>
            </div>
            <div className="text-2xl font-extrabold font-mono text-navy-900">
              {adminData?.fleet_parameters.turbidity.value ?? 1.4} <span className="text-xs font-normal text-slate-500">NTU</span>
            </div>
            <span className={`inline-block mt-2 text-[10px] font-semibold px-2 py-0.5 rounded border ${
              adminData?.fleet_parameters.turbidity.status === 'Normal' ? 'bg-teal-50 text-teal-800 border-teal-200' : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}>
              {adminData?.fleet_parameters.turbidity.status ?? 'Normal'}
            </span>
          </div>

          {/* TDS */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="flex items-center justify-between text-xs text-slate-600 mb-1.5 font-medium">
              <span className="flex items-center space-x-1.5">
                <Layers className="w-3.5 h-3.5 text-blue-600" />
                <span>Dissolved Solids</span>
              </span>
              <span className="text-[10px] text-slate-400">&lt; 500 ppm</span>
            </div>
            <div className="text-2xl font-extrabold font-mono text-navy-900">
              {adminData?.fleet_parameters.tds.value ?? 250.0} <span className="text-xs font-normal text-slate-500">ppm</span>
            </div>
            <span className={`inline-block mt-2 text-[10px] font-semibold px-2 py-0.5 rounded border ${
              adminData?.fleet_parameters.tds.status === 'Normal' ? 'bg-teal-50 text-teal-800 border-teal-200' : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}>
              {adminData?.fleet_parameters.tds.status ?? 'Normal'}
            </span>
          </div>

          {/* Temperature */}
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80">
            <div className="flex items-center justify-between text-xs text-slate-600 mb-1.5 font-medium">
              <span className="flex items-center space-x-1.5">
                <Thermometer className="w-3.5 h-3.5 text-rose-600" />
                <span>Temperature</span>
              </span>
              <span className="text-[10px] text-slate-400">15–28 °C</span>
            </div>
            <div className="text-2xl font-extrabold font-mono text-navy-900">
              {adminData?.fleet_parameters.temperature.value ?? 22.0} <span className="text-xs font-normal text-slate-500">°C</span>
            </div>
            <span className={`inline-block mt-2 text-[10px] font-semibold px-2 py-0.5 rounded border ${
              adminData?.fleet_parameters.temperature.status === 'Normal' ? 'bg-teal-50 text-teal-800 border-teal-200' : 'bg-amber-50 text-amber-800 border-amber-200'
            }`}>
              {adminData?.fleet_parameters.temperature.status ?? 'Normal'}
            </span>
          </div>
        </div>
      </div>

      {/* Interactive Historical Trends Chart */}
      <ParameterChart
        data={trendData}
        title="Fleet-Wide Interactive Historical Dynamics"
        sourceName="All Monitored Sources Composite"
      />

      {/* Two-Column Layout: Recent Critical Alerts & Water Source Controls */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Recent Contamination Alerts */}
        <div className="rounded-2xl p-5 bg-white border border-slate-200 shadow-card space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              <h3 className="font-bold text-sm text-navy-900">Recent Contamination Incidents</h3>
            </div>
            {onNavigateTab && (
              <button
                onClick={() => onNavigateTab('alerts')}
                className="text-xs text-teal-700 hover:text-teal-900 font-semibold cursor-pointer"
              >
                View All Alerts
              </button>
            )}
          </div>

          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {recentAlerts.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400">
                No active contamination alerts.
              </div>
            ) : (
              recentAlerts.slice(0, 5).map((a) => (
                <div key={a.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center space-x-2">
                      <span className={`px-2 py-0.5 text-[9px] font-bold rounded border ${
                        a.severity === 'CRITICAL' ? 'bg-rose-50 text-rose-700 border-rose-200' : 'bg-amber-50 text-amber-800 border-amber-200'
                      }`}>
                        {a.severity}
                      </span>
                      <span className="text-xs font-semibold text-slate-800">
                        {a.source_name || `Source #${a.source_id}`}
                      </span>
                      <span className="text-[10px] text-slate-400">
                        {new Date(a.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 leading-snug">
                      {a.message}
                    </p>
                  </div>

                  <div className="flex items-center space-x-1.5 shrink-0">
                    {a.status === 'NEW' && (
                      <button
                        onClick={() => acknowledgeAlert(a.id)}
                        className="px-2.5 py-1 rounded bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-semibold border border-amber-300 transition cursor-pointer"
                      >
                        Ack
                      </button>
                    )}
                    {a.status !== 'RESOLVED' ? (
                      <button
                        onClick={() => resolveAlert(a.id)}
                        className="px-2.5 py-1 rounded bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-semibold transition cursor-pointer shadow-subtle"
                      >
                        Resolve
                      </button>
                    ) : (
                      <span className="text-[10px] text-teal-700 font-semibold px-2 py-0.5 bg-teal-50 rounded">Resolved</span>
                    )}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Quick Water Source Management */}
        <div className="rounded-2xl p-5 bg-white border border-slate-200 shadow-card space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <Layers className="w-4 h-4 text-teal-600" />
              <h3 className="font-bold text-sm text-navy-900">Monitored Water Fleet</h3>
            </div>
            {onNavigateTab && (
              <button
                onClick={() => onNavigateTab('sources')}
                className="text-xs text-teal-700 hover:text-teal-900 font-semibold cursor-pointer"
              >
                Fleet Manager
              </button>
            )}
          </div>

          <div className="space-y-2.5 max-h-80 overflow-y-auto pr-1">
            {sources.map((s) => (
              <div key={s.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 flex items-center justify-between">
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-semibold text-slate-900">{s.name}</span>
                    <span className="text-[10px] font-mono text-slate-500 font-medium">({s.code})</span>
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">
                    State: <span className="text-slate-700 font-medium capitalize">{s.simulation_mode?.replace('_', ' ')}</span> • {s.location}
                  </div>
                </div>

                <button
                  onClick={() => handleToggleSourceActive(s.id)}
                  className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition cursor-pointer ${
                    s.is_active
                      ? 'bg-teal-50 text-teal-800 border-teal-200 hover:bg-teal-100'
                      : 'bg-slate-100 text-slate-600 border-slate-300 hover:bg-slate-200'
                  }`}
                >
                  {s.is_active ? 'Active' : 'Paused'}
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* User Management Console for Administrators */}
      <div className="rounded-2xl p-6 bg-white border border-slate-200 shadow-card space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-2.5">
            <Users className="w-5 h-5 text-teal-600" />
            <h3 className="font-bold text-base text-navy-900">
              User Roles & Permissions
            </h3>
          </div>
          <span className="text-xs text-slate-500 font-medium">
            {userList.length} Active System Accounts
          </span>
        </div>

        <div className="overflow-x-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] font-bold tracking-wider border-b border-slate-200">
              <tr>
                <th className="py-3 px-4">User</th>
                <th className="py-3 px-4">Email</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Created Date</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-slate-700">
              {userList.map((u) => (
                <tr key={u.id} className="hover:bg-slate-50/80 transition">
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-900">{u.username}</div>
                    <div className="text-[10px] text-slate-500">{u.full_name || 'No name provided'}</div>
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-600">{u.email}</td>
                  <td className="py-3 px-4">
                    <select
                      value={u.role}
                      onChange={(e) => handleRoleChange(u.id, e.target.value)}
                      className="px-2 py-1 rounded-lg bg-white border border-slate-300 text-xs text-navy-900 font-semibold focus:outline-none focus:border-teal-600 shadow-subtle cursor-pointer"
                    >
                      <option value="admin">Administrator</option>
                      <option value="operator">Operator</option>
                      <option value="viewer">Auditor</option>
                    </select>
                  </td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded text-[10px] font-semibold bg-teal-50 text-teal-800 border border-teal-200">
                      Active
                    </span>
                  </td>
                  <td className="py-3 px-4 font-mono text-slate-500">
                    {new Date(u.created_at).toLocaleDateString()}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => handleDeleteUser(u.id)}
                      className="p-1.5 rounded-lg text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition cursor-pointer"
                      title="Delete User"
                    >
                      <Trash2 className="w-4 h-4" />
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
};
