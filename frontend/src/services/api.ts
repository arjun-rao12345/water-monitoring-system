import axios from 'axios';
import {
  AuthResponse,
  User,
  WaterSource,
  WaterReading,
  Alert,
  AlertStats,
  SimulationStatus,
  ScenarioProfile,
  AnalyticsOverview,
  TrendPoint,
  ContaminationBreakdownItem,
  CorrelationData,
  AdminOverview,
  ThresholdSetting,
  InspectionRecord,
  AuditLogEntry,
  SystemSettings
} from '../types';

const api = axios.create({
  baseURL: '/api',
  headers: {
    'Content-Type': 'application/json',
  },
});

// Attach JWT token to requests if available
api.interceptors.request.use((config) => {
  const token = localStorage.getItem('aquatrust_token') || localStorage.getItem('aquawatch_token');
  if (token && token !== 'undefined' && token !== 'null' && config.headers) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// Admin Services
export const adminService = {
  getOverview: async (): Promise<AdminOverview> => {
    const res = await api.get('/admin/overview');
    return res.data;
  },
  getUsers: async (): Promise<User[]> => {
    const res = await api.get('/admin/users');
    return res.data;
  },
  updateUserRole: async (userId: number, newRole: string): Promise<any> => {
    const res = await api.put(`/admin/users/${userId}/role`, null, {
      params: { new_role: newRole },
    });
    return res.data;
  },
  deleteUser: async (userId: number): Promise<any> => {
    const res = await api.delete(`/admin/users/${userId}`);
    return res.data;
  },
  getThresholds: async (): Promise<ThresholdSetting[]> => {
    const res = await api.get('/admin/thresholds');
    return res.data;
  },
  createThreshold: async (data: Partial<ThresholdSetting>): Promise<ThresholdSetting> => {
    const res = await api.post('/admin/thresholds', data);
    return res.data;
  },
  updateThreshold: async (id: number, data: Partial<ThresholdSetting>): Promise<ThresholdSetting> => {
    const res = await api.put(`/admin/thresholds/${id}`, data);
    return res.data;
  },
  deleteThreshold: async (id: number): Promise<any> => {
    const res = await api.delete(`/admin/thresholds/${id}`);
    return res.data;
  },
  getSystemSettings: async (): Promise<SystemSettings> => {
    const res = await api.get('/admin/system-settings');
    return res.data;
  },
};

// Inspection Services (Operator / Admin)
export const inspectionService = {
  list: async (params?: { source_id?: number; limit?: number }): Promise<InspectionRecord[]> => {
    const res = await api.get('/inspections', { params });
    return res.data;
  },
  create: async (data: { source_id: number; title: string; notes: string; status?: string }): Promise<InspectionRecord> => {
    const res = await api.post('/inspections', data);
    return res.data;
  },
  update: async (id: number, data: { title?: string; notes?: string; status?: string }): Promise<InspectionRecord> => {
    const res = await api.put(`/inspections/${id}`, data);
    return res.data;
  },
  remove: async (id: number): Promise<void> => {
    await api.delete(`/inspections/${id}`);
  },
};

// Audit Trail Services (Admin / Auditor)
export const auditService = {
  getLogs: async (params?: { action?: string; username?: string; limit?: number; offset?: number }): Promise<AuditLogEntry[]> => {
    const res = await api.get('/audit/logs', { params });
    return res.data;
  },
};

// Auth Services
export const authService = {
  login: async (username: string, password: string): Promise<AuthResponse> => {
    const res = await api.post('/auth/login', { username, password });
    return res.data;
  },
  register: async (userData: { username: string; email: string; password: string; full_name?: string; role?: string }): Promise<User> => {
    const res = await api.post('/auth/register', userData);
    return res.data;
  },
  getMe: async (): Promise<User> => {
    const res = await api.get('/auth/me');
    return res.data;
  },
};

// Water Sources Services
export const sourceService = {
  list: async (): Promise<WaterSource[]> => {
    const res = await api.get('/sources');
    return res.data;
  },
  get: async (id: number): Promise<WaterSource> => {
    const res = await api.get(`/sources/${id}`);
    return res.data;
  },
  create: async (data: Partial<WaterSource>): Promise<WaterSource> => {
    const res = await api.post('/sources', data);
    return res.data;
  },
  update: async (id: number, data: Partial<WaterSource>): Promise<WaterSource> => {
    const res = await api.put(`/sources/${id}`, data);
    return res.data;
  },
  delete: async (id: number): Promise<void> => {
    await api.delete(`/sources/${id}`);
  },
  toggleActive: async (id: number): Promise<{ id: number; is_active: boolean; name: string }> => {
    const res = await api.post(`/sources/${id}/toggle-active`);
    return res.data;
  },
  setScenario: async (id: number, scenario: string, durationTicks?: number): Promise<any> => {
    const res = await api.post(`/sources/${id}/set-scenario`, null, {
      params: { scenario, duration_ticks: durationTicks },
    });
    return res.data;
  },
};

// Readings Services
export const readingService = {
  getLatest: async (): Promise<WaterReading[]> => {
    const res = await api.get('/readings/latest');
    return res.data;
  },
  getSourceReadings: async (sourceId: number, limit: number = 60): Promise<WaterReading[]> => {
    const res = await api.get(`/readings/source/${sourceId}`, {
      params: { limit },
    });
    return res.data;
  },
  getHistory: async (params: { source_id?: number; is_anomaly?: boolean; scenario?: string; page?: number; limit?: number }) => {
    const res = await api.get('/readings/history', { params });
    return res.data;
  },
};

// Alerts Services
export const alertService = {
  list: async (params?: { source_id?: number; severity?: string; status?: string; limit?: number }): Promise<Alert[]> => {
    const res = await api.get('/alerts', { params });
    return res.data;
  },
  getStats: async (): Promise<AlertStats> => {
    const res = await api.get('/alerts/stats');
    return res.data;
  },
  acknowledge: async (id: number): Promise<Alert> => {
    const res = await api.put(`/alerts/${id}/acknowledge`);
    return res.data;
  },
  resolve: async (id: number): Promise<Alert> => {
    const res = await api.put(`/alerts/${id}/resolve`);
    return res.data;
  },
  clearAll: async (): Promise<{ status: string; resolved_count: number }> => {
    const res = await api.post('/alerts/clear-all');
    return res.data;
  },
};

// Simulation Services
export const simulationService = {
  getStatus: async (): Promise<SimulationStatus> => {
    const res = await api.get('/simulation/status');
    return res.data;
  },
  start: async (intervalSeconds?: number): Promise<any> => {
    const res = await api.post('/simulation/start', null, {
      params: { interval_seconds: intervalSeconds },
    });
    return res.data;
  },
  stop: async (): Promise<any> => {
    const res = await api.post('/simulation/stop');
    return res.data;
  },
  setInterval: async (seconds: number): Promise<any> => {
    const res = await api.post('/simulation/set-interval', null, {
      params: { seconds },
    });
    return res.data;
  },
  getScenarios: async (): Promise<ScenarioProfile[]> => {
    const res = await api.get('/simulation/scenarios');
    return res.data;
  },
  injectScenario: async (sourceId: number, scenario: string, durationTicks: number = 20): Promise<any> => {
    const res = await api.post('/simulation/inject-scenario', {
      source_id: sourceId,
      scenario,
      duration_ticks: durationTicks,
    });
    return res.data;
  },
  tickManual: async (): Promise<any> => {
    const res = await api.post('/simulation/tick-manual');
    return res.data;
  },
};

// Analytics Services
export const analyticsService = {
  getOverview: async (): Promise<AnalyticsOverview> => {
    const res = await api.get('/analytics/overview');
    return res.data;
  },
  getParameterTrends: async (sourceId?: number, limit: number = 60): Promise<TrendPoint[]> => {
    const res = await api.get('/analytics/parameter-trends', {
      params: { source_id: sourceId, limit },
    });
    return res.data;
  },
  getContaminationBreakdown: async (): Promise<ContaminationBreakdownItem[]> => {
    const res = await api.get('/analytics/contamination-breakdown');
    return res.data;
  },
  getCorrelation: async (): Promise<CorrelationData> => {
    const res = await api.get('/analytics/correlation');
    return res.data;
  },
};

// Reports Services
export const reportService = {
  downloadCsv: async (sourceId?: number) => {
    const res = await api.get('/reports/csv', {
      params: { source_id: sourceId },
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([res.data]));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `water_quality_report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  },
  downloadPdf: async (sourceId?: number) => {
    const res = await api.get('/reports/pdf', {
      params: { source_id: sourceId },
      responseType: 'blob',
    });
    const url = window.URL.createObjectURL(new Blob([res.data], { type: 'application/pdf' }));
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `water_quality_compliance_audit_${new Date().toISOString().slice(0, 10)}.pdf`);
    document.body.appendChild(link);
    link.click();
    link.remove();
  },
};

export default api;
