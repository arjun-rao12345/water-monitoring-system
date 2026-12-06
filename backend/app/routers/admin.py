from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Dict, Any
from datetime import datetime, timezone, timedelta

from app.database import get_db
from app.models import User, WaterSource, WaterReading, Alert, ThresholdSetting
from app.schemas import (
    UserResponse,
    ThresholdCreate,
    ThresholdUpdate,
    ThresholdResponse,
)
from app.auth.security import get_current_admin
from app.simulation.engine import simulation_engine
from app.utils.audit import log_action

router = APIRouter(prefix="/admin", tags=["Admin Dashboard"])

@router.get("/overview")
def get_admin_dashboard_metrics(
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    total_users = db.query(User).count()
    admins_count = db.query(User).filter(User.role == "admin").count()
    operators_count = db.query(User).filter(User.role == "operator").count()
    viewers_count = db.query(User).filter(User.role == "viewer").count()

    total_sources = db.query(WaterSource).count()
    active_sources = db.query(WaterSource).filter(WaterSource.is_active == True).count()
    normal_sources = db.query(WaterSource).filter(WaterSource.status == "active").count()
    warning_sources = db.query(WaterSource).filter(WaterSource.status == "warning").count()
    contaminated_sources = db.query(WaterSource).filter(WaterSource.status == "contaminated").count()
    sources_requiring_attention = warning_sources + contaminated_sources

    # In our software architecture, each active water source operates a dedicated simulated multi-sensor telemetry device
    active_devices = active_sources

    # Critical & active alerts
    critical_alerts = db.query(Alert).filter(Alert.severity == "CRITICAL", Alert.status != "RESOLVED").count()
    high_alerts = db.query(Alert).filter(Alert.severity == "HIGH", Alert.status != "RESOLVED").count()
    total_active_alerts = db.query(Alert).filter(Alert.status != "RESOLVED").count()

    # Recent readings for fleet-wide parameter stats
    recent_readings = db.query(WaterReading).order_by(WaterReading.timestamp.desc()).limit(100).all()
    if recent_readings:
        avg_ph = round(sum(r.ph for r in recent_readings) / len(recent_readings), 2)
        avg_turb = round(sum(r.turbidity_ntu for r in recent_readings) / len(recent_readings), 2)
        avg_tds = round(sum(r.tds_ppm for r in recent_readings) / len(recent_readings), 1)
        avg_temp = round(sum(r.temperature_c for r in recent_readings) / len(recent_readings), 1)
        avg_do = round(sum(r.dissolved_oxygen_mg_l for r in recent_readings) / len(recent_readings), 2)
        avg_cond = round(sum(r.conductivity_us_cm for r in recent_readings) / len(recent_readings), 1)
        avg_wqi = round(sum(r.wqi for r in recent_readings) / len(recent_readings), 1)
        anomalies_detected = sum(1 for r in recent_readings if r.is_anomaly)
    else:
        avg_ph, avg_turb, avg_tds, avg_temp, avg_do, avg_cond, avg_wqi, anomalies_detected = (
            7.2, 1.4, 250.0, 22.0, 7.5, 320.0, 84.0, 0
        )

    # Determine status label
    if avg_wqi >= 85:
        wqi_status = "Excellent"
    elif avg_wqi >= 70:
        wqi_status = "Good"
    elif avg_wqi >= 50:
        wqi_status = "Fair"
    elif avg_wqi >= 30:
        wqi_status = "Poor"
    else:
        wqi_status = "Very Poor"

    return {
        "total_users": total_users,
        "users_by_role": {
            "admin": admins_count,
            "operator": operators_count,
            "viewer": viewers_count,
        },
        "total_sources": total_sources,
        "active_sources": active_sources,
        "active_devices": active_devices,
        "normal_sources": normal_sources,
        "sources_requiring_attention": sources_requiring_attention,
        "warning_sources": warning_sources,
        "contaminated_sources": contaminated_sources,
        "critical_alerts_count": critical_alerts,
        "high_alerts_count": high_alerts,
        "total_active_alerts": total_active_alerts,
        "simulation_running": simulation_engine.is_running,
        "simulation_interval": simulation_engine.interval_seconds,
        "total_readings_generated": simulation_engine.total_readings_generated,
        "fleet_parameters": {
            "ph": {"value": avg_ph, "unit": "pH", "safe_range": "6.5 - 8.5", "status": "Normal" if 6.5 <= avg_ph <= 8.5 else "Abnormal"},
            "turbidity": {"value": avg_turb, "unit": "NTU", "safe_range": "< 5.0", "status": "Normal" if avg_turb <= 5.0 else "Warning"},
            "tds": {"value": avg_tds, "unit": "ppm", "safe_range": "< 500", "status": "Normal" if avg_tds <= 500 else "Warning"},
            "temperature": {"value": avg_temp, "unit": "°C", "safe_range": "15.0 - 28.0", "status": "Normal" if 15.0 <= avg_temp <= 28.0 else "Warning"},
            "dissolved_oxygen": {"value": avg_do, "unit": "mg/L", "safe_range": ">= 5.0", "status": "Normal" if avg_do >= 5.0 else "Critical"},
            "conductivity": {"value": avg_cond, "unit": "µS/cm", "safe_range": "< 800", "status": "Normal" if avg_cond <= 800 else "Warning"},
            "wqi": {"value": avg_wqi, "status": wqi_status},
        },
        "anomalies_detected_last_100": anomalies_detected,
    }

@router.get("/users", response_model=List[UserResponse])
def get_all_users(
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    return db.query(User).order_by(User.id.asc()).all()

@router.put("/users/{user_id}/role")
def update_user_role(
    user_id: int,
    new_role: str,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    if new_role not in ["admin", "operator", "viewer"]:
        raise HTTPException(status_code=400, detail="Invalid role. Must be 'admin', 'operator', or 'viewer'")

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    previous_role = user.role
    user.role = new_role
    db.commit()

    log_action(db, current_admin, "user.update_role", "user", user.id,
               f"Changed role for '{user.username}' from '{previous_role}' to '{new_role}'")
    return {"status": "success", "user_id": user.id, "username": user.username, "new_role": user.role}

@router.delete("/users/{user_id}")
def delete_user(
    user_id: int,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    if user_id == current_admin.id:
        raise HTTPException(status_code=400, detail="Cannot delete your own active administrator account")

    user = db.query(User).filter(User.id == user_id).first()
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    username, role = user.username, user.role
    db.delete(user)
    db.commit()

    log_action(db, current_admin, "user.delete", "user", user_id,
               f"Deleted user '{username}' (role: {role})")
    return {"status": "success", "deleted_user_id": user_id}

# ----------------- Threshold Configuration (Admin only) -----------------
@router.get("/thresholds", response_model=List[ThresholdResponse])
def list_thresholds(
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    return db.query(ThresholdSetting).order_by(ThresholdSetting.id.asc()).all()

@router.post("/thresholds", response_model=ThresholdResponse, status_code=201)
def create_threshold(
    threshold_in: ThresholdCreate,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    if threshold_in.severity and threshold_in.severity.upper() not in ["LOW", "MEDIUM", "HIGH", "CRITICAL"]:
        raise HTTPException(status_code=400, detail="Invalid severity")
    if db.query(ThresholdSetting).filter(ThresholdSetting.parameter == threshold_in.parameter).first():
        raise HTTPException(status_code=400, detail="A threshold for this parameter already exists")

    threshold = ThresholdSetting(
        parameter=threshold_in.parameter,
        display_name=threshold_in.display_name,
        unit=threshold_in.unit,
        min_value=threshold_in.min_value,
        max_value=threshold_in.max_value,
        severity=(threshold_in.severity or "HIGH").upper(),
        is_enabled=threshold_in.is_enabled if threshold_in.is_enabled is not None else True,
        updated_by=current_admin.username,
    )
    db.add(threshold)
    db.commit()
    db.refresh(threshold)

    log_action(db, current_admin, "threshold.create", "threshold", threshold.id,
               f"Created threshold for '{threshold.parameter}'")
    return threshold

@router.put("/thresholds/{threshold_id}", response_model=ThresholdResponse)
def update_threshold(
    threshold_id: int,
    threshold_in: ThresholdUpdate,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    threshold = db.query(ThresholdSetting).filter(ThresholdSetting.id == threshold_id).first()
    if not threshold:
        raise HTTPException(status_code=404, detail="Threshold not found")

    update_data = threshold_in.dict(exclude_unset=True)
    if "severity" in update_data and update_data["severity"]:
        if update_data["severity"].upper() not in ["LOW", "MEDIUM", "HIGH", "CRITICAL"]:
            raise HTTPException(status_code=400, detail="Invalid severity")
        update_data["severity"] = update_data["severity"].upper()

    for field, val in update_data.items():
        setattr(threshold, field, val)
    threshold.updated_by = current_admin.username
    threshold.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(threshold)

    log_action(db, current_admin, "threshold.update", "threshold", threshold.id,
               f"Updated threshold for '{threshold.parameter}'")
    return threshold

@router.delete("/thresholds/{threshold_id}")
def delete_threshold(
    threshold_id: int,
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    threshold = db.query(ThresholdSetting).filter(ThresholdSetting.id == threshold_id).first()
    if not threshold:
        raise HTTPException(status_code=404, detail="Threshold not found")

    parameter = threshold.parameter
    db.delete(threshold)
    db.commit()

    log_action(db, current_admin, "threshold.delete", "threshold", threshold_id,
               f"Deleted threshold for '{parameter}'")
    return {"status": "success", "deleted_threshold_id": threshold_id}

# ----------------- System Settings (Admin only) -----------------
@router.get("/system-settings")
def get_system_settings(
    current_admin: User = Depends(get_current_admin),
    db: Session = Depends(get_db)
):
    from app.config import settings as app_settings

    return {
        "project_name": app_settings.PROJECT_NAME,
        "version": app_settings.VERSION,
        "api_prefix": app_settings.API_V1_STR,
        "access_token_expire_minutes": app_settings.ACCESS_TOKEN_EXPIRE_MINUTES,
        "simulation": {
            "is_running": simulation_engine.is_running,
            "interval_seconds": simulation_engine.interval_seconds,
            "total_readings_generated": simulation_engine.total_readings_generated,
            "auto_simulation_enabled": app_settings.AUTO_SIMULATION_ENABLED,
        },
        "database": {
            "dialect": db.bind.dialect.name if db.bind is not None else "unknown",
        },
        "counts": {
            "users": db.query(User).count(),
            "sources": db.query(WaterSource).count(),
            "readings": db.query(WaterReading).count(),
            "alerts": db.query(Alert).count(),
            "thresholds": db.query(ThresholdSetting).count(),
        },
        "roles": {
            "admin": "Full system access",
            "operator": "Manage sources, simulations, alerts and inspections",
            "viewer": "Read-only access to records, analytics, reports and audit logs",
        },
    }
