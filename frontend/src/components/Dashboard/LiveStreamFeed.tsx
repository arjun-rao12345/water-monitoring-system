import React from 'react';
import { useLiveData } from '../../context/LiveDataContext';
import { Radio, AlertTriangle } from 'lucide-react';

export const LiveStreamFeed: React.FC = () => {
  const { sources, latestReadings } = useLiveData();

  const readingList = sources
    .map((s) => latestReadings[s.id])
    .filter(Boolean)
    .sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());

  return (
    <div className="rounded-2xl p-5 bg-white border border-slate-200 shadow-card flex flex-col h-full">
      <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-3">
        <div className="flex items-center space-x-2">
          <Radio className="w-4 h-4 text-teal-600" />
          <h3 className="font-bold text-sm text-navy-900">Simulated Sensor Feeds</h3>
        </div>
        <span className="text-[10px] font-semibold text-teal-700 bg-teal-50 px-2 py-0.5 rounded border border-teal-200">
          LIVE TELEMETRY
        </span>
      </div>

      <div className="space-y-2.5 overflow-y-auto max-h-72 pr-1">
        {readingList.length === 0 ? (
          <div className="text-center py-8 text-xs text-slate-400">
            Awaiting telemetry stream packets...
          </div>
        ) : (
          readingList.map((r) => {
            const isAbnormal = r.is_anomaly || r.wqi < 60;
            return (
              <div
                key={r.id}
                className={`p-3 rounded-xl border transition flex items-center justify-between gap-2 ${
                  isAbnormal
                    ? 'bg-rose-50/50 border-rose-200'
                    : 'bg-slate-50/70 border-slate-200/80 hover:border-slate-300'
                }`}
              >
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center space-x-2">
                    <span className="text-xs font-semibold text-slate-800 truncate">
                      {r.source_name || `Source #${r.source_id}`}
                    </span>
                    {r.is_anomaly ? (
                      <span className="flex items-center space-x-1 text-[9px] font-bold px-1.5 py-0.5 rounded bg-rose-100 text-rose-700 border border-rose-200">
                        <AlertTriangle className="w-2.5 h-2.5" />
                        <span>ANOMALY</span>
                      </span>
                    ) : (
                      <span className="text-[9px] font-semibold px-1.5 py-0.5 rounded bg-teal-50 text-teal-700 border border-teal-200">
                        NORMAL
                      </span>
                    )}
                  </div>
                  <div className="flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-slate-500 font-mono">
                    <span>pH {r.ph}</span>
                    <span>{r.turbidity_ntu} NTU</span>
                    <span>{r.tds_ppm} ppm</span>
                    <span>DO {r.dissolved_oxygen_mg_l} mg/L</span>
                  </div>
                </div>

                <div className="text-right shrink-0">
                  <div className="text-xs font-bold text-navy-900 font-mono">
                    WQI {Math.round(r.wqi)}
                  </div>
                  <div className="text-[10px] text-slate-400">
                    {new Date(r.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                  </div>
                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
};
