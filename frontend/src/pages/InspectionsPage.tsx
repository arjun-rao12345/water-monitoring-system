import React, { useState, useEffect } from 'react';
import { useLiveData } from '../context/LiveDataContext';
import { inspectionService } from '../services/api';
import { InspectionRecord } from '../types';
import { 
  ClipboardList, 
  Plus, 
  Pencil, 
  Trash2, 
  X, 
  CheckCircle2, 
  Clock, 
  AlertCircle 
} from 'lucide-react';

const STATUSES: InspectionRecord['status'][] = ['OPEN', 'IN_PROGRESS', 'RESOLVED'];

export const InspectionsPage: React.FC = () => {
  const { sources } = useLiveData();
  const [inspections, setInspections] = useState<InspectionRecord[]>([]);
  const [sourceFilter, setSourceFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [editing, setEditing] = useState<InspectionRecord | null>(null);

  // Form state
  const [formSourceId, setFormSourceId] = useState<number | ''>('');
  const [formTitle, setFormTitle] = useState<string>('');
  const [formNotes, setFormNotes] = useState<string>('');
  const [formStatus, setFormStatus] = useState<InspectionRecord['status']>('OPEN');
  const [isSaving, setIsSaving] = useState<boolean>(false);

  const fetchInspections = async () => {
    try {
      const data = await inspectionService.list({
        source_id: sourceFilter === 'ALL' ? undefined : Number(sourceFilter),
        limit: 100,
      });
      setInspections(data);
    } catch (err) {
      console.error('Failed to load inspections', err);
    }
  };

  useEffect(() => {
    fetchInspections();
  }, [sourceFilter]);

  useEffect(() => {
    if (sources.length > 0 && formSourceId === '') {
      setFormSourceId(sources[0].id);
    }
  }, [sources, formSourceId]);

  const openCreate = () => {
    setEditing(null);
    setFormSourceId(sources[0]?.id ?? '');
    setFormTitle('');
    setFormNotes('');
    setFormStatus('OPEN');
    setIsModalOpen(true);
  };

  const openEdit = (record: InspectionRecord) => {
    setEditing(record);
    setFormSourceId(record.source_id);
    setFormTitle(record.title);
    setFormNotes(record.notes);
    setFormStatus(record.status);
    setIsModalOpen(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formSourceId || !formTitle.trim() || !formNotes.trim()) return;
    try {
      setIsSaving(true);
      if (editing) {
        await inspectionService.update(editing.id, {
          title: formTitle.trim(),
          notes: formNotes.trim(),
          status: formStatus,
        });
      } else {
        await inspectionService.create({
          source_id: Number(formSourceId),
          title: formTitle.trim(),
          notes: formNotes.trim(),
          status: formStatus,
        });
      }
      setIsModalOpen(false);
      await fetchInspections();
    } catch (err) {
      console.error('Failed to save inspection', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleDelete = async (record: InspectionRecord) => {
    if (window.confirm(`Delete inspection "${record.title}"?`)) {
      await inspectionService.remove(record.id);
      await fetchInspections();
    }
  };

  const handleStatusChange = async (record: InspectionRecord, status: InspectionRecord['status']) => {
    await inspectionService.update(record.id, { status });
    await fetchInspections();
  };

  const visible = inspections.filter((i) => statusFilter === 'ALL' || i.status === statusFilter);

  const statusBadge = (status: InspectionRecord['status']) => {
    switch (status) {
      case 'RESOLVED':
        return <span className="px-2.5 py-0.5 text-[10px] font-bold rounded-full bg-teal-50 text-teal-800 border border-teal-200 flex items-center gap-1"><CheckCircle2 className="w-3 h-3" />RESOLVED</span>;
      case 'IN_PROGRESS':
        return <span className="px-2.5 py-0.5 text-[10px] font-bold rounded-full bg-amber-50 text-amber-800 border border-amber-200 flex items-center gap-1"><Clock className="w-3 h-3" />IN PROGRESS</span>;
      default:
        return <span className="px-2.5 py-0.5 text-[10px] font-bold rounded-full bg-rose-50 text-rose-700 border border-rose-200 flex items-center gap-1"><AlertCircle className="w-3 h-3" />OPEN</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-extrabold text-navy-900 tracking-tight flex items-center gap-2">
            <ClipboardList className="w-6 h-6 text-teal-600" />
            <span>Field Inspection Records</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            Document on-site observations, corrective actions and compliance follow-ups per water source
          </p>
        </div>
        <button
          onClick={openCreate}
          className="px-4 py-2.5 rounded-xl bg-navy-900 hover:bg-navy-850 text-white text-xs font-semibold shadow-sm transition flex items-center space-x-2 cursor-pointer"
        >
          <Plus className="w-4 h-4 text-teal-300" />
          <span>New Inspection</span>
        </button>
      </div>

      {/* Filters */}
      <div className="p-4 rounded-2xl bg-white border border-slate-200 shadow-card flex flex-col md:flex-row items-center justify-between gap-3 text-xs">
        <div className="flex flex-wrap gap-1 p-1 rounded-xl bg-slate-100 border border-slate-200 text-xs font-semibold">
          {['ALL', ...STATUSES].map((st) => (
            <button
              key={st}
              onClick={() => setStatusFilter(st)}
              className={`px-3 py-1.5 rounded-lg transition cursor-pointer whitespace-nowrap ${
                statusFilter === st ? 'bg-navy-900 text-white shadow-sm font-bold' : 'text-slate-600 hover:text-slate-900 hover:bg-slate-200/60'
              }`}
            >
              {st.replace('_', ' ')}
            </button>
          ))}
        </div>

        <div className="flex items-center space-x-1.5 w-full md:w-auto">
          <span className="text-slate-500 font-medium shrink-0">Source:</span>
          <select
            value={sourceFilter}
            onChange={(e) => setSourceFilter(e.target.value)}
            className="w-full md:w-64 px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-700 font-medium focus:outline-none focus:border-teal-600 cursor-pointer shadow-subtle"
          >
            <option value="ALL">All Sources</option>
            {sources.map((s) => (
              <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
            ))}
          </select>
        </div>
      </div>

      {/* List */}
      <div className="space-y-3">
        {visible.length === 0 ? (
          <div className="py-16 text-center text-slate-400 text-xs rounded-2xl border border-dashed border-slate-300 bg-white">
            No inspection records found.
          </div>
        ) : (
          visible.map((record) => (
            <div key={record.id} className="rounded-2xl p-5 bg-white border border-slate-200 shadow-card">
              <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h3 className="font-bold text-sm text-navy-900 truncate">{record.title}</h3>
                    {statusBadge(record.status)}
                  </div>
                  <div className="text-[11px] text-slate-500 mt-1">
                    <span className="font-semibold text-slate-700">{record.source_name || `Source #${record.source_id}`}</span>
                    <span className="text-slate-400"> • logged by {record.author_username} • </span>
                    <span className="font-mono">{new Date(record.created_at).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                  </div>
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  <select
                    value={record.status}
                    onChange={(e) => handleStatusChange(record, e.target.value as InspectionRecord['status'])}
                    className="px-2 py-1 rounded-lg bg-white border border-slate-300 text-[11px] text-slate-700 font-semibold focus:outline-none focus:border-teal-600 cursor-pointer shadow-subtle"
                  >
                    {STATUSES.map((st) => (
                      <option key={st} value={st}>{st.replace('_', ' ')}</option>
                    ))}
                  </select>
                  <button
                    onClick={() => openEdit(record)}
                    className="p-1.5 rounded-lg hover:bg-slate-100 text-slate-500 hover:text-slate-800 transition cursor-pointer"
                    title="Edit inspection"
                  >
                    <Pencil className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => handleDelete(record)}
                    className="p-1.5 rounded-lg hover:bg-rose-50 text-slate-400 hover:text-rose-600 transition cursor-pointer"
                    title="Delete inspection"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed mt-3 whitespace-pre-wrap">{record.notes}</p>
            </div>
          ))
        )}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-sm">
          <div className="w-full max-w-lg max-h-[90vh] overflow-y-auto rounded-2xl bg-white border border-slate-200 p-6 shadow-2xl relative">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-4 right-4 p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center space-x-3 mb-5">
              <div className="p-2.5 rounded-xl bg-slate-100 text-teal-700 border border-slate-200">
                <ClipboardList className="w-5 h-5" />
              </div>
              <h3 className="font-bold text-sm text-navy-900">
                {editing ? 'Edit Inspection Record' : 'New Inspection Record'}
              </h3>
            </div>

            <form onSubmit={handleSave} className="space-y-3.5 text-xs">
              <div>
                <label className="block font-semibold text-slate-700 mb-1">Water Source</label>
                <select
                  value={formSourceId}
                  onChange={(e) => setFormSourceId(Number(e.target.value))}
                  disabled={!!editing}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 focus:outline-none focus:border-teal-600 font-medium cursor-pointer shadow-subtle disabled:bg-slate-100 disabled:cursor-not-allowed"
                >
                  <option value="" disabled>Select a source...</option>
                  {sources.map((s) => (
                    <option key={s.id} value={s.id}>{s.name} ({s.code})</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Title</label>
                <input
                  type="text"
                  value={formTitle}
                  onChange={(e) => setFormTitle(e.target.value)}
                  placeholder="e.g. Monthly chlorine residual check"
                  className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Field Notes</label>
                <textarea
                  value={formNotes}
                  onChange={(e) => setFormNotes(e.target.value)}
                  rows={5}
                  placeholder="Observations, measurements, corrective actions..."
                  className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 placeholder-slate-400 focus:outline-none focus:border-teal-600 focus:ring-2 focus:ring-teal-100 resize-none"
                />
              </div>

              <div>
                <label className="block font-semibold text-slate-700 mb-1">Status</label>
                <select
                  value={formStatus}
                  onChange={(e) => setFormStatus(e.target.value as InspectionRecord['status'])}
                  className="w-full px-3 py-2 rounded-xl bg-white border border-slate-300 text-slate-800 focus:outline-none focus:border-teal-600 font-medium cursor-pointer shadow-subtle"
                >
                  {STATUSES.map((st) => (
                    <option key={st} value={st}>{st.replace('_', ' ')}</option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end space-x-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSaving || !formSourceId || !formTitle.trim() || !formNotes.trim()}
                  className="px-4 py-2 rounded-xl bg-navy-900 hover:bg-navy-850 text-white text-xs font-semibold cursor-pointer shadow-sm disabled:opacity-50"
                >
                  {isSaving ? 'Saving...' : editing ? 'Update Record' : 'Create Record'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
