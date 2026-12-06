import React from 'react';
import { Role } from '../../context/AuthContext';
import { 
  Shield, 
  LayoutDashboard, 
  Layers, 
  FlaskConical, 
  AlertTriangle, 
  LineChart, 
  FileText, 
  ShieldCheck, 
  Gauge,
  ClipboardList,
  Sliders,
  ScrollText
} from 'lucide-react';

export interface NavItem {
  id: string;
  label: string;
  shortLabel: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string | null;
  highlight?: boolean;
}

/**
 * Single source of truth for role-based navigation.
 * Admin sees everything, Operator gets operational tooling,
 * Auditor gets read-only compliance/audit views only.
 */
export function getNavItems(role: Role | null, unresolvedAlertsCount = 0): NavItem[] {
  const isAdmin = role === 'admin';
  const isOperator = role === 'operator';
  const isAuditor = role === 'viewer';
  const canManage = isAdmin || isOperator;

  const items: NavItem[] = [];

  if (isAdmin) {
    items.push({ id: 'admin-dashboard', label: 'Admin Console', shortLabel: 'Admin', icon: Shield, badge: 'ADMIN', highlight: true });
  }
  if (isOperator) {
    items.push({ id: 'operator-dashboard', label: 'Operator Console', shortLabel: 'Console', icon: Gauge, badge: 'OPS', highlight: true });
  }
  if (isAuditor) {
    items.push({ id: 'auditor-dashboard', label: 'Compliance Console', shortLabel: 'Compliance', icon: ShieldCheck, badge: 'READ-ONLY', highlight: true });
  }

  items.push({ id: 'dashboard', label: 'Overview Dashboard', shortLabel: 'Dashboard', icon: LayoutDashboard });
  items.push({ id: 'sources', label: 'Water Sources', shortLabel: 'Sources', icon: Layers });

  if (canManage) {
    items.push({ id: 'simulation', label: 'Contamination Sim', shortLabel: 'Simulate', icon: FlaskConical });
  }

  items.push({
    id: 'alerts',
    label: 'Alerts & Incidents',
    shortLabel: 'Alerts',
    icon: AlertTriangle,
    badge: unresolvedAlertsCount > 0 ? `${unresolvedAlertsCount}` : null,
  });

  if (canManage) {
    items.push({ id: 'inspections', label: 'Inspection Notes', shortLabel: 'Inspections', icon: ClipboardList });
  }

  items.push({ id: 'analytics', label: 'Water Analytics', shortLabel: 'Analytics', icon: LineChart });
  items.push({ id: 'reports', label: 'Reports & Export', shortLabel: 'Reports', icon: FileText });

  if (isAdmin) {
    items.push({ id: 'system-config', label: 'Thresholds & Settings', shortLabel: 'Config', icon: Sliders });
  }
  if (isAdmin || isAuditor) {
    items.push({ id: 'audit-log', label: 'Audit Trail', shortLabel: 'Audit', icon: ScrollText });
  }

  return items;
}

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  unresolvedAlertsCount?: number;
  role: Role | null;
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  activeTab, 
  setActiveTab, 
  unresolvedAlertsCount = 0,
  role,
}) => {
  const isAdmin = role === 'admin';
  const isOperator = role === 'operator';
  const isAuditor = role === 'viewer';

  const navItems = getNavItems(role, unresolvedAlertsCount);

  const sectionTitle = isAdmin
    ? 'System Administration'
    : isOperator
      ? 'Operations Center'
      : 'Compliance & Audit';

  return (
    <aside className="w-64 border-r border-slate-200 bg-white flex flex-col justify-between shrink-0 overflow-y-auto hidden md:flex select-none">
      <div className="p-4 space-y-1">
        <div className="text-[11px] font-bold tracking-wider uppercase text-slate-400 px-3 py-2">
          {sectionTitle}
        </div>
        {navItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-semibold transition cursor-pointer focus:outline-none ${
                isActive
                  ? '!bg-navy-900 !text-white shadow-sm ring-1 ring-navy-950/20'
                  : 'text-slate-600 hover:text-navy-900 hover:bg-slate-100 active:bg-slate-200/70'
              }`}
            >
              <div className="flex items-center space-x-3 min-w-0">
                <Icon className={`w-4 h-4 shrink-0 ${isActive ? '!text-teal-300' : (item.highlight ? 'text-teal-600' : 'text-slate-400')}`} />
                <span className={`truncate ${isActive ? '!text-white font-bold' : ''}`}>{item.label}</span>
              </div>
              {item.badge && (
                <span className={`px-2 py-0.5 text-[10px] font-bold rounded-full whitespace-nowrap ${
                  isActive
                    ? (item.badge === 'ADMIN' || item.badge === 'OPS' || item.badge === 'READ-ONLY' ? 'bg-teal-500/20 text-teal-200 border border-teal-400/30' : 'bg-rose-500 text-white')
                    : (item.badge === 'ADMIN' || item.badge === 'OPS' || item.badge === 'READ-ONLY' ? 'bg-teal-50 text-teal-700 border border-teal-200' : 'bg-rose-100 text-rose-700 border border-rose-200')
                }`}>
                  {item.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Compliance & Assurance Badge Box */}
      <div className="p-4 m-3 rounded-2xl bg-gradient-to-b from-slate-50 to-slate-100/90 border border-slate-200 text-xs text-slate-600 space-y-2.5 shadow-subtle">
        <div className="flex items-center space-x-2 text-navy-900 font-bold text-xs">
          <ShieldCheck className="w-4 h-4 text-teal-600" />
          <span>AquaTrust Assurance</span>
        </div>
        {isAuditor ? (
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Read-only auditor access. Water-quality records, AI results, audit logs and compliance reports are viewable but immutable.
          </p>
        ) : (
          <p className="text-[11px] text-slate-500 leading-relaxed">
            Isolation Forest anomaly detection & WHO standard arithmetic WQI indices actively monitoring all source nodes.
          </p>
        )}
        <div className="pt-2 border-t border-slate-200 flex justify-between items-center text-[10px] font-medium text-slate-500">
          <span className="flex items-center space-x-1">
            <span className="w-1.5 h-1.5 rounded-full bg-teal-600"></span>
            <span>{isAuditor ? 'Audit Mode' : 'Online'}</span>
          </span>
          <span>v1.0.0 Enterprise</span>
        </div>
      </div>
    </aside>
  );
};
