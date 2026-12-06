import React from 'react';
import { WaterSource, WaterReading } from '../../types';
import { 
  Droplet, 
  MapPin, 
  Power, 
  Edit3, 
  Trash2, 
  FlaskConical 
} from 'lucide-react';

interface SourceCardProps {
  source: WaterSource;
  reading?: WaterReading;
  onEdit: (source: WaterSource) => void;
  onDelete: (id: number) => void;
  onToggleActive: (id: number) => void;
  onSelectScenario: (source: WaterSource) => void;
  isSelected?: boolean;
  canManage?: boolean;
}

export const SourceCard: React.FC<SourceCardProps> = ({
  source,
  reading,
  onEdit,
  onDelete,
  onToggleActive,
  onSelectScenario,
  isSelected,
  canManage = true,
}) => {
  const getStatusBadge = (status: string) => {
    switch (status) {
      case 'active':
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-teal-50 text-teal-800 border border-teal-200">Safe Potable</span>;
      case 'warning':
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-amber-50 text-amber-800 border border-amber-200">Elevated Drift</span>;
      case 'contaminated':
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-rose-50 text-rose-800 border border-rose-200">Contaminated</span>;
      default:
        return <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-slate-100 text-slate-700 border border-slate-200">Standby</span>;
    }
  };

  return (
    <div className={`rounded-2xl p-5 bg-white border transition-all duration-200 flex flex-col justify-between shadow-card ${
      isSelected ? 'border-teal-600 ring-2 ring-teal-100 shadow-card-hover' : 'border-slate-200 hover:border-slate-300'
    } ${!source.is_active ? 'opacity-60' : ''}`}>
      {/* Top row */}
      <div>
        <div className="flex items-start justify-between gap-2 mb-3">
          <div className="flex items-center space-x-3 min-w-0">
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200 text-teal-700 shrink-0">
              <Droplet className="w-5 h-5 text-teal-600" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-sm text-navy-900 truncate">{source.name}</h3>
              <div className="flex items-center space-x-2 text-xs text-slate-500 font-medium min-w-0">
                <span className="font-mono text-slate-700 font-semibold shrink-0">{source.code}</span>
                <span className="shrink-0">•</span>
                <span className="capitalize truncate">{source.source_type.replace('_', ' ')}</span>
              </div>
            </div>
          </div>
          {getStatusBadge(source.status)}
        </div>

        {/* Location & Scenario Info */}
        <div className="space-y-2 my-3 text-xs text-slate-500">
          <div className="flex items-center space-x-1.5 truncate">
            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span className="truncate">{source.location}</span>
          </div>
          <div className="flex items-center justify-between gap-2 p-2 rounded-lg bg-slate-50 border border-slate-200/80">
            <span className="text-[11px] text-slate-500 font-medium shrink-0">Active State:</span>
            <span className="text-[11px] font-semibold text-slate-800 capitalize truncate">
              {source.simulation_mode?.replace('_', ' ') || 'Normal'}
            </span>
          </div>
        </div>

        {/* Real-time Readings Preview */}
        {reading ? (
          <div className="grid grid-cols-3 gap-2 p-2.5 rounded-xl bg-slate-50/70 border border-slate-200 text-center my-3">
            <div>
              <div className="text-[10px] text-slate-500 font-medium">pH</div>
              <div className="text-xs font-mono font-bold text-slate-800">{reading.ph}</div>
            </div>
            <div>
              <div className="text-[10px] text-slate-500 font-medium">Turbidity</div>
              <div className="text-xs font-mono font-bold text-slate-800">{reading.turbidity_ntu} <span className="text-[9px] font-normal">NTU</span></div>
            </div>
            <div>
              <div className="text-[10px] text-slate-500 font-medium">WQI Score</div>
              <div className={`text-xs font-mono font-bold ${
                reading.wqi >= 70 ? 'text-teal-700' : (reading.wqi >= 50 ? 'text-amber-700' : 'text-rose-700')
              }`}>
                {Math.round(reading.wqi)}
              </div>
            </div>
          </div>
        ) : (
          <div className="p-3 text-center text-xs text-slate-400 my-2">No sensor telemetry yet</div>
        )}
      </div>

      {/* Action buttons */}
      <div className="flex items-center justify-between pt-3 border-t border-slate-100 text-xs">
        {canManage ? (
          <>
            <div className="flex items-center space-x-1.5">
              <button
                onClick={() => onToggleActive(source.id)}
                className={`p-1.5 rounded-lg border transition cursor-pointer ${
                  source.is_active ? 'bg-teal-50 text-teal-800 border-teal-200 hover:bg-teal-100' : 'bg-slate-100 text-slate-500 border-slate-200 hover:bg-slate-200'
                }`}
                title={source.is_active ? 'Source Active (Click to Pause)' : 'Source Paused (Click to Resume)'}
              >
                <Power className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => onSelectScenario(source)}
                className="px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-slate-100 text-slate-700 border border-slate-200 font-medium transition flex items-center space-x-1 cursor-pointer"
                title="Inject Contamination Scenario"
              >
                <FlaskConical className="w-3.5 h-3.5 text-teal-600" />
                <span>Scenario</span>
              </button>
            </div>

            <div className="flex items-center space-x-1">
              <button
                onClick={() => onEdit(source)}
                className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition cursor-pointer"
                title="Edit Source Metadata"
              >
                <Edit3 className="w-3.5 h-3.5" />
              </button>
              <button
                onClick={() => onDelete(source.id)}
                className="p-1.5 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                title="Delete Source"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </>
        ) : (
          <div className="flex items-center justify-between w-full text-[11px] text-slate-400 font-medium">
            <span className="flex items-center space-x-1.5">
              <Power className="w-3.5 h-3.5 text-slate-300" />
              <span>{source.is_active ? 'Active Monitoring' : 'Standby'}</span>
            </span>
            <span className="italic">Read-only</span>
          </div>
        )}
      </div>
    </div>
  );
};
