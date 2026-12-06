from datetime import datetime
from sqlalchemy import Column, Integer, String, Float, Boolean, DateTime, ForeignKey, Text
from sqlalchemy.orm import relationship
from app.database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), unique=True, index=True, nullable=False)
    email = Column(String(100), unique=True, index=True, nullable=False)
    full_name = Column(String(100), nullable=True)
    hashed_password = Column(String(255), nullable=False)
    role = Column(String(20), default="operator")  # "admin", "operator", "viewer"
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)

class WaterSource(Base):
    __tablename__ = "water_sources"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String(100), nullable=False)
    code = Column(String(30), unique=True, index=True, nullable=False)
    source_type = Column(String(50), nullable=False)  # "borewell", "public_tap", "water_tank", "river_intake", "ro_plant", "distribution_reservoir"
    location = Column(String(150), nullable=False)
    latitude = Column(Float, nullable=True)
    longitude = Column(Float, nullable=True)
    capacity_liters = Column(Float, nullable=True, default=50000.0)
    status = Column(String(30), default="active")  # "active", "warning", "contaminated", "maintenance"
    simulation_mode = Column(String(50), default="normal")  # "normal", "warning", "industrial_discharge", "agricultural_runoff", "sewage_leak", "pipe_corrosion", "acidification"
    is_active = Column(Boolean, default=True)
    created_at = Column(DateTime, default=datetime.utcnow)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    readings = relationship("WaterReading", back_populates="source", cascade="all, delete-orphan")
    alerts = relationship("Alert", back_populates="source", cascade="all, delete-orphan")

class WaterReading(Base):
    __tablename__ = "water_readings"

    id = Column(Integer, primary_key=True, index=True)
    source_id = Column(Integer, ForeignKey("water_sources.id", ondelete="CASCADE"), nullable=False, index=True)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    
    # Core Water Quality Parameters
    ph = Column(Float, nullable=False)                    # Standard: 6.5 - 8.5
    turbidity_ntu = Column(Float, nullable=False)         # NTU: Standard < 5.0 (ideal < 1.0)
    tds_ppm = Column(Float, nullable=False)               # ppm (mg/L): Standard < 500
    temperature_c = Column(Float, nullable=False)         # °C: Typical 15 - 28 °C
    dissolved_oxygen_mg_l = Column(Float, nullable=False) # mg/L: Standard > 5.0
    conductivity_us_cm = Column(Float, nullable=False)    # µS/cm: Standard < 800

    # AI / WQI Computed Outputs
    wqi = Column(Float, nullable=False)                   # Water Quality Index (0 - 100)
    wqi_status = Column(String(30), nullable=False)       # Excellent, Good, Fair, Poor, Very Poor
    is_anomaly = Column(Boolean, default=False, index=True)
    anomaly_score = Column(Float, default=0.0)            # Normalized anomaly score from Isolation Forest
    contamination_risk = Column(Float, default=0.0)       # 0% - 100%
    contamination_type = Column(String(100), default="None")
    scenario = Column(String(50), default="normal")

    source = relationship("WaterSource", back_populates="readings")
    alerts = relationship("Alert", back_populates="reading")

class Alert(Base):
    __tablename__ = "alerts"

    id = Column(Integer, primary_key=True, index=True)
    source_id = Column(Integer, ForeignKey("water_sources.id", ondelete="CASCADE"), nullable=False, index=True)
    reading_id = Column(Integer, ForeignKey("water_readings.id", ondelete="SET NULL"), nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
    severity = Column(String(20), nullable=False, index=True)  # "LOW", "MEDIUM", "HIGH", "CRITICAL"
    parameter = Column(String(50), nullable=False)
    value = Column(Float, nullable=True)
    threshold_min = Column(Float, nullable=True)
    threshold_max = Column(Float, nullable=True)
    message = Column(Text, nullable=False)
    status = Column(String(20), default="NEW", index=True)     # "NEW", "ACKNOWLEDGED", "RESOLVED"
    resolved_by = Column(String(50), nullable=True)
    resolved_at = Column(DateTime, nullable=True)

    source = relationship("WaterSource", back_populates="alerts")
    reading = relationship("WaterReading", back_populates="alerts")

class ThresholdSetting(Base):
    __tablename__ = "threshold_settings"

    id = Column(Integer, primary_key=True, index=True)
    parameter = Column(String(50), unique=True, index=True, nullable=False)  # e.g. "ph", "turbidity_ntu"
    display_name = Column(String(80), nullable=False)
    unit = Column(String(20), nullable=True)
    min_value = Column(Float, nullable=True)   # NULL = no lower bound
    max_value = Column(Float, nullable=True)   # NULL = no upper bound
    severity = Column(String(20), default="HIGH")  # "LOW", "MEDIUM", "HIGH", "CRITICAL"
    is_enabled = Column(Boolean, default=True)
    updated_by = Column(String(50), nullable=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

class InspectionRecord(Base):
    __tablename__ = "inspection_records"

    id = Column(Integer, primary_key=True, index=True)
    source_id = Column(Integer, ForeignKey("water_sources.id", ondelete="CASCADE"), nullable=False, index=True)
    author_username = Column(String(50), nullable=False)
    title = Column(String(150), nullable=False)
    notes = Column(Text, nullable=False)
    status = Column(String(20), default="OPEN", index=True)  # "OPEN", "IN_PROGRESS", "RESOLVED"
    created_at = Column(DateTime, default=datetime.utcnow, index=True)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    source = relationship("WaterSource")

class AuditLog(Base):
    __tablename__ = "audit_logs"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String(50), nullable=False, index=True)
    role = Column(String(20), nullable=False)
    action = Column(String(80), nullable=False, index=True)
    entity = Column(String(50), nullable=True)
    entity_id = Column(String(50), nullable=True)
    details = Column(Text, nullable=True)
    timestamp = Column(DateTime, default=datetime.utcnow, index=True)
