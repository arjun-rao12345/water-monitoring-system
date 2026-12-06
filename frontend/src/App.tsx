import React, { useState, useEffect, useMemo, useRef } from 'react';
import { AuthProvider, useAuth } from './context/AuthContext';
import { LiveDataProvider, useLiveData } from './context/LiveDataContext';
import { Navbar } from './components/Layout/Navbar';
import { Sidebar, getNavItems } from './components/Layout/Sidebar';
import { AlertBanner } from './components/Layout/AlertBanner';

import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { OperatorDashboardPage } from './pages/OperatorDashboardPage';
import { AuditorDashboardPage } from './pages/AuditorDashboardPage';
import { DashboardPage } from './pages/DashboardPage';
import { SourcesPage } from './pages/SourcesPage';
import { SimulationPage } from './pages/SimulationPage';
import { AlertsPage } from './pages/AlertsPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { ReportsPage } from './pages/ReportsPage';
import { InspectionsPage } from './pages/InspectionsPage';
import { AuditLogPage } from './pages/AuditLogPage';
import { SystemConfigPage } from './pages/SystemConfigPage';
import { LoginPage } from './pages/LoginPage';
import { RegisterPage } from './pages/RegisterPage';

const AppContent: React.FC = () => {
  const { user, role, isAuthenticated, isAdmin, isLoading } = useAuth();
  const { alertStats } = useLiveData();
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [isRegisterMode, setIsRegisterMode] = useState<boolean>(false);

  const defaultTab = useMemo(() => {
    if (role === 'admin') return 'admin-dashboard';
    if (role === 'operator') return 'operator-dashboard';
    if (role === 'viewer') return 'auditor-dashboard';
    return 'dashboard';
  }, [role]);

  const navItems = useMemo(() => getNavItems(role, 0), [role]);
  const allowedTabs = useMemo(() => new Set(navItems.map((i) => i.id)), [navItems]);
  const lastRoleRef = useRef<string | null>(null);

  // Route each role to its dedicated console on login, and keep the active tab valid.
  useEffect(() => {
    if (!role) {
      lastRoleRef.current = null;
      return;
    }
    if (lastRoleRef.current !== role) {
      lastRoleRef.current = role;
      setActiveTab(defaultTab);
    } else if (!allowedTabs.has(activeTab)) {
      setActiveTab(defaultTab);
    }
  }, [role, defaultTab, allowedTabs, activeTab]);

  if (isLoading) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-slate-50 text-slate-800 space-y-4 overflow-hidden">
        <div className="w-12 h-12 border-4 border-teal-600 border-t-transparent rounded-full animate-spin"></div>
        <p className="text-sm font-semibold text-slate-600 tracking-wide">Loading AquaTrust Platform...</p>
      </div>
    );
  }

  if (!isAuthenticated) {
    if (isRegisterMode) {
      return <RegisterPage onSwitchToLogin={() => setIsRegisterMode(false)} />;
    }
    return <LoginPage onSwitchToRegister={() => setIsRegisterMode(true)} />;
  }

  const renderActivePage = () => {
    switch (activeTab) {
      case 'admin-dashboard':
        return isAdmin ? (
          <AdminDashboardPage onNavigateTab={(tab) => setActiveTab(tab)} />
        ) : (
          <DashboardPage />
        );
      case 'operator-dashboard':
        return role === 'operator' ? (
          <OperatorDashboardPage onNavigateTab={(tab) => setActiveTab(tab)} />
        ) : (
          <DashboardPage />
        );
      case 'auditor-dashboard':
        return role === 'viewer' ? (
          <AuditorDashboardPage onNavigateTab={(tab) => setActiveTab(tab)} />
        ) : (
          <DashboardPage />
        );
      case 'dashboard':
        return <DashboardPage />;
      case 'sources':
        return <SourcesPage onNavigateSimulation={() => setActiveTab('simulation')} />;
      case 'simulation':
        return role === 'admin' || role === 'operator' ? <SimulationPage /> : <DashboardPage />;
      case 'alerts':
        return <AlertsPage />;
      case 'inspections':
        return role === 'admin' || role === 'operator' ? <InspectionsPage /> : <DashboardPage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'reports':
        return <ReportsPage />;
      case 'system-config':
        return isAdmin ? <SystemConfigPage /> : <DashboardPage />;
      case 'audit-log':
        return role === 'admin' || role === 'viewer' ? <AuditLogPage /> : <DashboardPage />;
      default:
        return <DashboardPage />;
    }
  };

  const unresolvedCount = (alertStats?.critical_count || 0) + (alertStats?.high_count || 0);
  const mobileNavItems = getNavItems(role, unresolvedCount);

  return (
    <div className="h-screen flex flex-col overflow-hidden bg-slate-50 text-slate-800 font-sans antialiased selection:bg-teal-100 selection:text-teal-900">
      {/* Top Navbar */}
      <Navbar
        onNavigateHome={() => setActiveTab(defaultTab)}
        onNavigateAlerts={() => setActiveTab('alerts')}
        onNavigateConsole={() => setActiveTab(defaultTab)}
      />

      {/* Critical Alert Warning Bar */}
      <AlertBanner onViewAlerts={() => setActiveTab('alerts')} />

      {/* Main Workspace with Sidebar & Content */}
      <div className="flex-1 flex overflow-hidden">
        {/* Navigation Sidebar */}
        <Sidebar
          activeTab={activeTab}
          setActiveTab={setActiveTab}
          unresolvedAlertsCount={unresolvedCount}
          role={role}
        />

        {/* Dynamic Page Content */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6 lg:p-8 bg-slate-50">
          <div className="max-w-7xl mx-auto pb-12">
            {renderActivePage()}
          </div>
        </main>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <nav className="md:hidden shrink-0 border-t border-slate-200 bg-white/95 backdrop-blur-sm px-2 py-2 flex items-center gap-1 overflow-x-auto text-[10px] text-slate-500 shadow-md">
        {mobileNavItems.map((item) => {
          const isAlert = item.id === 'alerts';
          const isActive = activeTab === item.id;
          const isCount = !!item.badge && /^\d+$/.test(item.badge);
          return (
            <button
              key={item.id}
              onClick={() => setActiveTab(item.id)}
              className={`flex shrink-0 flex-col items-center py-1.5 px-2 rounded-lg relative whitespace-nowrap transition-colors cursor-pointer ${
                isActive
                  ? (isAlert ? '!bg-rose-600 !text-white font-bold shadow-sm' : '!bg-teal-700 !text-white font-bold shadow-sm')
                  : 'hover:text-slate-900 hover:bg-slate-100 text-slate-600'
              }`}
            >
              <span>{item.shortLabel}</span>
              {isCount && (
                <span className={`absolute top-1 right-2 w-2 h-2 rounded-full ${isActive ? 'bg-white' : 'bg-rose-500'}`}></span>
              )}
            </button>
          );
        })}
      </nav>
    </div>
  );
};

export const App: React.FC = () => {
  return (
    <AuthProvider>
      <LiveDataProvider>
        <AppContent />
      </LiveDataProvider>
    </AuthProvider>
  );
};

export default App;
