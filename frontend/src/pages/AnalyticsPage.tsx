import React, { useState, useEffect } from 'react';
import { analyticsService } from '../services/api';
import { AnalyticsOverview, ContaminationBreakdownItem, CorrelationData } from '../types';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  Cell 
} from 'recharts';
import { 
  LineChart as LineChartIcon, 
  PieChart as PieChartIcon, 
  Grid, 
  ShieldAlert, 
  TrendingUp, 
  Activity 
} from 'lucide-react';

export const AnalyticsPage: React.FC = () => {
  const [overview, setOverview] = useState<AnalyticsOverview | null>(null);
  const [breakdown, setBreakdown] = useState<ContaminationBreakdownItem[]>([]);
  const [correlation, setCorrelation] = useState<CorrelationData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const [ov, bd, cr] = await Promise.all([
          analyticsService.getOverview(),
          analyticsService.getContaminationBreakdown(),
          analyticsService.getCorrelation(),
        ]);
        setOverview(ov);
        setBreakdown(bd);
        setCorrelation(cr);
      } catch (err) {
        console.error('Failed to load analytics', err);
      } finally {
        setIsLoading(false);
      }
    };
    fetchData();
  }, []);

  const COLORS = ['#0f766e', '#0284c7', '#e11d48', '#d97706', '#7c3aed', '#059669'];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-navy-900 tracking-tight">
          AI Analytics & Trend Intelligence
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Multivariate chemical correlations, failure mode distributions and longitudinal telemetry
        </p>
      </div>

      {/* KPI Overview Cards */}
      {overview && (
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="rounded-2xl p-5 bg-white border border-slate-200 shadow-card">
            <span className="text-xs font-semibold text-slate-500 block mb-1">System Average WQI</span>
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="text-3xl font-bold text-teal-700 font-mono">{overview.wqi_avg}</span>
              <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-teal-50 text-teal-800 border border-teal-200">
                {overview.wqi_status}
              </span>
            </div>
            <span className="text-[11px] text-slate-400 mt-2 block">Weighted arithmetic aggregate</span>
          </div>

          <div className="rounded-2xl p-5 bg-white border border-slate-200 shadow-card">
            <span className="text-xs font-semibold text-slate-500 block mb-1">AI Anomaly Rate</span>
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className={`text-3xl font-bold font-mono ${
                overview.anomaly_rate_percent > 20 ? 'text-rose-600' : 'text-teal-700'
              }`}>
                {overview.anomaly_rate_percent}%
              </span>
              <span className="text-xs text-slate-500">of 24h readings</span>
            </div>
            <span className="text-[11px] text-slate-400 mt-2 block">Isolation Forest detections</span>
          </div>

          <div className="rounded-2xl p-5 bg-white border border-slate-200 shadow-card">
            <span className="text-xs font-semibold text-slate-500 block mb-1">Fleet Compliance</span>
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="text-3xl font-bold text-navy-900 font-mono">
                {overview.healthy_sources} / {overview.total_sources}
              </span>
              <span className="text-xs text-teal-700 font-semibold">Potable</span>
            </div>
            <span className="text-[11px] text-slate-400 mt-2 block">
              {overview.warning_sources} warning, {overview.contaminated_sources} contaminated
            </span>
          </div>

          <div className="rounded-2xl p-5 bg-white border border-slate-200 shadow-card">
            <span className="text-xs font-semibold text-slate-500 block mb-1">24h Alert Triggers</span>
            <div className="flex flex-wrap items-baseline gap-x-2 gap-y-1">
              <span className="text-3xl font-bold text-amber-700 font-mono">
                {overview.total_alerts_24h}
              </span>
              <span className="text-xs text-slate-500">Incidents</span>
            </div>
            <span className="text-[11px] text-slate-400 mt-2 block">Threshold breaches & AI flags</span>
          </div>
        </div>
      )}

      {/* Contamination Breakdown Bar Chart */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <div className="rounded-2xl p-5 bg-white border border-slate-200 shadow-card">
          <div className="flex items-center space-x-2 mb-4">
            <PieChartIcon className="w-4 h-4 text-teal-700" />
            <h3 className="font-bold text-sm text-navy-900">
              Contamination Signatures Distribution
            </h3>
          </div>
          <div className="h-64">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={breakdown} layout="vertical" margin={{ left: 40, right: 20, top: 10, bottom: 0 }}>
                <XAxis type="number" stroke="#94a3b8" fontSize={10} />
                <YAxis dataKey="name" type="category" stroke="#475569" fontSize={10} width={130} tickLine={false} />
                <Tooltip
                  contentStyle={{ backgroundColor: '#ffffff', borderColor: '#e2e8f0', borderRadius: '0.75rem', fontSize: '11px', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)' }}
                  formatter={(val: any, name: any, item: any) => [`${val} samples (${item.payload.percentage}%)`, 'Count']}
                />
                <Bar dataKey="count" radius={[0, 6, 6, 0]}>
                  {breakdown.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Parameter Comparison Table */}
        <div className="rounded-2xl p-5 bg-white border border-slate-200 shadow-card flex flex-col justify-between">
          <div className="flex items-center space-x-2 mb-3">
            <Activity className="w-4 h-4 text-teal-700" />
            <h3 className="font-bold text-sm text-navy-900">
              Parameter Bounds & Empirical Fleet Ranges
            </h3>
          </div>
          {overview && (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="text-[10px] uppercase font-bold text-slate-500 border-b border-slate-200">
                  <tr>
                    <th className="pb-2">Parameter</th>
                    <th className="pb-2">Current</th>
                    <th className="pb-2">24h Avg</th>
                    <th className="pb-2">Min - Max</th>
                    <th className="pb-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-mono text-slate-700">
                  {Object.entries(overview.parameters).map(([key, p]) => (
                    <tr key={key} className="hover:bg-slate-50">
                      <td className="py-2.5 font-sans font-medium text-slate-800 capitalize">
                        {key === 'do' ? 'Dissolved O₂' : key}
                      </td>
                      <td className="py-2.5 font-bold text-teal-800">{p.current} {p.unit}</td>
                      <td className="py-2.5 text-slate-500">{p.avg}</td>
                      <td className="py-2.5 text-slate-500">{p.min} - {p.max}</td>
                      <td className="py-2.5 font-sans">
                        <span className={`px-2 py-0.5 rounded text-[10px] font-semibold ${
                          p.status === 'Normal' ? 'bg-teal-50 text-teal-800 border border-teal-200' : 'bg-rose-50 text-rose-800 border border-rose-200'
                        }`}>
                          {p.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {/* Parameter Pearson Correlation Matrix */}
      {correlation && correlation.columns.length > 0 && (
        <div className="rounded-2xl p-5 bg-white border border-slate-200 shadow-card">
          <div className="flex items-center space-x-2 mb-2">
            <Grid className="w-4 h-4 text-teal-700" />
            <h3 className="font-bold text-sm text-navy-900">
              Water Parameter Pearson Correlation Heatmap
            </h3>
          </div>
          <p className="text-xs text-slate-500 mb-4">
            Inter-parameter statistical coupling: e.g. Turbidity vs TDS correlation during pipe corrosion, and DO vs TDS inverse coupling during organic sewage decay.
          </p>

          <div className="overflow-x-auto">
            <table className="w-full text-center text-xs border border-slate-200">
              <thead className="bg-slate-50 font-bold text-slate-600">
                <tr>
                  <th className="p-2 border border-slate-200 text-left">Param</th>
                  {correlation.columns.map((col) => (
                    <th key={col} className="p-2 border border-slate-200">{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {correlation.columns.map((rowName, rIdx) => (
                  <tr key={rowName}>
                    <td className="p-2 border border-slate-200 font-semibold text-navy-900 text-left bg-slate-50/80">
                      {rowName}
                    </td>
                    {correlation.matrix[rIdx].map((val, cIdx) => {
                      // Color cell based on correlation strength
                      const isSelf = rIdx === cIdx;
                      let bg = 'bg-white';
                      let textColor = 'text-slate-600';
                      if (!isSelf) {
                        if (val >= 0.5) {
                          bg = 'bg-teal-100 text-teal-900 font-bold';
                        } else if (val <= -0.5) {
                          bg = 'bg-rose-100 text-rose-900 font-bold';
                        } else if (val > 0.2) {
                          bg = 'bg-teal-50 text-teal-800';
                        } else if (val < -0.2) {
                          bg = 'bg-rose-50 text-rose-800';
                        }
                      }
                      return (
                        <td key={cIdx} className={`p-2 border border-slate-200 font-mono text-[11px] ${bg} ${textColor}`}>
                          {val.toFixed(2)}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};
