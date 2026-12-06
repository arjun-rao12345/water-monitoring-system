import React, { useState, useEffect } from 'react';
import { WaterSource } from '../../types';
import { X, Layers, Save } from 'lucide-react';

interface SourceModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: Partial<WaterSource>) => Promise<void>;
  initialData?: WaterSource | null;
}

export const SourceModal: React.FC<SourceModalProps> = ({
  isOpen,
  onClose,
  onSave,
  initialData,
}) => {
  const [formData, setFormData] = useState({
    name: '',
    code: '',
    source_type: 'borewell',
    location: '',
    capacity_liters: 50000,
    simulation_mode: 'normal',
    latitude: 28.6139,
    longitude: 77.2090,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialData) {
      setFormData({
        name: initialData.name,
        code: initialData.code,
        source_type: initialData.source_type,
        location: initialData.location,
        capacity_liters: initialData.capacity_liters || 50000,
        simulation_mode: initialData.simulation_mode || 'normal',
        latitude: initialData.latitude || 28.6139,
        longitude: initialData.longitude || 77.2090,
      });
    } else {
      const randomSuffix = Math.floor(10 + Math.random() * 90);
      setFormData({
        name: '',
        code: `AQ-SRC-${randomSuffix}`,
        source_type: 'borewell',
        location: '',
        capacity_liters: 50000,
        simulation_mode: 'normal',
        latitude: 28.6139,
        longitude: 77.2090,
      });
    }
    setError('');
  }, [initialData, isOpen]);

  if (!isOpen) return null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name.trim() || !formData.code.trim() || !formData.location.trim()) {
      setError('Please complete all required fields.');
      return;
    }

    try {
      setIsSubmitting(true);
      setError('');
      await onSave(formData as any);
      onClose();
    } catch (err: any) {
      setError(err?.response?.data?.detail || 'Failed to save water source');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-150">
      <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-slate-200 shadow-2xl p-6 relative">
        <button
          onClick={onClose}
          className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
        >
          <X className="w-5 h-5" />
        </button>

        <div className="flex items-center space-x-3 mb-5">
          <div className="p-2.5 rounded-xl bg-slate-100 text-teal-700 border border-slate-200">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-navy-900">
              {initialData ? 'Edit Water Source' : 'Add Simulated Water Source'}
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Configure parameters for continuous hydraulic simulation
            </p>
          </div>
        </div>

        {error && (
          <div className="p-3 mb-4 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 text-xs font-medium">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Source Name *
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="e.g. Sector 9 Municipal Borewell"
              className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100 transition"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Unique Source Code *
              </label>
              <input
                type="text"
                value={formData.code}
                onChange={(e) => setFormData({ ...formData, code: e.target.value.toUpperCase() })}
                placeholder="BW-09-NORTH"
                className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 font-mono focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100 transition"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Source Category *
              </label>
              <select
                value={formData.source_type}
                onChange={(e) => setFormData({ ...formData, source_type: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100 transition"
              >
                <option value="borewell">Borewell Aquifer</option>
                <option value="public_tap">Public Tap / Hydrant</option>
                <option value="water_tank">Elevated Storage Tank</option>
                <option value="river_intake">River Raw Intake Station</option>
                <option value="ro_plant">RO Treatment Facility</option>
                <option value="distribution_reservoir">Distribution Reservoir</option>
              </select>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1">
              Physical Location / Zone *
            </label>
            <input
              type="text"
              value={formData.location}
              onChange={(e) => setFormData({ ...formData, location: e.target.value })}
              placeholder="e.g. North Suburb Aquifer Zone, Sector 14"
              className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100 transition"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Capacity (Liters)
              </label>
              <input
                type="number"
                value={formData.capacity_liters}
                onChange={(e) => setFormData({ ...formData, capacity_liters: Number(e.target.value) })}
                className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100 transition"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1">
                Default Hydraulic Profile
              </label>
              <select
                value={formData.simulation_mode}
                onChange={(e) => setFormData({ ...formData, simulation_mode: e.target.value })}
                className="w-full px-3.5 py-2 rounded-xl bg-white border border-slate-300 text-sm text-slate-900 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100 transition"
              >
                <option value="normal">Normal / Clean Drinking Water</option>
                <option value="warning">Warning / Elevated Minerals</option>
                <option value="industrial_discharge">Industrial Chemical Discharge</option>
                <option value="agricultural_runoff">Agricultural Nitrate Runoff</option>
                <option value="sewage_leak">Sewage Infiltration</option>
                <option value="pipe_corrosion">Distribution Pipe Corrosion</option>
                <option value="acidification">Watershed Acidification</option>
              </select>
            </div>
          </div>

          <div className="flex justify-end space-x-2.5 pt-4 border-t border-slate-100">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="px-5 py-2 rounded-xl bg-navy-900 hover:bg-navy-850 text-white text-xs font-semibold shadow-sm transition flex items-center space-x-2 disabled:opacity-50 cursor-pointer"
            >
              <Save className="w-4 h-4 text-teal-300" />
              <span>{isSubmitting ? 'Saving...' : 'Save Source'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
