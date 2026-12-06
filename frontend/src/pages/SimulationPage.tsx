import React, { useState, useEffect } from 'react';
import { useLiveData } from '../context/LiveDataContext';
import { simulationService } from '../services/api';
import { ScenarioProfile, SimulationStatus } from '../types';
import { ScenarioController } from '../components/Simulation/ScenarioController';
import { 
  FlaskConical, 
  Cpu, 
  ShieldCheck, 
  CheckCircle2, 
  Sliders 
} from 'lucide-react';

export const SimulationPage: React.FC = () => {
  const { sources, refreshSources } = useLiveData();
  const [scenarios, setScenarios] = useState<ScenarioProfile[]>([]);
  const [simStatus, setSimStatus] = useState<SimulationStatus | null>(null);

  const fetchStatusAndScenarios = async () => {
    try {
      const [scList, status] = await Promise.all([
        simulationService.getScenarios(),
        simulationService.getStatus(),
      ]);
      setScenarios(scList);
      setSimStatus(status);
    } catch (err) {
      console.error('Failed to load simulation data', err);
    }
  };

  useEffect(() => {
    fetchStatusAndScenarios();
    const interval = setInterval(fetchStatusAndScenarios, 5000);
    return () => clearInterval(interval);
  }, []);

  const handleToggleStartStop = async () => {
    if (simStatus?.is_running) {
      await simulationService.stop();
    } else {
      await simulationService.start();
    }
    await fetchStatusAndScenarios();
  };

  const handleSetInterval = async (sec: number) => {
    await simulationService.setInterval(sec);
    await fetchStatusAndScenarios();
  };

  const handleInjectScenario = async (sourceId: number, scenarioId: string, durationTicks: number) => {
    await simulationService.injectScenario(sourceId, scenarioId, durationTicks);
    await refreshSources();
    await fetchStatusAndScenarios();
  };

  const handleManualTick = async () => {
    await simulationService.tickManual();
    await refreshSources();
    await fetchStatusAndScenarios();
  };

  return (
    <div className="space-y-6">
      {/* Title */}
      <div>
        <h1 className="text-xl sm:text-2xl font-extrabold text-navy-900 tracking-tight">
          Hydraulic & Contamination Simulation
        </h1>
        <p className="text-xs sm:text-sm text-slate-500">
          Synthetic sensor engine: Test ML anomaly detectors and multi-tier alerting without external hardware
        </p>
      </div>

      {/* Main Controller */}
      <ScenarioController
        sources={sources}
        scenarios={scenarios}
        isRunning={simStatus?.is_running ?? true}
        intervalSeconds={simStatus?.interval_seconds ?? 3.0}
        onToggleStartStop={handleToggleStartStop}
        onSetInterval={handleSetInterval}
        onInjectScenario={handleInjectScenario}
        onManualTick={handleManualTick}
      />

      {/* Educational & Architecture Card */}
      <div className="rounded-2xl p-6 bg-white border border-slate-200 shadow-card text-xs text-slate-600 space-y-4">
        <div className="flex items-center space-x-2.5 text-navy-900 font-bold text-sm">
          <Cpu className="w-5 h-5 text-teal-600" />
          <span>AquaTrust Software Architecture & Mathematical Modeling</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
            <div className="font-semibold text-slate-900 text-xs flex items-center space-x-2">
              <span className="w-5 h-5 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center text-[10px] font-mono font-bold">1</span>
              <span>Brownian Hydraulic Drift</span>
            </div>
            <p className="text-slate-500 leading-relaxed text-[11px]">
              Continuous physical variables (pH, turbidity, TDS, temperature, dissolved oxygen, and conductivity) drift smoothly via mean-reverting Ornstein-Uhlenbeck processes, replicating real hydrodynamic sensor telemetry.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
            <div className="font-semibold text-slate-900 text-xs flex items-center space-x-2">
              <span className="w-5 h-5 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center text-[10px] font-mono font-bold">2</span>
              <span>Isolation Forest Outliers</span>
            </div>
            <p className="text-slate-500 leading-relaxed text-[11px]">
              The scikit-learn Isolation Forest model evaluates the multi-dimensional parameter space in real-time. Subtle non-linear correlations trigger anomaly warnings before hard thresholds are breached.
            </p>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-2">
            <div className="font-semibold text-slate-900 text-xs flex items-center space-x-2">
              <span className="w-5 h-5 rounded-full bg-teal-100 text-teal-800 flex items-center justify-center text-[10px] font-mono font-bold">3</span>
              <span>Classification & Risk Probability</span>
            </div>
            <p className="text-slate-500 leading-relaxed text-[11px]">
              A 120-tree Random Forest classifier identifies specific chemical fingerprints (e.g. Acidic Influx vs. Fertilizer Runoff vs. Sewage Infiltration) and computes contamination risk probabilities (0–100%).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
};
