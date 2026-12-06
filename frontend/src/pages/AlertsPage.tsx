import React from 'react';
import { useLiveData } from '../context/LiveDataContext';
import { useAuth } from '../context/AuthContext';
import { AlertList } from '../components/Alerts/AlertList';
import { alertService } from '../services/api';

export const AlertsPage: React.FC = () => {
  const { canManage, isAuditor } = useAuth();
  const { recentAlerts, alertStats, acknowledgeAlert, resolveAlert, refreshAlerts } = useLiveData();

  const handleClearAll = async () => {
    if (window.confirm('Are you sure you want to resolve all currently open alerts?')) {
      await alertService.clearAll();
      await refreshAlerts();
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-bold text-navy-900 tracking-tight">
            Contamination Alerts & Incidents
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-1">
            {isAuditor
              ? 'Read-only compliance review of automated multi-level severity escalation and incident history'
              : 'Automated multi-level severity escalation, operator acknowledgement workflow and audit history'}
          </p>
        </div>
        {isAuditor && (
          <span className="shrink-0 px-3 py-1 rounded-full text-[11px] font-bold bg-slate-100 text-slate-700 border border-slate-300 whitespace-nowrap">
            READ-ONLY MODE
          </span>
        )}
      </div>

      <AlertList
        alerts={recentAlerts}
        stats={alertStats}
        onAcknowledge={acknowledgeAlert}
        onResolve={resolveAlert}
        onClearAll={handleClearAll}
        canManage={canManage}
      />
    </div>
  );
};
