import React from 'react';
import { LucideIcon } from 'lucide-react';

interface MetricCardProps {
  label: string;
  value: number;
  unit: string;
  safeMin: number;
  safeMax: number;
  icon: LucideIcon;
  subtext?: string;
}

export const MetricCard: React.FC<MetricCardProps> = ({
  label,
  value,
  unit,
  safeMin,
  safeMax,
  icon: Icon,
  subtext
}) => {
  const isTooLow = value < safeMin;
  const isTooHigh = value > safeMax;
  const isOutOfRange = isTooLow || isTooHigh;

  let status: 'normal' | 'warning' | 'critical' = 'normal';
  if (isOutOfRange) {
    if (value < safeMin * 0.85 || value > safeMax * 1.3) {
      status = 'critical';
    } else {
      status = 'warning';
    }
  }

  const getStyle = () => {
    switch (status) {
      case 'critical':
        return {
          cardBorder: 'border-rose-200 bg-white',
          badge: 'bg-rose-50 text-rose-700 border-rose-200',
          iconBg: 'bg-rose-50 text-rose-600',
          valueColor: 'text-rose-700',
        };
      case 'warning':
        return {
          cardBorder: 'border-amber-200 bg-white',
          badge: 'bg-amber-50 text-amber-800 border-amber-200',
          iconBg: 'bg-amber-50 text-amber-600',
          valueColor: 'text-amber-800',
        };
      case 'normal':
      default:
        return {
          cardBorder: 'border-slate-200 bg-white hover:border-slate-300',
          badge: 'bg-teal-50 text-teal-800 border-teal-200',
          iconBg: 'bg-slate-100 text-slate-700',
          valueColor: 'text-navy-900',
        };
    }
  };

  const style = getStyle();

  return (
    <div className={`rounded-2xl p-4 ${style.cardBorder} border shadow-card transition-all duration-200 flex flex-col justify-between`}>
      <div className="flex items-start justify-between gap-1.5 mb-2.5">
        <div className="flex items-center space-x-2.5 min-w-0">
          <div className={`p-2 rounded-xl shrink-0 ${style.iconBg}`}>
            <Icon className="w-4 h-4" />
          </div>
          <div className="min-w-0">
            <h4 className="text-xs font-semibold text-slate-700 truncate">{label}</h4>
            <span className="text-[10px] text-slate-500 font-medium block truncate">
              Safe: {safeMin}–{safeMax} {unit}
            </span>
          </div>
        </div>
        <span className={`shrink-0 px-2 py-0.5 text-[9px] uppercase font-bold tracking-wider rounded border ${style.badge}`}>
          {status}
        </span>
      </div>

      <div className="flex flex-wrap items-baseline gap-x-1.5 gap-y-0.5 my-1">
        <span className={`text-2xl sm:text-3xl font-extrabold tracking-tight font-mono ${style.valueColor}`}>
          {typeof value === 'number' ? value.toFixed(1) : value}
        </span>
        <span className="text-xs font-semibold text-slate-500">{unit}</span>
      </div>

      {subtext && (
        <div className="text-[11px] text-slate-500 mt-2 pt-2 border-t border-slate-100 truncate">
          {subtext}
        </div>
      )}
    </div>
  );
};
