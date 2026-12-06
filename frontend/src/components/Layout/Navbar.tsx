import React from 'react';
import { useAuth } from '../../context/AuthContext';
import { useLiveData } from '../../context/LiveDataContext';
import { 
  Droplets, 
  Bell, 
  LogOut, 
  ShieldCheck, 
  Activity, 
  ChevronRight,
  Server
} from 'lucide-react';

interface NavbarProps {
  onNavigateHome?: () => void;
  onNavigateAlerts?: () => void;
  onNavigateConsole?: () => void;
}

const ROLE_LABELS: Record<string, string> = {
  admin: 'Administrator',
  operator: 'Operator',
  viewer: 'Auditor',
};

export const Navbar: React.FC<NavbarProps> = ({ onNavigateHome, onNavigateAlerts, onNavigateConsole }) => {
  const { user, logout, isAdmin, isAuditor } = useAuth();
  const { isWsConnected, alertStats } = useLiveData();

  const roleLabel = user ? ROLE_LABELS[user.role] || user.role : '';
  const consoleLabel = isAdmin ? ' • Console' : isAuditor ? ' • Read-Only' : '';

  const unresolvedCount = (alertStats?.critical_count || 0) + (alertStats?.high_count || 0);

  return (
    <header className="h-16 shrink-0 border-b border-slate-200 bg-white/95 backdrop-blur-md px-4 sm:px-6 flex items-center justify-between gap-3 z-40 transition-colors">
      {/* Brand & Organization Title */}
      <button 
        onClick={onNavigateHome}
        className="flex min-w-0 items-center space-x-3.5 text-left cursor-pointer group focus:outline-none"
        title="Return to Dashboard"
      >
        <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-navy-800 to-teal-700 flex items-center justify-center text-white shadow-sm ring-1 ring-slate-900/10 group-hover:scale-105 transition-transform">
          <Droplets className="w-5 h-5 text-teal-300" />
        </div>
        <div className="min-w-0">
          <div className="flex items-center space-x-2">
            <span className="font-extrabold text-lg tracking-tight text-navy-900 group-hover:text-teal-700 transition-colors whitespace-nowrap">
              Aqua<span className="text-teal-600">Trust</span>
            </span>
            <span className="hidden sm:inline-block whitespace-nowrap text-[10px] uppercase font-bold tracking-wider px-2 py-0.5 rounded-full bg-slate-100 text-slate-600 border border-slate-200">
              Water Intelligence
            </span>
          </div>
          <p className="text-[11px] text-slate-500 hidden sm:block font-medium">
            Enterprise Water Quality & Anomaly Detection Platform
          </p>
        </div>
      </button>

      {/* Right controls */}
      <div className="flex shrink-0 items-center space-x-3 sm:space-x-4">
        {/* Stream Live Status Indicator */}
        <div className="flex items-center space-x-2 px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-xs">
          {isWsConnected ? (
            <>
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-teal-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-teal-600"></span>
              </span>
              <span className="text-slate-700 font-medium text-[11px] hidden md:inline">Telemetry Active</span>
            </>
          ) : (
            <>
              <span className="h-2 w-2 rounded-full bg-amber-500"></span>
              <span className="text-amber-700 font-medium text-[11px] hidden md:inline">Connecting Stream</span>
            </>
          )}
        </div>

        {/* Alerts Notification Badge */}
        <button
          onClick={onNavigateAlerts}
          className="relative p-2 rounded-lg bg-white hover:bg-slate-50 text-slate-600 hover:text-slate-900 transition border border-slate-200 cursor-pointer shadow-subtle"
          title="View active alerts"
        >
          <Bell className="w-4 h-4" />
          {unresolvedCount > 0 && (
            <span className="absolute -top-1 -right-1 flex h-[18px] min-w-[18px] px-1 items-center justify-center rounded-full bg-rose-600 text-[10px] font-bold text-white shadow-sm animate-pulse">
              {unresolvedCount > 9 ? '9+' : unresolvedCount}
            </span>
          )}
        </button>

        {/* User Info & Role Badge */}
        {user && (
          <div className="flex items-center space-x-3 pl-3 border-l border-slate-200">
            <button
              onClick={onNavigateConsole}
              className="text-right hidden sm:block hover:opacity-90 transition cursor-pointer"
              title="Open your role console"
            >
              <div className="text-xs font-semibold text-slate-800 flex items-center space-x-1 justify-end">
                <span>{user.full_name || user.username}</span>
                <ChevronRight className="w-3 h-3 text-teal-600" />
              </div>
              <div className="text-[10px] font-medium uppercase tracking-wider text-teal-700">
                {roleLabel}{consoleLabel}
              </div>
            </button>
            <button
              onClick={logout}
              className="p-2 rounded-lg bg-white hover:bg-rose-50 text-slate-500 hover:text-rose-600 transition border border-slate-200 cursor-pointer shadow-subtle"
              title="Sign Out"
            >
              <LogOut className="w-4 h-4" />
            </button>
          </div>
        )}
      </div>
    </header>
  );
};
