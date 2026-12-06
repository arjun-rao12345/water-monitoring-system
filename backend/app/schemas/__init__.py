from datetime import datetime
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field

# ----------------- User Schemas -----------------
class UserBase(BaseModel):
    username: str
    email: str
    full_name: Optional[str] = None
    role: Optional[str] = "operator"

class UserCreate(UserBase):
    password: str = Field(..., min_length=4)

class UserLogin(BaseModel):
    username: str
    password: str

class UserResponse(UserBase):
    id: int
    is_active: bool
    created_at: datetime

    class Config:
        from_attributes = True

class Token(BaseModel):
    access_token: str
    token_type: str
    user: UserResponse

class TokenData(BaseModel):
    username: Optional[str] = None
    role: Optional[str] = None

# ----------------- Water Source Schemas -----------------
class WaterSourceBase(BaseModel):
    name: str
    code: str
    source_type: str
    location: str
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    capacity_liters: Optional[float] = 50000.0
    status: Optional[str] = "active"
    simulation_mode: Optional[str] = "normal"
    is_active: Optional[bool] = True

class WaterSourceCreate(WaterSourceBase):
    pass

class WaterSourceUpdate(BaseModel):
    name: Optional[str] = None
    code: Optional[str] = None
    source_type: Optional[str] = None
    location: Optional[str] = None
    latitude: Optional[float] = None
    longitude: Optional[float] = None
    capacity_liters: Optional[float] = None
    status: Optional[str] = None
    simulation_mode: Optional[str] = None
    is_active: Optional[bool] = None

class WaterSourceResponse(WaterSourceBase):
    id: int
    created_at: datetime
    updated_at: datetime
    latest_reading: Optional["WaterReadingResponse"] = None
    active_alerts_count: Optional[int] = 0

    class Config:
        from_attributes = True

# ----------------- Water Reading Schemas -----------------
class WaterReadingBase(BaseModel):
    ph: float
    turbidity_ntu: float
    tds_ppm: float
    temperature_c: float
    dissolved_oxygen_mg_l: float
    conductivity_us_cm: float

class WaterReadingResponse(WaterReadingBase):
    id: int
    source_id: int
    source_name: Optional[str] = None
    timestamp: datetime
    wqi: float
    wqi_status: str
    is_anomaly: bool
    anomaly_score: float
    contamination_risk: float
    contamination_type: str
    scenario: str

    class Config:
        from_attributes = True

# ----------------- Alert Schemas -----------------
class AlertBase(BaseModel):
    source_id: int
    severity: str
    parameter: str
    value: Optional[float] = None
    threshold_min: Optional[float] = None
    threshold_max: Optional[float] = None
    message: str

class AlertResponse(AlertBase):
    id: int
    reading_id: Optional[int] = None
    source_name: Optional[str] = None
    timestamp: datetime
    status: str
    resolved_by: Optional[str] = None
    resolved_at: Optional[datetime] = None

    class Config:
        from_attributes = True

class AlertUpdate(BaseModel):
    status: str  # "ACKNOWLEDGED", "RESOLVED"
    resolved_by: Optional[str] = None

class AlertStats(BaseModel):
    total: int
    new_count: int
    acknowledged_count: int
    resolved_count: int
    critical_count: int
    high_count: int
    medium_count: int
    low_count: int

# ----------------- Simulation Schemas -----------------
class SimulationStatus(BaseModel):
    is_running: bool
    interval_seconds: float
    total_sources: int
    active_sources: int
    readings_generated_count: int
    active_scenarios: Dict[str, str]

class SimulationControl(BaseModel):
    action: str  # "start", "stop", "reset"
    interval_seconds: Optional[float] = None

class ScenarioInjection(BaseModel):
    source_id: int
    scenario: str  # "normal", "warning", "industrial_discharge", "agricultural_runoff", "sewage_leak", "pipe_corrosion", "acidification"
    duration_ticks: Optional[int] = 20

# ----------------- Analytics & Reports Schemas -----------------
class ParameterStats(BaseModel):
    current: float
    min: float
    max: float
    avg: float
    unit: str
    status: str  # "Normal", "Warning", "Critical"

class AnalyticsOverview(BaseModel):
    wqi_avg: float
    wqi_status: str
    total_sources: int
    healthy_sources: int
    warning_sources: int
    contaminated_sources: int
    anomaly_rate_percent: float
    total_alerts_24h: int
    parameters: Dict[str, ParameterStats]

# ----------------- Threshold Configuration Schemas -----------------
class ThresholdBase(BaseModel):
    parameter: str
    display_name: str
    unit: Optional[str] = None
    min_value: Optional[float] = None
    max_value: Optional[float] = None
    severity: Optional[str] = "HIGH"
    is_enabled: Optional[bool] = True

class ThresholdCreate(ThresholdBase):
    pass

class ThresholdUpdate(BaseModel):
    display_name: Optional[str] = None
    unit: Optional[str] = None
    min_value: Optional[float] = None
    max_value: Optional[float] = None
    severity: Optional[str] = None
    is_enabled: Optional[bool] = None

class ThresholdResponse(ThresholdBase):
    id: int
    updated_by: Optional[str] = None
    updated_at: datetime

    class Config:
        from_attributes = True

# ----------------- Inspection Record Schemas -----------------
class InspectionCreate(BaseModel):
    source_id: int
    title: str
    notes: str
    status: Optional[str] = "OPEN"

class InspectionUpdate(BaseModel):
    title: Optional[str] = None
    notes: Optional[str] = None
    status: Optional[str] = None

class InspectionResponse(BaseModel):
    id: int
    source_id: int
    source_name: Optional[str] = None
    author_username: str
    title: str
    notes: str
    status: str
    created_at: datetime
    updated_at: datetime

    class Config:
        from_attributes = True

# ----------------- Audit Log Schemas -----------------
class AuditLogResponse(BaseModel):
    id: int
    username: str
    role: str
    action: str
    entity: Optional[str] = None
    entity_id: Optional[str] = None
    details: Optional[str] = None
    timestamp: datetime

    class Config:
        from_attributes = True
