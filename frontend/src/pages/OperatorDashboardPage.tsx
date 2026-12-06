import React, { useState, useEffect } from 'react';
import { useLiveData } from '../context/LiveDataContext';
import { useAuth } from '../context/AuthContext';
import { simulationService, sourceService, inspectionService } from '../services/api';
import { InspectionRecord, SimulationStatus, WaterSource } from '../types';
import { 
  Gauge, 
  Layers, 
  Cpu, 
  AlertTriangle, 
  Play, 
  Pause, 
  Zap, 
  Clock, 
  ClipboardList, 
  Plus, 
  CheckCircle2, 
  Droplet,
  Activity,
  Power,
  FlaskConical
} from 'lucide-react';

export const OperatorDashboardPage: React.FC<{ onNavigateTab?: (tab: string) => void }> = ({ onNavigateTab }) => {
  const { user } = useAuth();
  const { sources, latestReadings, recentAlerts, alertStats, acknowledgeAlert, resolveAlert, refreshSources, refreshAlerts } = useLiveData();

  const [simStatus, setSimStatus] = useState<SimulationStatus | null>(null);
  const [inspections, setInspections] = useState<InspectionRecord[]>([]);

  // New inspection form
  const [newSourceId, setNewSourceId] = useState<number | ''>('');
  const [newTitle, setNewTitle] = useState<string>('');
  const [newNotes, setNewNotes] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);

  const fetchSimStatus = async () => {
    try {
      const status = await simulationService.getStatus();
      setSimStatus(status);
    } catch (err) {
      console.error('Failed to load simulation status', err);
    }
  };

  const fetchInspections = async () => {
    try {
      const list = await inspectionService.list({ limit: 8 });
      setInspections(list);
    } catch (err) {
      console.error('Failed to load inspections', err);
    }
  };

  useEffect(() => {
    fetchSimStatus();
    fetchInspections();
    const interval = setInterval(fetchSimStatus, 5000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (sources.length > 0 && newSourceId === '') {
      setNewSourceId(sources[0].id);
    }
  }, [sources, newSourceId]);

  const handleToggleStartStop = async () => {
    if (simStatus?.is_running) {
      await simulationService.stop();
    } else {
      await simulationService.start();
    }
    await fetchSimStatus();
  };

  const handleManualTick = async () => {
    await simulationService.tickManual();
    await refreshSources();
    await fetchSimStatus();
  };

  const handleSetInterval = async (sec: number) => {
    await simulationService.setInterval(sec);
    await fetchSimStatus();
  };

  const handleToggleSource = async (source: WaterSource) => {
    await sourceService.toggleActive(source.id);
    await refreshSources();
  };

  const handleMarkInspectionResolved = async (record: InspectionRecord) => {
    try {
      await inspectionService.update(record.id, {
        status: record.status === 'RESOLVED' ? 'IN_PROGRESS' : 'RESOLVED',
      });
      await fetchInspections();
    } catch (err) {
      console.error('Failed to update inspection', err);
    }
  };

  const handleCreateInspection = async () => {
    if (!newSourceId || !newTitle.trim() || !newNotes.trim()) return;
    try {
      setIsSubmitting(true);
      await inspectionService.create({
        source_id: Number(newSourceId),
        title: newTitle.trim(),
        notes: newNotes.trim(),
        status: 'OPEN',
      });
      setNewTitle('');
      setNewNotes('');
      await fetchInspections();
    } catch (err) {
      console.error('Failed to create inspection', err);
    } finally {
      setIsSubmitting(false);
    }
  };

  const activeSourcesCount = sources.filter((s) => s.is_active).length;
  const openAlerts = recentAlerts.filter((a) => a.status !== 'RESOLVED');
  const openInspections = inspections.filter((i) => i.status !== 'RESOLVED').length;
  const newAlertsCount = alertStats?.new_count ?? openAlerts.filter((a) => a.status === 'NEW').length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="rounded-2xl p-6 bg-white border border-slate-200 shadow-card flex flex-col lg:flex-row items-start lg:items-center justify-between gap-5">
        <div className="flex items-center space-x-4 min-w-0">
          <div className="w-12 h-12 rounded-xl bg-gradient-to-tr from-navy-800 to-teal-700 flex items-center justify-center text-teal-300 shadow-sm shrink-0">
            <Gauge className="w-6 h-6" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl sm:text-2xl font-extrabold text-navy-900 tracking-tight">
                Operator Workspace
              </h1>
              <span className="px-2.5 py-0.5 rounded-full text-[10px] uppercase font-bold tracking-wider bg-teal-50 text-teal-800 border border-teal-200 whitespace-nowrap">
                Operations
              </span>
            </div>
            <p className="text-xs sm:text-sm text-slate-500 mt-0.5 truncate">
              Welcome {user?.full_name || user?.username} — monitor sources, run simulations and log field inspections
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 w-full lg:w-auto">
          <button
            onClick={() => onNavigateTab?.('simulation')}
            className="px-4 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold border border-slate-300 transition flex items-center space-x-2 cursor-pointer shadow-subtle"
          >
            <FlaskConical className="w-4 h-4 text-teal-600" />
            <span>Full Simulation Lab</span>
          </button>
          <button
            onClick={() => onNavigateTab?.('inspections')}
            className="px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-850 text-white text-xs font-semibold shadow-sm transition flex items-center space-x-2 cursor-pointer"
          >
            <ClipboardList className="w-4 h-4 text-teal-300" />
            <span>All Inspections</span>
          </button>
        </div>
      </div>

      {/* KPI cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
        <div className="rounded-2xl p-4 bg-white border border-slate-200 shadow-card">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">Monitored Sources</span>
            <Layers className="w-4 h-4 text-sky-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-navy-900 font-mono">{sources.length}</div>
          <div className="text-[10px] text-teal-700 mt-2 font-semibold truncate">{activeSourcesCount} active sensors</div>
        </div>

        <div className="rounded-2xl p-4 bg-white border border-slate-200 shadow-card">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">New Alerts</span>
            <AlertTriangle className="w-4 h-4 text-rose-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-rose-700 font-mono">{newAlertsCount}</div>
          <div className="text-[10px] text-slate-500 mt-2 font-medium truncate">{openAlerts.length} awaiting resolution</div>
        </div>

        <div className="rounded-2xl p-4 bg-white border border-slate-200 shadow-card">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">Open Inspections</span>
            <ClipboardList className="w-4 h-4 text-teal-600" />
          </div>
          <div className="text-2xl sm:text-3xl font-extrabold text-navy-900 font-mono">{openInspections}</div>
          <div className="text-[10px] text-slate-500 mt-2 font-medium truncate">{inspections.length} recent entries</div>
        </div>

        <div className="rounded-2xl p-4 bg-white border border-slate-200 shadow-card">
          <div className="flex items-center justify-between text-slate-500 mb-2">
            <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-600">Simulation</span>
            <Cpu className="w-4 h-4 text-indigo-600" />
          </div>
          <div className={`text-2xl sm:text-3xl font-extrabold font-mono ${simStatus?.is_running ? 'text-teal-700' : 'text-amber-700'}`}>
            {simStatus?.is_running ? 'LIVE' : 'PAUSED'}
          </div>
          <div className="text-[10px] text-slate-500 mt-2 font-medium truncate">{simStatus?.interval_seconds ?? 3}s tick interval</div>
        </div>
      </div>

      {/* Simulation Control */}
      <div className="rounded-2xl p-5 bg-white border border-slate-200 shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5 min-w-0">
          <div className={`p-3 rounded-xl border shrink-0 ${
            simStatus?.is_running ? 'bg-teal-50 text-teal-700 border-teal-200' : 'bg-amber-50 text-amber-700 border-amber-200'
          }`}>
            <FlaskConical className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <h3 className="font-bold text-base text-navy-900">Simulation Engine Control</h3>
            <p className="text-xs text-slate-500 mt-0.5">Start, pause or step the synthetic sensor stream</p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <button
            onClick={handleToggleStartStop}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition flex items-center space-x-2 cursor-pointer shadow-subtle ${
              simStatus?.is_running
                ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200'
                : 'bg-navy-900 hover:bg-navy-850 text-white'
            }`}
          >
            {simStatus?.is_running ? (
              <><Pause className="w-3.5 h-3.5" /><span>Pause Engine</span></>
            ) : (
              <><Play className="w-3.5 h-3.5 text-teal-300" /><span>Resume Stream</span></>
            )}
          </button>
          <button
            onClick={handleManualTick}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold border border-slate-300 transition flex items-center space-x-1.5 cursor-pointer shadow-subtle"
          >
            <Zap className="w-3.5 h-3.5 text-teal-600" />
            <span>Step Tick</span>
          </button>
          <div className="flex items-center space-x-1 p-1 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-600">
            <Clock className="w-3.5 h-3.5 ml-2 text-slate-400" />
            <span className="text-[11px] pr-1 font-medium">Tick:</span>
            {[1, 2, 3, 5].map((sec) => (
              <button
                key={sec}
                onClick={() => handleSetInterval(sec)}
                className={`px-2 py-1 rounded-lg text-xs font-mono font-bold transition cursor-pointer ${
                  simStatus?.interval_seconds === sec ? 'bg-white text-navy-900 shadow-sm' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Live nodes + Alerts */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Live source monitoring */}
        <div className="rounded-2xl p-5 bg-white border border-slate-200 shadow-card space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <Activity className="w-4 h-4 text-teal-600" />
              <h3 className="font-bold text-sm text-navy-900">Live Node Telemetry</h3>
            </div>
            <button
              onClick={() => onNavigateTab?.('sources')}
              className="text-xs text-teal-700 hover:text-teal-900 font-semibold cursor-pointer"
            >
              Manage Fleet
            </button>
          </div>

          <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
            {sources.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400">No water sources configured.</div>
            ) : (
              sources.map((s) => {
                const r = latestReadings[s.id];
                return (
                  <div key={s.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                    <div className="flex items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="flex items-center space-x-2 min-w-0">
                          <span className="text-xs font-semibold text-slate-900 truncate">{s.name}</span>
                          <span className="text-[10px] font-mono text-slate-500 shrink-0">({s.code})</span>
                        </div>
                        <div className="text-[11px] text-slate-500 mt-0.5 capitalize truncate">
                          {s.simulation_mode?.replace('_', ' ')} • {s.location}
                        </div>
                      </div>
                      <button
                        onClick={() => handleToggleSource(s)}
                        className={`shrink-0 p-1.5 rounded-lg border transition cursor-pointer ${
                          s.is_active ? 'bg-teal-50 text-teal-800 border-teal-200 hover:bg-teal-100' : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
                        }`}
                        title={s.is_active ? 'Pause source' : 'Resume source'}
                      >
                        <Power className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="grid grid-cols-3 gap-2 mt-2.5 text-center">
                      <div className="p-1.5 rounded-lg bg-white border border-slate-200/80">
                        <div className="text-[9px] text-slate-500 font-medium">pH</div>
                        <div className="text-xs font-mono font-bold text-slate-800">{r ? r.ph : '—'}</div>
                      </div>
                      <div className="p-1.5 rounded-lg bg-white border border-slate-200/80">
                        <div className="text-[9px] text-slate-500 font-medium">Turbidity</div>
                        <div className="text-xs font-mono font-bold text-slate-800">{r ? r.turbidity_ntu : '—'}</div>
                      </div>
                      <div className="p-1.5 rounded-lg bg-white border border-slate-200/80">
                        <div className="text-[9px] text-slate-500 font-medium">WQI</div>
                        <div className={`text-xs font-mono font-bold ${
                          r && r.wqi >= 70 ? 'text-teal-700' : (r && r.wqi >= 50 ? 'text-amber-700' : 'text-rose-700')
                        }`}>{r ? Math.round(r.wqi) : '—'}</div>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>

        {/* Alerts requiring action */}
        <div className="rounded-2xl p-5 bg-white border border-slate-200 shadow-card space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <AlertTriangle className="w-4 h-4 text-rose-600" />
              <h3 className="font-bold text-sm text-navy-900">Alerts Requiring Action</h3>
            </div>
            <button
              onClick={() => onNavigateTab?.('alerts')}
              className="text-xs text-teal-700 hover:text-teal-900 font-semibold cursor-pointer"
            >
              View All
            </button>
          </div>

          <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
            {openAlerts.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400">
                <CheckCircle2 className="w-6 h-6 text-teal-500 mx-auto mb-2" />
                All clear — no open alerts to action.
              </div>
            ) : (
              openAlerts.slice(0, 6).map((a) => (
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
                  <div className="flex flex-col sm:flex-row items-end sm:items-center gap-1.5 shrink-0">
                    {a.status === 'NEW' && (
                      <button
                        onClick={() => acknowledgeAlert(a.id)}
                        className="px-2.5 py-1 rounded bg-amber-50 hover:bg-amber-100 text-amber-800 text-[11px] font-semibold border border-amber-300 transition cursor-pointer whitespace-nowrap"
                      >
                        Ack
                      </button>
                    )}
                    <button
                      onClick={() => resolveAlert(a.id)}
                      className="px-2.5 py-1 rounded bg-teal-600 hover:bg-teal-700 text-white text-[11px] font-semibold transition cursor-pointer shadow-subtle whitespace-nowrap"
                    >
                      Resolve
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      {/* Inspection notes */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Submit inspection update */}
        <div className="rounded-2xl p-5 bg-white border border-slate-200 shadow-card space-y-4">
          <div className="flex items-center space-x-2 pb-2 border-b border-slate-100">
            <Plus className="w-4 h-4 text-teal-600" />
            <h3 className="font-bold text-sm text-navy-900">Submit Inspection Update</h3>
          </div>

          <div className="space-y-3 text-xs">
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Water Source</label>
              <select
                value={newSourceId}
                onChange={(e) => setNewSourceId(Number(e.target.value))}
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 focus:outline-none focus:border-teal-600 font-medium cursor-pointer shadow-subtle"
              >
                <option value="" disabled>Select a source...</option>
                {sources.map((s) => (
                  <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Inspection Title</label>
              <input
                type="text"
                value={newTitle}
                onChange={(e) => setNewTitle(e.target.value)}
                placeholder="e.g. Weekly turbidity check"
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
              />
            </div>
            <div>
              <label className="block font-semibold text-slate-700 mb-1">Field Notes</label>
              <textarea
                value={newNotes}
                onChange={(e) => setNewNotes(e.target.value)}
                rows={4}
                placeholder="Describe observations, corrective actions and equipment condition..."
                className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100 resize-none"
              />
            </div>
            <button
              onClick={handleCreateInspection}
              disabled={isSubmitting || !newSourceId || !newTitle.trim() || !newNotes.trim()}
              className="w-full px-4 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-850 text-white text-xs font-semibold shadow-sm transition flex items-center justify-center space-x-2 disabled:opacity-50 cursor-pointer"
            >
              <ClipboardList className="w-4 h-4 text-teal-300" />
              <span>{isSubmitting ? 'Submitting...' : 'Log Inspection Record'}</span>
            </button>
          </div>
        </div>

        {/* Recent inspections */}
        <div className="rounded-2xl p-5 bg-white border border-slate-200 shadow-card space-y-3">
          <div className="flex items-center justify-between pb-2 border-b border-slate-100">
            <div className="flex items-center space-x-2">
              <ClipboardList className="w-4 h-4 text-teal-600" />
              <h3 className="font-bold text-sm text-navy-900">Recent Inspection Records</h3>
            </div>
            <button
              onClick={() => onNavigateTab?.('inspections')}
              className="text-xs text-teal-700 hover:text-teal-900 font-semibold cursor-pointer"
            >
              Manage
            </button>
          </div>

          <div className="space-y-2.5 max-h-96 overflow-y-auto pr-1">
            {inspections.length === 0 ? (
              <div className="text-center py-8 text-xs text-slate-400">No inspection records yet.</div>
            ) : (
              inspections.map((i) => (
                <div key={i.id} className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold text-slate-900 truncate">{i.title}</div>
                      <div className="text-[11px] text-slate-500 mt-0.5 truncate">
                        {i.source_name || `Source #${i.source_id}`} • by {i.author_username}
                      </div>
                    </div>
                    <span className={`shrink-0 px-2 py-0.5 text-[10px] font-bold rounded-full whitespace-nowrap ${
                      i.status === 'RESOLVED' ? 'bg-teal-50 text-teal-800 border border-teal-200' :
                      i.status === 'IN_PROGRESS' ? 'bg-amber-50 text-amber-800 border border-amber-200' :
                      'bg-rose-50 text-rose-700 border border-rose-200'
                    }`}>
                      {i.status.replace('_', ' ')}
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-600 mt-1.5 leading-snug line-clamp-2">{i.notes}</p>
                  <div className="flex items-center justify-between mt-2">
                    <span className="text-[10px] text-slate-400 font-mono">
                      {new Date(i.created_at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}
                    </span>
                    <button
                      onClick={() => handleMarkInspectionResolved(i)}
                      className="text-[11px] font-semibold text-teal-700 hover:text-teal-900 cursor-pointer"
                    >
                      {i.status === 'RESOLVED' ? 'Reopen' : 'Mark Resolved'}
                    </button>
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
