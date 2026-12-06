import React, { useState } from 'react';
import { useLiveData } from '../context/LiveDataContext';
import { useAuth } from '../context/AuthContext';
import { sourceService } from '../services/api';
import { WaterSource } from '../types';
import { SourceCard } from '../components/Sources/SourceCard';
import { SourceModal } from '../components/Sources/SourceModal';
import { 
  Plus, 
  Search, 
  FlaskConical, 
  X 
} from 'lucide-react';

export const SourcesPage: React.FC<{ onNavigateSimulation?: () => void }> = ({ onNavigateSimulation }) => {
  const { canManage, isAuditor } = useAuth();
  const { sources, latestReadings, refreshSources } = useLiveData();
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editingSource, setEditingSource] = useState<WaterSource | null>(null);
  const [typeFilter, setTypeFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [searchTerm, setSearchTerm] = useState<string>('');

  const [scenarioTargetSource, setScenarioTargetSource] = useState<WaterSource | null>(null);
  const [selectedScenario, setSelectedScenario] = useState<string>('normal');
  const [isInjecting, setIsInjecting] = useState<boolean>(false);

  const filteredSources = sources.filter((s) => {
    if (typeFilter !== 'ALL' && s.source_type !== typeFilter) return false;
    if (statusFilter !== 'ALL' && s.status !== statusFilter) return false;
    if (searchTerm) {
      const term = searchTerm.toLowerCase();
      if (!s.name.toLowerCase().includes(term) && !s.code.toLowerCase().includes(term) && !s.location.toLowerCase().includes(term)) {
        return false;
      }
    }
    return true;
  });

  const handleSaveSource = async (data: Partial<WaterSource>) => {
    if (editingSource) {
      await sourceService.update(editingSource.id, data);
    } else {
      await sourceService.create(data);
    }
    await refreshSources();
  };

  const handleDeleteSource = async (id: number) => {
    if (window.confirm('Are you sure you want to remove this monitored water source?')) {
      await sourceService.delete(id);
      await refreshSources();
    }
  };

  const handleToggleActive = async (id: number) => {
    await sourceService.toggleActive(id);
    await refreshSources();
  };

  const handleInjectQuickScenario = async () => {
    if (!scenarioTargetSource) return;
    try {
      setIsInjecting(true);
      await sourceService.setScenario(scenarioTargetSource.id, selectedScenario, 25);
      await refreshSources();
      setScenarioTargetSource(null);
    } catch (err) {
      console.error('Failed to set scenario', err);
    } finally {
      setIsInjecting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-navy-900 tracking-tight">
            Monitored Water Fleet
          </h1>
          <p className="text-xs sm:text-sm text-slate-500">
            {isAuditor
              ? 'Read-only register of hydraulic parameters, aquifers, reservoirs and telemetry nodes'
              : 'Configure hydraulic parameters, aquifers, reservoirs and simulated telemetry nodes'}
          </p>
        </div>

        {canManage && (
          <button
            onClick={() => {
              setEditingSource(null);
              setIsModalOpen(true);
            }}
            className="px-4 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-850 text-white text-xs font-semibold shadow-sm transition flex items-center space-x-2 cursor-pointer"
          >
            <Plus className="w-4 h-4 text-teal-300" />
            <span>Add Water Source</span>
          </button>
        )}
      </div>

      {/* Filters and search bar */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-card flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
        {/* Search */}
        <div className="relative w-full md:w-72">
          <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-3" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search by name, code or zone..."
            className="w-full pl-9 pr-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
          />
        </div>

        {/* Dropdowns */}
        <div className="flex flex-wrap items-center gap-2.5 w-full md:w-auto">
          <div className="flex items-center space-x-1.5">
            <span className="text-slate-500 font-medium">Type:</span>
            <select
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 font-medium focus:outline-none focus:border-teal-600 cursor-pointer shadow-subtle"
            >
              <option value="ALL">All Categories</option>
              <option value="borewell">Borewell Aquifer</option>
              <option value="public_tap">Public Tap</option>
              <option value="water_tank">Elevated Storage Tank</option>
              <option value="river_intake">River Raw Intake</option>
              <option value="ro_plant">RO Treatment Facility</option>
              <option value="distribution_reservoir">Distribution Reservoir</option>
            </select>
          </div>

          <div className="flex items-center space-x-1.5">
            <span className="text-slate-500 font-medium">Status:</span>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 font-medium focus:outline-none focus:border-teal-600 cursor-pointer shadow-subtle"
            >
              <option value="ALL">All Statuses</option>
              <option value="active">Safe Potable</option>
              <option value="warning">Warning Drift</option>
              <option value="contaminated">Contaminated</option>
            </select>
          </div>
        </div>
      </div>

      {/* Sources Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        {filteredSources.length === 0 ? (
          <div className="col-span-full py-16 text-center text-slate-400 text-xs">
            No water sources found matching your filters.
          </div>
        ) : (
          filteredSources.map((source) => (
            <SourceCard
              key={source.id}
              source={source}
              reading={latestReadings[source.id]}
              canManage={canManage}
              onEdit={(s) => {
                setEditingSource(s);
                setIsModalOpen(true);
              }}
              onDelete={handleDeleteSource}
              onToggleActive={handleToggleActive}
              onSelectScenario={(s) => {
                setScenarioTargetSource(s);
                setSelectedScenario(s.simulation_mode || 'normal');
              }}
            />
          ))
        )}
      </div>

      {/* Source Modal (Add/Edit) */}
      <SourceModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        onSave={handleSaveSource}
        initialData={editingSource}
      />

      {/* Quick Scenario Injector Modal */}
      {scenarioTargetSource && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="w-full max-w-md max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-slate-200 p-6 shadow-2xl relative">
            <button
              onClick={() => setScenarioTargetSource(null)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center space-x-3 mb-4">
              <div className="p-2.5 rounded-xl bg-slate-100 text-teal-700 border border-slate-200">
                <FlaskConical className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-bold text-sm text-navy-900">
                  Inject State: {scenarioTargetSource.name}
                </h3>
                <p className="text-xs text-slate-500">
                  Node Code: {scenarioTargetSource.code}
                </p>
              </div>
            </div>

            <div className="space-y-3 mb-5 text-xs">
              <label className="block text-xs font-semibold text-slate-700">
                Target Hydraulic Scenario:
              </label>
              <select
                value={selectedScenario}
                onChange={(e) => setSelectedScenario(e.target.value)}
                className="w-full p-2.5 rounded-xl bg-white border border-slate-300 text-slate-800 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100 font-medium"
              >
                <option value="normal">Normal / Clean Drinking Water</option>
                <option value="warning">Warning / Elevated Particulate Drift</option>
                <option value="industrial_discharge">Industrial Acidic & Metal Effluent (Critical)</option>
                <option value="agricultural_runoff">Agricultural Nitrate Fertilizer Runoff (High)</option>
                <option value="sewage_leak">Municipal Sewage Infiltration & Hypoxia (Critical)</option>
                <option value="pipe_corrosion">Distribution Pipe Corrosion & Iron Rust</option>
                <option value="acidification">Watershed Atmospheric Acidification</option>
              </select>
            </div>

            <div className="flex justify-end space-x-2">
              <button
                onClick={() => setScenarioTargetSource(null)}
                className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleInjectQuickScenario}
                disabled={isInjecting}
                className="px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-850 text-white text-xs font-semibold cursor-pointer shadow-sm"
              >
                {isInjecting ? 'Injecting...' : 'Apply Scenario'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
