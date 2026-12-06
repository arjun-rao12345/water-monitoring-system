import React, { useState } from 'react';
import { WaterSource, ScenarioProfile } from '../../types';
import { 
  Play, 
  Pause, 
  Clock, 
  Zap, 
  FlaskConical, 
  CheckCircle2, 
  AlertTriangle 
} from 'lucide-react';

interface ScenarioControllerProps {
  sources: WaterSource[];
  scenarios: ScenarioProfile[];
  isRunning: boolean;
  intervalSeconds: number;
  onToggleStartStop: () => void;
  onSetInterval: (sec: number) => void;
  onInjectScenario: (sourceId: number, scenarioId: string, durationTicks: number) => Promise<void>;
  onManualTick: () => Promise<void>;
}

export const ScenarioController: React.FC<ScenarioControllerProps> = ({
  sources,
  scenarios,
  isRunning,
  intervalSeconds,
  onToggleStartStop,
  onSetInterval,
  onInjectScenario,
  onManualTick,
}) => {
  const [selectedSourceId, setSelectedSourceId] = useState<number>(sources[0]?.id || 1);
  const [durationTicks, setDurationTicks] = useState<number>(25);
  const [activeScenarioSuccess, setActiveScenarioSuccess] = useState<string | null>(null);

  const handleInject = async (scenarioId: string) => {
    try {
      await onInjectScenario(selectedSourceId, scenarioId, durationTicks);
      setActiveScenarioSuccess(scenarioId);
      setTimeout(() => setActiveScenarioSuccess(null), 3000);
    } catch (err) {
      console.error('Failed to inject scenario', err);
    }
  };

  const getSeverityBadge = (sev: string) => {
    switch (sev) {
      case 'CRITICAL':
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-rose-50 text-rose-700 border border-rose-200">CRITICAL CONTAMINATION</span>;
      case 'HIGH':
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded bg-orange-50 text-orange-700 border border-orange-200">HIGH RISK</span>;
      case 'MEDIUM':
      case 'WARNING':
        return <span className="px-2 py-0.5 text-[10px] font-semibold rounded bg-amber-50 text-amber-800 border border-amber-200">WARNING</span>;
      default:
        return <span className="px-2 py-0.5 text-[10px] font-semibold rounded bg-teal-50 text-teal-800 border border-teal-200">SAFE POTABLE</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Simulation Master Control Bar */}
      <div className="rounded-2xl p-5 bg-white border border-slate-200 shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex items-center space-x-3.5 min-w-0">
          <div className={`p-3 rounded-xl border shrink-0 ${
            isRunning ? 'bg-teal-50 text-teal-700 border-teal-200' : 'bg-amber-50 text-amber-700 border-amber-200'
          }`}>
            <FlaskConical className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-bold text-base text-navy-900">
                Hydraulic Simulation Master Controls
              </h3>
              <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border whitespace-nowrap ${
                isRunning ? 'bg-teal-50 text-teal-800 border-teal-200' : 'bg-amber-50 text-amber-800 border-amber-200'
              }`}>
                {isRunning ? 'STREAM ACTIVE' : 'PAUSED'}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">
              Continuous mathematical Brownian drift and targeted hydraulic contamination injection
            </p>
          </div>
        </div>

        {/* Engine action buttons */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Play/Pause Button */}
          <button
            onClick={onToggleStartStop}
            className={`px-4 py-2 rounded-xl text-xs font-semibold transition flex items-center space-x-2 cursor-pointer shadow-subtle ${
              isRunning
                ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200'
                : 'bg-navy-900 hover:bg-navy-850 text-white'
            }`}
          >
            {isRunning ? (
              <>
                <Pause className="w-3.5 h-3.5" />
                <span>Pause Engine</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5 text-teal-300" />
                <span>Resume Stream</span>
              </>
            )}
          </button>

          {/* Manual Tick Button */}
          <button
            onClick={onManualTick}
            className="px-3.5 py-2 rounded-xl bg-white hover:bg-slate-50 text-slate-700 text-xs font-semibold border border-slate-300 transition flex items-center space-x-1.5 cursor-pointer shadow-subtle"
            title="Step forward 1 simulation tick immediately"
          >
            <Zap className="w-3.5 h-3.5 text-teal-600" />
            <span>Step Tick</span>
          </button>

          {/* Tick Interval Selector */}
          <div className="flex items-center space-x-1 p-1 rounded-xl bg-slate-100 border border-slate-200 text-xs text-slate-600">
            <Clock className="w-3.5 h-3.5 ml-2 text-slate-400" />
            <span className="text-[11px] pr-1 font-medium">Tick:</span>
            {[1, 2, 3, 5].map((sec) => (
              <button
                key={sec}
                onClick={() => onSetInterval(sec)}
                className={`px-2 py-1 rounded-lg text-xs font-mono font-bold transition cursor-pointer ${
                  intervalSeconds === sec
                    ? 'bg-white text-navy-900 shadow-sm'
                    : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                {sec}s
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Target Source Selector & Duration */}
      <div className="p-4 rounded-xl bg-white border border-slate-200 shadow-card flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <span className="font-semibold text-slate-700 shrink-0">Target Water Source:</span>
          <select
            value={selectedSourceId}
            onChange={(e) => setSelectedSourceId(Number(e.target.value))}
            className="w-full sm:w-80 px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-800 text-xs focus:outline-none focus:border-teal-600 font-medium cursor-pointer shadow-subtle"
          >
            {sources.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.code}) - {s.simulation_mode}
              </option>
            ))}
          </select>
        </div>

        <div className="flex items-center space-x-2 w-full sm:w-auto justify-end">
          <span className="text-slate-500 font-medium">Injection Duration:</span>
          <select
            value={durationTicks}
            onChange={(e) => setDurationTicks(Number(e.target.value))}
            className="px-2.5 py-1.5 rounded-lg bg-white border border-slate-300 text-slate-800 text-xs focus:outline-none focus:border-teal-600 font-medium cursor-pointer shadow-subtle"
          >
            <option value={10}>10 ticks (~30 sec)</option>
            <option value={25}>25 ticks (~1.2 min)</option>
            <option value={50}>50 ticks (~2.5 min)</option>
            <option value={100}>100 ticks (~5 min)</option>
            <option value={9999}>Persistent (Continuous)</option>
          </select>
        </div>
      </div>

      {/* Scenarios Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {scenarios.map((sc) => {
          const isJustInjected = activeScenarioSuccess === sc.id;
          return (
            <div
              key={sc.id}
              className={`rounded-2xl p-5 border transition-all duration-200 flex flex-col justify-between shadow-card ${
                isJustInjected
                  ? 'bg-teal-50/50 border-teal-500 ring-2 ring-teal-200'
                  : 'bg-white border-slate-200 hover:border-slate-300'
              }`}
            >
              <div>
                <div className="flex items-start justify-between mb-2">
                  <h4 className="font-bold text-sm text-navy-900">{sc.name}</h4>
                  {getSeverityBadge(sc.severity)}
                </div>
                <p className="text-xs text-slate-500 leading-relaxed mb-4">
                  {sc.description}
                </p>

                {/* Target Parameter Envelopes */}
                <div className="grid grid-cols-3 gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200/80 text-[11px] font-mono mb-4">
                  <div>
                    <span className="text-[10px] text-slate-400 block font-sans font-medium">pH Range</span>
                    <span className="text-slate-800 font-bold">{sc.ranges.ph[0]}–{sc.ranges.ph[1]}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-sans font-medium">Turbidity</span>
                    <span className="text-slate-800 font-bold">{sc.ranges.turbidity_ntu[0]}–{sc.ranges.turbidity_ntu[1]} NTU</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-sans font-medium">TDS</span>
                    <span className="text-slate-800 font-bold">{sc.ranges.tds_ppm[0]}–{sc.ranges.tds_ppm[1]} ppm</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-sans font-medium">Dissolved O₂</span>
                    <span className="text-slate-800 font-bold">{sc.ranges.dissolved_oxygen_mg_l[0]}–{sc.ranges.dissolved_oxygen_mg_l[1]} mg/L</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-sans font-medium">Temp</span>
                    <span className="text-slate-800 font-bold">{sc.ranges.temperature_c[0]}–{sc.ranges.temperature_c[1]} °C</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 block font-sans font-medium">Conductivity</span>
                    <span className="text-slate-800 font-bold">{sc.ranges.conductivity_us_cm[0]}–{sc.ranges.conductivity_us_cm[1]} µS</span>
                  </div>
                </div>
              </div>

              {/* Action Trigger Button */}
              <button
                onClick={() => handleInject(sc.id)}
                className={`w-full py-2.5 rounded-xl font-semibold text-xs transition flex items-center justify-center space-x-2 cursor-pointer shadow-subtle ${
                  isJustInjected
                    ? 'bg-teal-700 text-white'
                    : (sc.severity === 'CRITICAL'
                        ? 'bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200'
                        : (sc.severity === 'HIGH' || sc.severity === 'WARNING'
                            ? 'bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-200'
                            : 'bg-navy-900 hover:bg-navy-850 text-white'))
                }`}
              >
                {isJustInjected ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-teal-300" />
                    <span>Scenario Applied!</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-3.5 h-3.5" />
                    <span>Apply Scenario to Target</span>
                  </>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};
