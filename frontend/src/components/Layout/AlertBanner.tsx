import React from 'react';
import { useLiveData } from '../../context/LiveDataContext';
import { AlertTriangle, CheckCircle2, ChevronRight } from 'lucide-react';

interface AlertBannerProps {
  onViewAlerts: () => void;
}

export const AlertBanner: React.FC<AlertBannerProps> = ({ onViewAlerts }) => {
  const { recentAlerts, acknowledgeAlert } = useLiveData();

  const criticalAlert = recentAlerts.find(
    (a) => (a.severity === 'CRITICAL' || a.severity === 'HIGH') && a.status === 'NEW'
  );

  if (!criticalAlert) return null;

  return (
    <div className="shrink-0 bg-rose-50 border-b border-rose-200 text-rose-900 px-4 py-2.5 flex items-center justify-between gap-3 text-xs sm:text-sm">
      <div className="flex items-center space-x-3 overflow-hidden">
        <div className="p-1 rounded-md bg-rose-600 text-white shrink-0">
          <AlertTriangle className="w-4 h-4" />
        </div>
        <div className="truncate">
          <span className="font-bold text-rose-700 uppercase tracking-wider mr-2 text-[11px] bg-rose-100 px-1.5 py-0.5 rounded border border-rose-200">
            {criticalAlert.severity}
          </span>
          <span className="font-semibold text-slate-900 mr-2">
            {criticalAlert.source_name || `Source #${criticalAlert.source_id}`}:
          </span>
          <span className="text-slate-700">
            {criticalAlert.message}
          </span>
        </div>
      </div>

      <div className="flex items-center space-x-2 shrink-0 ml-4">
        <button
          onClick={() => acknowledgeAlert(criticalAlert.id)}
          className="px-2.5 py-1 rounded-lg bg-rose-600 hover:bg-rose-700 text-white font-medium text-xs shadow-sm transition flex items-center space-x-1 cursor-pointer"
        >
          <CheckCircle2 className="w-3.5 h-3.5" />
          <span className="hidden sm:inline">Acknowledge</span>
        </button>
        <button
          onClick={onViewAlerts}
          className="px-2.5 py-1 rounded-lg bg-white hover:bg-slate-50 text-slate-700 font-medium text-xs border border-slate-300 transition flex items-center space-x-1 cursor-pointer"
        >
          <span>View All</span>
          <ChevronRight className="w-3.5 h-3.5 text-slate-400" />
        </button>
      </div>
    </div>
  );
};
