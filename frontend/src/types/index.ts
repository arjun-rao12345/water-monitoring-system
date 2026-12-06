export interface User {
  id: number;
  username: string;
  email: string;
  full_name?: string;
  role: 'admin' | 'operator' | 'viewer';
  is_active: boolean;
  created_at: string;
}

export interface AuthResponse {
  access_token: string;
  token_type: string;
  user: User;
}

export interface WaterReading {
  id: number;
  source_id: number;
  source_name?: string;
  source_code?: string;
  source_type?: string;
  timestamp: string;
  ph: number;
  turbidity_ntu: number;
  tds_ppm: number;
  temperature_c: number;
  dissolved_oxygen_mg_l: number;
  conductivity_us_cm: number;
  wqi: number;
  wqi_status: 'Excellent' | 'Good' | 'Fair' | 'Poor' | 'Very Poor';
  is_anomaly: boolean;
  anomaly_score: number;
  contamination_risk: number;
  contamination_type: string;
  scenario: string;
}

export interface WaterSource {
  id: number;
  name: string;
  code: string;
  source_type: 'borewell' | 'public_tap' | 'water_tank' | 'river_intake' | 'ro_plant' | 'distribution_reservoir';
  location: string;
  latitude?: number;
  longitude?: number;
  capacity_liters?: number;
  status: 'active' | 'warning' | 'contaminated' | 'maintenance';
  simulation_mode: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  latest_reading?: WaterReading;
  active_alerts_count: number;
}

export interface Alert {
  id: number;
  source_id: number;
  source_name?: string;
  reading_id?: number;
  timestamp: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  parameter: string;
  value?: number;
  threshold_min?: number;
  threshold_max?: number;
  message: string;
  status: 'NEW' | 'ACKNOWLEDGED' | 'RESOLVED';
  resolved_by?: string;
  resolved_at?: string;
}

export interface AlertStats {
  total: number;
  new_count: number;
  acknowledged_count: number;
  resolved_count: number;
  critical_count: number;
  high_count: number;
  medium_count: number;
  low_count: number;
}

export interface SimulationStatus {
  is_running: boolean;
  interval_seconds: number;
  total_sources: number;
  active_sources: number;
  readings_generated_count: number;
  active_scenarios: Record<string, string>;
}

export interface ScenarioProfile {
  id: string;
  name: string;
  description: string;
  severity: string;
  ranges: {
    ph: [number, number];
    turbidity_ntu: [number, number];
    tds_ppm: [number, number];
    temperature_c: [number, number];
    dissolved_oxygen_mg_l: [number, number];
    conductivity_us_cm: [number, number];
  };
}

export interface ParameterStat {
  current: number;
  min: number;
  max: number;
  avg: number;
  unit: string;
  status: 'Normal' | 'Warning' | 'Critical';
}

export interface AnalyticsOverview {
  wqi_avg: number;
  wqi_status: string;
  total_sources: number;
  healthy_sources: number;
  warning_sources: number;
  contaminated_sources: number;
  anomaly_rate_percent: number;
  total_alerts_24h: number;
  parameters: Record<string, ParameterStat>;
}

export interface TrendPoint {
  id: number;
  timestamp: string;
  ph: number;
  turbidity: number;
  tds: number;
  temperature: number;
  do: number;
  conductivity: number;
  wqi: number;
  is_anomaly: boolean;
  contamination_risk: number;
  scenario: string;
}

export interface ContaminationBreakdownItem {
  name: string;
  count: number;
  percentage: number;
}

export interface CorrelationData {
  columns: string[];
  matrix: number[][];
}

export interface ThresholdSetting {
  id: number;
  parameter: string;
  display_name: string;
  unit?: string;
  min_value?: number;
  max_value?: number;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  is_enabled: boolean;
  updated_by?: string;
  updated_at: string;
}

export interface InspectionRecord {
  id: number;
  source_id: number;
  source_name?: string;
  author_username: string;
  title: string;
  notes: string;
  status: 'OPEN' | 'IN_PROGRESS' | 'RESOLVED';
  created_at: string;
  updated_at: string;
}

export interface AuditLogEntry {
  id: number;
  username: string;
  role: string;
  action: string;
  entity?: string;
  entity_id?: string;
  details?: string;
  timestamp: string;
}

export interface SystemSettings {
  project_name: string;
  version: string;
  api_prefix: string;
  access_token_expire_minutes: number;
  simulation: {
    is_running: boolean;
    interval_seconds: number;
    total_readings_generated: number;
    auto_simulation_enabled: boolean;
  };
  database: {
    dialect: string;
  };
  counts: {
    users: number;
    sources: number;
    readings: number;
    alerts: number;
    thresholds: number;
  };
  roles: Record<string, string>;
}

export interface AdminOverview {
  total_users: number;
  users_by_role: {
    admin: number;
    operator: number;
    viewer: number;
  };
  total_sources: number;
  active_sources: number;
  active_devices: number;
  normal_sources: number;
  sources_requiring_attention: number;
  warning_sources: number;
  contaminated_sources: number;
  critical_alerts_count: number;
  high_alerts_count: number;
  total_active_alerts: number;
  simulation_running: boolean;
  simulation_interval: number;
  total_readings_generated: number;
  fleet_parameters: {
    ph: { value: number; unit: string; safe_range: string; status: string };
    turbidity: { value: number; unit: string; safe_range: string; status: string };
    tds: { value: number; unit: string; safe_range: string; status: string };
    temperature: { value: number; unit: string; safe_range: string; status: string };
    dissolved_oxygen: { value: number; unit: string; safe_range: string; status: string };
    conductivity: { value: number; unit: string; safe_range: string; status: string };
    wqi: { value: number; status: string };
  };
  anomalies_detected_last_100: number;
}
