from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session
from sqlalchemy import func
from datetime import datetime, timedelta
from typing import Optional, List, Dict, Any
import pandas as pd
import numpy as np

from app.database import get_db
from app.models import WaterReading, WaterSource, Alert, User
from app.auth.security import get_current_user

router = APIRouter(prefix="/analytics", tags=["Analytics"])

@router.get("/overview")
def get_analytics_overview(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    total_sources = db.query(WaterSource).count()
    healthy_sources = db.query(WaterSource).filter(WaterSource.status == "active").count()
    warning_sources = db.query(WaterSource).filter(WaterSource.status == "warning").count()
    contaminated_sources = db.query(WaterSource).filter(WaterSource.status == "contaminated").count()

    cutoff_24h = datetime.utcnow() - timedelta(hours=24)
    total_readings_24h = db.query(WaterReading).filter(WaterReading.timestamp >= cutoff_24h).count()
    anomaly_count_24h = db.query(WaterReading).filter(
        WaterReading.timestamp >= cutoff_24h,
        WaterReading.is_anomaly == True
    ).count()

    anomaly_rate = round((anomaly_count_24h / total_readings_24h * 100.0), 2) if total_readings_24h > 0 else 0.0
    alerts_24h = db.query(Alert).filter(Alert.timestamp >= cutoff_24h).count()

    # Get recent readings to compute current averages and min/max
    recent_readings = db.query(WaterReading).order_by(WaterReading.timestamp.desc()).limit(200).all()

    if recent_readings:
        df = pd.DataFrame([{
            "ph": r.ph,
            "turbidity": r.turbidity_ntu,
            "tds": r.tds_ppm,
            "temp": r.temperature_c,
            "do": r.dissolved_oxygen_mg_l,
            "cond": r.conductivity_us_cm,
            "wqi": r.wqi
        } for r in recent_readings])

        avg_wqi = round(float(df["wqi"].mean()), 1)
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

        def param_stat(series, unit, safe_min, safe_max):
            curr = float(series.iloc[0])
            avg = float(series.mean())
            mn = float(series.min())
            mx = float(series.max())
            status = "Normal"
            if curr < safe_min or curr > safe_max:
                status = "Critical" if (curr < safe_min * 0.8 or curr > safe_max * 1.4) else "Warning"
            return {
                "current": round(curr, 2),
                "avg": round(avg, 2),
                "min": round(mn, 2),
                "max": round(mx, 2),
                "unit": unit,
                "status": status
            }

        parameters = {
            "ph": param_stat(df["ph"], "pH", 6.5, 8.5),
            "turbidity": param_stat(df["turbidity"], "NTU", 0.0, 5.0),
            "tds": param_stat(df["tds"], "ppm", 0.0, 500.0),
            "do": param_stat(df["do"], "mg/L", 5.0, 14.0),
            "temp": param_stat(df["temp"], "°C", 15.0, 28.0),
            "conductivity": param_stat(df["cond"], "µS/cm", 100.0, 800.0),
        }
    else:
        avg_wqi = 85.0
        wqi_status = "Good"
        parameters = {
            "ph": {"current": 7.2, "avg": 7.2, "min": 6.8, "max": 7.6, "unit": "pH", "status": "Normal"},
            "turbidity": {"current": 1.2, "avg": 1.2, "min": 0.5, "max": 2.0, "unit": "NTU", "status": "Normal"},
            "tds": {"current": 250.0, "avg": 250.0, "min": 200.0, "max": 300.0, "unit": "ppm", "status": "Normal"},
            "do": {"current": 7.8, "avg": 7.8, "min": 7.0, "max": 8.5, "unit": "mg/L", "status": "Normal"},
            "temp": {"current": 22.0, "avg": 22.0, "min": 20.0, "max": 24.0, "unit": "°C", "status": "Normal"},
            "conductivity": {"current": 320.0, "avg": 320.0, "min": 280.0, "max": 360.0, "unit": "µS/cm", "status": "Normal"},
        }

    return {
        "wqi_avg": avg_wqi,
        "wqi_status": wqi_status,
        "total_sources": total_sources,
        "healthy_sources": healthy_sources,
        "warning_sources": warning_sources,
        "contaminated_sources": contaminated_sources,
        "anomaly_rate_percent": anomaly_rate,
        "total_alerts_24h": alerts_24h,
        "parameters": parameters
    }

@router.get("/parameter-trends")
def get_parameter_trends(
    source_id: Optional[int] = None,
    limit: int = Query(60, ge=10, le=300),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(WaterReading)
    if source_id:
        query = query.filter(WaterReading.source_id == source_id)

    readings = query.order_by(WaterReading.timestamp.desc()).limit(limit).all()
    readings.reverse()

    return [
        {
            "id": r.id,
            "timestamp": r.timestamp.strftime("%H:%M:%S"),
            "ph": r.ph,
            "turbidity": r.turbidity_ntu,
            "tds": r.tds_ppm,
            "temperature": r.temperature_c,
            "do": r.dissolved_oxygen_mg_l,
            "conductivity": r.conductivity_us_cm,
            "wqi": r.wqi,
            "is_anomaly": r.is_anomaly,
            "contamination_risk": r.contamination_risk,
            "scenario": r.scenario
        }
        for r in readings
    ]

@router.get("/contamination-breakdown")
def get_contamination_breakdown(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    readings = db.query(WaterReading.contamination_type).order_by(WaterReading.timestamp.desc()).limit(500).all()
    if not readings:
        return []

    types = [r[0] for r in readings if r[0]]
    series = pd.Series(types).value_counts()
    
    return [
        {"name": name, "count": int(count), "percentage": round(float(count / len(types) * 100.0), 1)}
        for name, count in series.items()
    ]

@router.get("/correlation")
def get_correlation_matrix(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    readings = db.query(WaterReading).order_by(WaterReading.timestamp.desc()).limit(300).all()
    if len(readings) < 10:
        return {"columns": [], "matrix": []}

    df = pd.DataFrame([{
        "pH": r.ph,
        "Turbidity": r.turbidity_ntu,
        "TDS": r.tds_ppm,
        "DO": r.dissolved_oxygen_mg_l,
        "Temp": r.temperature_c,
        "Conductivity": r.conductivity_us_cm,
        "WQI": r.wqi
    } for r in readings])

    corr = df.corr().round(2)
    columns = list(corr.columns)
    matrix = corr.values.tolist()

    return {
        "columns": columns,
        "matrix": matrix
    }
