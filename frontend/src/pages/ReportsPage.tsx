import React, { useState, useEffect } from 'react';
import { useLiveData } from '../context/LiveDataContext';
import { reportService, readingService } from '../services/api';
import { WaterReading } from '../types';
import { 
  FileText, 
  Download, 
  Table as TableIcon, 
  Filter, 
  CheckCircle2, 
  AlertCircle, 
  Calendar 
} from 'lucide-react';

export const ReportsPage: React.FC = () => {
  const { sources } = useLiveData();
  const [selectedSourceId, setSelectedSourceId] = useState<number | 'all'>('all');
  const [isExportingCsv, setIsExportingCsv] = useState<boolean>(false);
  const [isExportingPdf, setIsExportingPdf] = useState<boolean>(false);

  // Table pagination & filter
  const [readings, setReadings] = useState<WaterReading[]>([]);
  const [totalCount, setTotalCount] = useState<number>(0);
  const [page, setPage] = useState<number>(1);
  const [anomalyOnly, setAnomalyOnly] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);

  const fetchReadings = async () => {
    try {
      setIsLoading(true);
      const res = await readingService.getHistory({
        source_id: selectedSourceId === 'all' ? undefined : selectedSourceId,
        is_anomaly: anomalyOnly ? true : undefined,
        page,
        limit: 15,
      });
      setReadings(res.items);
      setTotalCount(res.total);
    } catch (err) {
      console.error('Failed to fetch readings for report', err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchReadings();
  }, [selectedSourceId, page, anomalyOnly]);

  const handleDownloadCsv = async () => {
    try {
      setIsExportingCsv(true);
      await reportService.downloadCsv(selectedSourceId === 'all' ? undefined : selectedSourceId);
    } catch (err) {
      console.error('Failed to export CSV', err);
    } finally {
      setIsExportingCsv(false);
    }
  };

  const handleDownloadPdf = async () => {
    try {
      setIsExportingPdf(true);
      await reportService.downloadPdf(selectedSourceId === 'all' ? undefined : selectedSourceId);
    } catch (err) {
      console.error('Failed to export PDF', err);
    } finally {
      setIsExportingPdf(false);
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-xl sm:text-2xl font-bold text-navy-900 tracking-tight">
          Compliance Reports & Data Export
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Generate executive PDF audit reports and export complete simulated time-series datasets to CSV
        </p>
      </div>

      {/* Export Action Card */}
      <div className="rounded-2xl p-6 bg-white border border-slate-200 shadow-card flex flex-col md:flex-row items-start md:items-center justify-between gap-5">
        <div className="flex items-center space-x-4">
          <div className="p-3 rounded-2xl bg-teal-50 text-teal-700 border border-teal-200">
            <FileText className="w-7 h-7" />
          </div>
          <div>
            <h3 className="font-bold text-base text-navy-900">
              Export Audit Package
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Select target source or export comprehensive fleet compliance audit
            </p>
          </div>
        </div>

        {/* Controls */}
        <div className="flex flex-wrap items-center gap-3 w-full md:w-auto">
          <select
            value={selectedSourceId}
            onChange={(e) => {
              setSelectedSourceId(e.target.value === 'all' ? 'all' : Number(e.target.value));
              setPage(1);
            }}
            className="px-3.5 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 font-medium focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
          >
            <option value="all">Entire Fleet (All Sources)</option>
            {sources.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.code})
              </option>
            ))}
          </select>

          {/* CSV Download Button */}
          <button
            onClick={handleDownloadCsv}
            disabled={isExportingCsv}
            className="px-4 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold border border-slate-200 shadow-sm transition flex items-center space-x-2 disabled:opacity-50"
          >
            <Download className="w-4 h-4 text-teal-700" />
            <span>{isExportingCsv ? 'Generating...' : 'Export CSV'}</span>
          </button>

          {/* PDF Download Button */}
          <button
            onClick={handleDownloadPdf}
            disabled={isExportingPdf}
            className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-sm transition flex items-center space-x-2 disabled:opacity-50"
          >
            <FileText className="w-4 h-4" />
            <span>{isExportingPdf ? 'Compiling PDF...' : 'Download PDF Audit'}</span>
          </button>
        </div>
      </div>

      {/* In-Browser Data Explorer Table */}
      <div className="rounded-2xl p-5 bg-white border border-slate-200 shadow-card space-y-4">
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
          <div className="flex items-center space-x-2">
            <TableIcon className="w-4 h-4 text-teal-700" />
            <h3 className="font-bold text-sm text-navy-900">
              Interactive Sensor Log Explorer
            </h3>
            <span className="text-xs text-slate-500">
              ({totalCount} records total)
            </span>
          </div>

          <label className="flex items-center space-x-2 text-xs text-slate-600 cursor-pointer font-medium">
            <input
              type="checkbox"
              checked={anomalyOnly}
              onChange={(e) => {
                setAnomalyOnly(e.target.checked);
                setPage(1);
              }}
              className="rounded bg-slate-50 border-slate-300 text-teal-600 focus:ring-teal-500"
            />
            <span>Filter Anomalies & Contaminations Only</span>
          </label>
        </div>

        {/* Table */}
        <div className="overflow-x-auto rounded-xl border border-slate-200 bg-white">
          <table className="w-full text-left text-xs">
            <thead className="bg-slate-50 text-slate-600 uppercase text-[10px] font-bold border-b border-slate-200">
              <tr>
                <th className="py-3 px-3.5">Timestamp</th>
                <th className="py-3 px-3.5">Source</th>
                <th className="py-3 px-3.5">pH</th>
                <th className="py-3 px-3.5">Turbidity</th>
                <th className="py-3 px-3.5">TDS</th>
                <th className="py-3 px-3.5">DO</th>
                <th className="py-3 px-3.5">Temp</th>
                <th className="py-3 px-3.5">Cond</th>
                <th className="py-3 px-3.5">WQI</th>
                <th className="py-3 px-3.5">AI Flag</th>
                <th className="py-3 px-3.5">Signature</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-mono text-slate-700">
              {isLoading ? (
                <tr>
                  <td colSpan={11} className="py-8 text-center text-slate-400">
                    Loading records...
                  </td>
                </tr>
              ) : readings.length === 0 ? (
                <tr>
                  <td colSpan={11} className="py-8 text-center text-slate-400 font-medium">
                    No records found matching criteria.
                  </td>
                </tr>
              ) : (
                readings.map((r) => (
                  <tr key={r.id} className="hover:bg-slate-50">
                    <td className="py-2.5 px-3.5 text-slate-500 whitespace-nowrap">
                      {new Date(r.timestamp).toLocaleTimeString()}
                    </td>
                    <td className="py-2.5 px-3.5 font-sans font-semibold text-slate-800 whitespace-nowrap">
                      {r.source_name || `Source #${r.source_id}`}
                    </td>
                    <td className="py-2.5 px-3.5">{r.ph}</td>
                    <td className="py-2.5 px-3.5">{r.turbidity_ntu} NTU</td>
                    <td className="py-2.5 px-3.5">{r.tds_ppm} ppm</td>
                    <td className="py-2.5 px-3.5">{r.dissolved_oxygen_mg_l} mg/L</td>
                    <td className="py-2.5 px-3.5">{r.temperature_c} °C</td>
                    <td className="py-2.5 px-3.5">{r.conductivity_us_cm} µS</td>
                    <td className="py-2.5 px-3.5 font-bold text-teal-800">
                      {Math.round(r.wqi)}
                    </td>
                    <td className="py-2.5 px-3.5 font-sans">
                      {r.is_anomaly ? (
                        <span className="px-2 py-0.5 rounded text-[10px] font-bold bg-rose-50 text-rose-700 border border-rose-200">
                          ANOMALY
                        </span>
                      ) : (
                        <span className="text-[10px] text-teal-700 font-semibold">OK</span>
                      )}
                    </td>
                    <td className="py-2.5 px-3.5 font-sans text-slate-500 truncate max-w-xs" title={r.contamination_type}>
                      {r.contamination_type}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination controls */}
        <div className="flex justify-between items-center text-xs text-slate-500 pt-2 font-medium">
          <span>
            Page {page} of {Math.max(1, Math.ceil(totalCount / 15))}
          </span>
          <div className="space-x-2">
            <button
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              disabled={page === 1}
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold border border-slate-200 disabled:opacity-40"
            >
              Previous
            </button>
            <button
              onClick={() => setPage((p) => p + 1)}
              disabled={page * 15 >= totalCount}
              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold border border-slate-200 disabled:opacity-40"
            >
              Next
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
