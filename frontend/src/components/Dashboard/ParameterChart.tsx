import React, { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
  ReferenceLine,
} from 'recharts';
import { TrendPoint } from '../../types';

interface ParameterChartProps {
  data: TrendPoint[];
  title?: string;
  sourceName?: string;
}

type ParameterKey = 'wqi' | 'ph' | 'turbidity' | 'tds' | 'do' | 'temperature' | 'conductivity';

interface ParamConfig {
  label: string;
  unit: string;
  color: string;
  safeMin: number;
  safeMax: number;
}

const PARAM_CONFIGS: Record<ParameterKey, ParamConfig> = {
  wqi: { label: 'Water Quality Index', unit: 'WQI', color: '#0d9488', safeMin: 70, safeMax: 100 },
  ph: { label: 'pH Level', unit: 'pH', color: '#6366f1', safeMin: 6.5, safeMax: 8.5 },
  turbidity: { label: 'Turbidity', unit: 'NTU', color: '#d97706', safeMin: 0, safeMax: 5.0 },
  tds: { label: 'Total Dissolved Solids', unit: 'ppm', color: '#2563eb', safeMin: 0, safeMax: 500 },
  do: { label: 'Dissolved Oxygen', unit: 'mg/L', color: '#059669', safeMin: 5.0, safeMax: 14.0 },
  temperature: { label: 'Temperature', unit: '°C', color: '#e11d48', safeMin: 15.0, safeMax: 28.0 },
  conductivity: { label: 'Conductivity', unit: 'µS/cm', color: '#0284c7', safeMin: 100, safeMax: 800 },
};

export const ParameterChart: React.FC<ParameterChartProps> = ({
  data,
  title = 'Real-time Parameter Dynamics',
  sourceName,
}) => {
  const [selectedParam, setSelectedParam] = useState<ParameterKey>('wqi');

  const config = PARAM_CONFIGS[selectedParam];

  const CustomTooltip = ({ active, payload, label }: any) => {
    if (active && payload && payload.length) {
      const pData = payload[0].payload;
      return (
        <div className="rounded-xl bg-white border border-slate-200 p-3 shadow-card text-xs space-y-1">
          <div className="text-slate-500 font-mono text-[11px]">{label}</div>
          <div className="font-bold text-sm" style={{ color: config.color }}>
            {config.label}: {payload[0].value} {config.unit}
          </div>
          {pData.is_anomaly && (
            <div className="text-rose-600 font-bold uppercase tracking-wider text-[10px]">
              ⚠️ Anomaly Flagged ({pData.contamination_risk}% risk)
            </div>
          )}
          <div className="text-[11px] text-slate-500">
            Scenario: <span className="text-slate-800 capitalize font-medium">{pData.scenario?.replace('_', ' ')}</span>
          </div>
        </div>
      );
    }
    return null;
  };

  return (
    <div className="rounded-2xl p-5 bg-white border border-slate-200 shadow-card flex flex-col justify-between">
      {/* Header and Parameter Selector Tabs */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 mb-4">
        <div>
          <h3 className="font-bold text-base text-navy-900 flex flex-wrap items-center gap-2">
            <span>{title}</span>
            {sourceName && (
              <span className="text-xs px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 font-medium border border-slate-200">
                {sourceName}
              </span>
            )}
          </h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Continuous simulation time series • Normal Safe Limit: {config.safeMin}–{config.safeMax} {config.unit}
          </p>
        </div>

        {/* Tab Pills */}
        <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200">
          {(Object.keys(PARAM_CONFIGS) as ParameterKey[]).map((key) => {
            const isSelected = selectedParam === key;
            return (
              <button
                key={key}
                onClick={() => setSelectedParam(key)}
                className={`px-2.5 py-1 text-xs font-semibold rounded-lg transition cursor-pointer ${
                  isSelected
                    ? 'bg-white text-navy-900 shadow-sm border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {key.toUpperCase()}
              </button>
            );
          })}
        </div>
      </div>

      {/* Recharts Area Chart */}
      <div className="w-full h-72 sm:h-80">
        <ResponsiveContainer width="100%" height="100%">
          <AreaChart data={data} margin={{ top: 10, right: 10, left: -20, bottom: 0 }}>
            <defs>
              <linearGradient id={`gradient-${selectedParam}`} x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor={config.color} stopOpacity={0.2} />
                <stop offset="95%" stopColor={config.color} stopOpacity={0.0} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" vertical={false} />
            <XAxis
              dataKey="timestamp"
              stroke="#94a3b8"
              fontSize={10}
              tickLine={false}
              axisLine={{ stroke: '#e2e8f0' }}
            />
            <YAxis
              stroke="#94a3b8"
              fontSize={10}
              tickLine={false}
              axisLine={{ stroke: '#e2e8f0' }}
              domain={['auto', 'auto']}
            />
            <Tooltip content={<CustomTooltip />} />
            {/* Regulatory Threshold Reference Lines */}
            {config.safeMax && (
              <ReferenceLine
                y={config.safeMax}
                stroke="#e11d48"
                strokeDasharray="4 4"
                label={{ value: `Max ${config.safeMax}`, fill: '#e11d48', fontSize: 10, position: 'insideTopRight' }}
              />
            )}
            {config.safeMin > 0 && (
              <ReferenceLine
                y={config.safeMin}
                stroke="#059669"
                strokeDasharray="4 4"
                label={{ value: `Min ${config.safeMin}`, fill: '#059669', fontSize: 10, position: 'insideBottomRight' }}
              />
            )}
            <Area
              type="monotone"
              dataKey={selectedParam}
              stroke={config.color}
              strokeWidth={2}
              fillOpacity={1}
              fill={`url(#gradient-${selectedParam})`}
              dot={false}
              activeDot={{ r: 5, fill: config.color, stroke: '#ffffff', strokeWidth: 2 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
};
