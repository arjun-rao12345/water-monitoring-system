import React from 'react';

interface WQIGaugeProps {
  score: number; // 0 - 100
  status: string;
  sourceName?: string;
}

export const WQIGauge: React.FC<WQIGaugeProps> = ({ score, status, sourceName }) => {
  const normalizedScore = Math.max(0, Math.min(100, Math.round(score)));

  // SVG circular progress calculation
  const radius = 70;
  const circumference = 2 * Math.PI * radius;
  // 240 degree gauge
  const strokeDashoffset = circumference - (normalizedScore / 100) * (circumference * 0.75);

  const getStatusColor = (s: string) => {
    switch (s) {
      case 'Excellent':
        return { 
          stroke: '#0f766e', // teal-700
          text: 'text-teal-700', 
          badge: 'bg-teal-50 text-teal-800 border-teal-200' 
        };
      case 'Good':
        return { 
          stroke: '#0284c7', // sky-600
          text: 'text-sky-700', 
          badge: 'bg-sky-50 text-sky-800 border-sky-200' 
        };
      case 'Fair':
        return { 
          stroke: '#d97706', // amber-600
          text: 'text-amber-700', 
          badge: 'bg-amber-50 text-amber-800 border-amber-200' 
        };
      case 'Poor':
        return { 
          stroke: '#ea580c', // orange-600
          text: 'text-orange-700', 
          badge: 'bg-orange-50 text-orange-800 border-orange-200' 
        };
      case 'Very Poor':
      default:
        return { 
          stroke: '#e11d48', // rose-600
          text: 'text-rose-700', 
          badge: 'bg-rose-50 text-rose-800 border-rose-200' 
        };
    }
  };

  const colors = getStatusColor(status);

  return (
    <div className="rounded-2xl p-5 bg-white border border-slate-200 shadow-card flex flex-col items-center justify-between relative">
      <div className="w-full flex justify-between items-center mb-2">
        <div>
          <h3 className="font-bold text-sm text-navy-900">Water Quality Index</h3>
          <p className="text-[11px] text-slate-500 truncate max-w-[180px]">{sourceName || 'Composite Fleet Score'}</p>
        </div>
        <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold border ${colors.badge}`}>
          {status}
        </span>
      </div>

      {/* Circular Meter */}
      <div className="relative w-40 h-40 flex items-center justify-center my-1">
        <svg className="w-full h-full transform -rotate-135" viewBox="0 0 180 180">
          {/* Background track */}
          <circle
            cx="90"
            cy="90"
            r={radius}
            stroke="#e2e8f0"
            strokeWidth="10"
            fill="transparent"
            strokeDasharray={circumference * 0.75}
            strokeLinecap="round"
          />
          {/* Animated score meter */}
          <circle
            cx="90"
            cy="90"
            r={radius}
            stroke={colors.stroke}
            strokeWidth="10"
            fill="transparent"
            strokeDasharray={circumference}
            strokeDashoffset={strokeDashoffset}
            strokeLinecap="round"
            className="transition-all duration-700 ease-out"
          />
        </svg>

        {/* Center score readout */}
        <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
          <span className={`text-4xl font-extrabold tracking-tight ${colors.text} font-mono`}>
            {normalizedScore}
          </span>
          <span className="text-[10px] text-slate-400 uppercase tracking-wider font-semibold mt-0.5">
            / 100 WQI
          </span>
        </div>
      </div>

      {/* Reference scale */}
      <div className="w-full grid grid-cols-5 gap-1 text-[9px] text-slate-500 text-center pt-3 border-t border-slate-100 font-medium">
        <div className="text-rose-700 font-semibold">0-24<br/>V.Poor</div>
        <div className="text-orange-700 font-semibold">25-49<br/>Poor</div>
        <div className="text-amber-700 font-semibold">50-69<br/>Fair</div>
        <div className="text-sky-700 font-semibold">70-84<br/>Good</div>
        <div className="text-teal-700 font-semibold">85-100<br/>Excel</div>
      </div>
    </div>
  );
};
