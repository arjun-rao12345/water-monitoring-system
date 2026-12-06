import React, { useState, useEffect } from 'react';
import { useLiveData } from '../context/LiveDataContext';
import { analyticsService } from '../services/api';
import { TrendPoint, WaterReading } from '../types';
import { WQIGauge } from '../components/Dashboard/WQIGauge';
import { MetricCard } from '../components/Dashboard/MetricCard';
import { ParameterChart } from '../components/Dashboard/ParameterChart';
import { LiveStreamFeed } from '../components/Dashboard/LiveStreamFeed';
import { 
  Droplet, 
  Wind, 
  Layers, 
  Thermometer, 
  Zap, 
  Activity, 
  Cpu, 
  ShieldCheck, 
  AlertTriangle 
} from 'lucide-react';

export const DashboardPage: React.FC = () => {
  const { sources, latestReadings } = useLiveData();
  const [selectedSourceId, setSelectedSourceId] = useState<number | 'all'>('all');
  const [trendData, setTrendData] = useState<TrendPoint[]>([]);

  let activeReading: WaterReading | null = null;
  if (selectedSourceId === 'all') {
    const readings = Object.values(latestReadings);
    if (readings.length > 0) {
      const avg = (fn: (r: WaterReading) => number) =>
        Number((readings.reduce((acc, r) => acc + fn(r), 0) / readings.length).toFixed(2));

      const worstAnomaly = readings.some((r) => r.is_anomaly);
      const maxRisk = Math.max(...readings.map((r) => r.contamination_risk));
      const worstSignature = readings.find((r) => r.contamination_risk === maxRisk)?.contamination_type || 'Normal / Clean Water';

      activeReading = {
        id: 0,
        source_id: 0,
        source_name: 'All Monitored Water Sources',
        timestamp: new Date().toISOString(),
        ph: avg((r) => r.ph),
        turbidity_ntu: avg((r) => r.turbidity_ntu),
        tds_ppm: avg((r) => r.tds_ppm),
        temperature_c: avg((r) => r.temperature_c),
        dissolved_oxygen_mg_l: avg((r) => r.dissolved_oxygen_mg_l),
        conductivity_us_cm: avg((r) => r.conductivity_us_cm),
        wqi: avg((r) => r.wqi),
        wqi_status: avg((r) => r.wqi) >= 85 ? 'Excellent' : (avg((r) => r.wqi) >= 70 ? 'Good' : (avg((r) => r.wqi) >= 50 ? 'Fair' : (avg((r) => r.wqi) >= 30 ? 'Poor' : 'Very Poor'))),
        is_anomaly: worstAnomaly,
        anomaly_score: avg((r) => r.anomaly_score),
        contamination_risk: maxRisk,
        contamination_type: worstSignature,
        scenario: 'fleet_composite'
      };
    }
  } else {
    activeReading = latestReadings[selectedSourceId] || null;
  }

  useEffect(() => {
    const fetchTrends = async () => {
      try {
        const data = await analyticsService.getParameterTrends(
          selectedSourceId === 'all' ? undefined : selectedSourceId,
          60
        );
        setTrendData(data);
      } catch (err) {
        console.error('Failed to fetch parameter trends:', err);
      }
    };
    fetchTrends();

    const interval = setInterval(fetchTrends, 6000);
    return () => clearInterval(interval);
  }, [selectedSourceId]);

  const selectedSourceObj = sources.find((s) => s.id === selectedSourceId);

  return (
    <div className="space-y-6">
      {/* Top Header & Source Selector */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-navy-900 tracking-tight">
            Water Quality Overview
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            Real-time multi-source telemetry and contamination detection
          </p>
        </div>

        {/* Source Dropdown Filter */}
        <div className="flex items-center space-x-2 w-full sm:w-auto">
          <span className="text-xs text-slate-500 font-medium hidden sm:inline">Source:</span>
          <select
            value={selectedSourceId}
            onChange={(e) => setSelectedSourceId(e.target.value === 'all' ? 'all' : Number(e.target.value))}
            className="w-full sm:w-64 px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-xs text-slate-800 font-medium focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100 shadow-subtle"
          >
            <option value="all">Fleet Composite (All Sources)</option>
            {sources.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.code})
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Hero row: WQI Gauge & AI Diagnostics Card */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        {/* WQI Circular Gauge */}
        <div className="lg:col-span-1">
          <WQIGauge
            score={activeReading?.wqi || 85}
            status={activeReading?.wqi_status || 'Good'}
            sourceName={selectedSourceObj ? selectedSourceObj.name : 'Fleet Composite Average'}
          />
        </div>

        {/* AI Contamination & Anomaly Detection Panel */}
        <div className="lg:col-span-2 rounded-2xl p-6 bg-white border border-slate-200 shadow-card flex flex-col justify-between">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center space-x-3 min-w-0">
              <div className={`p-2.5 rounded-xl border shrink-0 ${
                activeReading?.is_anomaly
                  ? 'bg-rose-50 text-rose-600 border-rose-200'
                  : 'bg-teal-50 text-teal-700 border-teal-200'
              }`}>
                <Cpu className="w-5 h-5" />
              </div>
              <div className="min-w-0">
                <h3 className="font-bold text-sm text-navy-900 flex flex-wrap items-center gap-2">
                  <span>AI Diagnostics & Threat Assessment</span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 border border-slate-200 whitespace-nowrap">
                    Isolation Forest
                  </span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Automated multidimensional outlier classification
                </p>
              </div>
            </div>

            {activeReading?.is_anomaly ? (
              <span className="shrink-0 whitespace-nowrap px-3 py-1 rounded-full text-xs font-bold bg-rose-50 text-rose-700 border border-rose-200 flex items-center space-x-1">
                <AlertTriangle className="w-3.5 h-3.5" />
                <span>ANOMALY FLAGGED</span>
              </span>
            ) : (
              <span className="shrink-0 whitespace-nowrap px-3 py-1 rounded-full text-xs font-semibold bg-teal-50 text-teal-800 border border-teal-200 flex items-center space-x-1">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>NORMAL EQUILIBRIUM</span>
              </span>
            )}
          </div>

          {/* AI Metrics Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 my-4">
            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <span className="text-[11px] text-slate-500 uppercase tracking-wider block font-semibold">Identified Signature</span>
              <span className="text-sm font-bold text-slate-800 block mt-1 truncate" title={activeReading?.contamination_type}>
                {activeReading?.contamination_type || 'Normal / Clean Water'}
              </span>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <span className="text-[11px] text-slate-500 uppercase tracking-wider block font-semibold">Contamination Risk</span>
              <div className="flex items-baseline space-x-2 mt-1">
                <span className={`text-xl font-extrabold font-mono ${
                  (activeReading?.contamination_risk || 0) > 60
                    ? 'text-rose-700'
                    : ((activeReading?.contamination_risk || 0) > 30 ? 'text-amber-700' : 'text-teal-700')
                }`}>
                  {activeReading?.contamination_risk?.toFixed(1) || '0.0'}%
                </span>
                <span className="text-[10px] text-slate-500 font-medium">Probability</span>
              </div>
            </div>

            <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80">
              <span className="text-[11px] text-slate-500 uppercase tracking-wider block font-semibold">Anomaly Index</span>
              <div className="flex items-baseline space-x-2 mt-1">
                <span className="text-xl font-extrabold font-mono text-slate-800">
                  {activeReading?.anomaly_score?.toFixed(3) || '0.000'}
                </span>
                <span className="text-[10px] text-slate-500 font-medium">Normalized</span>
              </div>
            </div>
          </div>

          {/* Simulation Scenario Indicator */}
          <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600">
            <div className="flex items-center space-x-2 min-w-0">
              <Activity className="w-4 h-4 text-teal-600 shrink-0" />
              <span>Active Hydraulic State:</span>
              <span className="font-bold text-slate-800 capitalize truncate">
                {activeReading?.scenario?.replace('_', ' ') || 'Normal'}
              </span>
            </div>
            <span className="text-[11px] text-slate-500 hidden sm:inline shrink-0">
              Continuous live stream
            </span>
          </div>
        </div>
      </div>

      {/* 6 Key Water Quality Parameter Metric Cards */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <MetricCard
          label="pH Level"
          value={activeReading?.ph || 7.2}
          unit="pH"
          safeMin={6.5}
          safeMax={8.5}
          icon={Droplet}
          subtext="Acid/Alkali Balance"
        />
        <MetricCard
          label="Turbidity"
          value={activeReading?.turbidity_ntu || 1.2}
          unit="NTU"
          safeMin={0.0}
          safeMax={5.0}
          icon={Wind}
          subtext="Suspended Particulates"
        />
        <MetricCard
          label="Dissolved Solids"
          value={activeReading?.tds_ppm || 240.0}
          unit="ppm"
          safeMin={0.0}
          safeMax={500.0}
          icon={Layers}
          subtext="Inorganic Minerals"
        />
        <MetricCard
          label="Dissolved O₂"
          value={activeReading?.dissolved_oxygen_mg_l || 7.8}
          unit="mg/L"
          safeMin={5.0}
          safeMax={14.0}
          icon={Activity}
          subtext="Bio-Oxygenation"
        />
        <MetricCard
          label="Temperature"
          value={activeReading?.temperature_c || 22.0}
          unit="°C"
          safeMin={15.0}
          safeMax={28.0}
          icon={Thermometer}
          subtext="Thermal Equilibrium"
        />
        <MetricCard
          label="Conductivity"
          value={activeReading?.conductivity_us_cm || 320.0}
          unit="µS/cm"
          safeMin={100.0}
          safeMax={800.0}
          icon={Zap}
          subtext="Ionic Concentration"
        />
      </div>

      {/* Bottom Section: Parameter Dynamics Chart & Live Stream Feed */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-5">
        <div className="lg:col-span-2">
          <ParameterChart
            data={trendData}
            title="Telemetry Dynamics"
            sourceName={selectedSourceObj?.name || 'Composite Fleet'}
          />
        </div>
        <div className="lg:col-span-1">
          <LiveStreamFeed />
        </div>
      </div>
    </div>
  );
};
