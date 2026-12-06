from fastapi import APIRouter, Depends, Query, HTTPException
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime

from app.database import get_db
from app.models import WaterReading, WaterSource, User
from app.schemas import WaterReadingResponse
from app.auth.security import get_current_user

router = APIRouter(prefix="/readings", tags=["Water Readings"])

@router.get("/latest", response_model=List[WaterReadingResponse])
def get_latest_readings(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    sources = db.query(WaterSource).filter(WaterSource.is_active == True).all()
    results = []
    for s in sources:
        r = db.query(WaterReading).filter(WaterReading.source_id == s.id).order_by(WaterReading.timestamp.desc()).first()
        if r:
            results.append(WaterReadingResponse(
                id=r.id,
                source_id=r.source_id,
                source_name=s.name,
                timestamp=r.timestamp,
                ph=r.ph,
                turbidity_ntu=r.turbidity_ntu,
                tds_ppm=r.tds_ppm,
                temperature_c=r.temperature_c,
                dissolved_oxygen_mg_l=r.dissolved_oxygen_mg_l,
                conductivity_us_cm=r.conductivity_us_cm,
                wqi=r.wqi,
                wqi_status=r.wqi_status,
                is_anomaly=r.is_anomaly,
                anomaly_score=r.anomaly_score,
                contamination_risk=r.contamination_risk,
                contamination_type=r.contamination_type,
                scenario=r.scenario
            ))
    return results

@router.get("/source/{source_id}", response_model=List[WaterReadingResponse])
def get_source_readings(
    source_id: int,
    limit: int = Query(50, ge=1, le=500),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    source = db.query(WaterSource).filter(WaterSource.id == source_id).first()
    if not source:
        raise HTTPException(status_code=404, detail="Water source not found")

    readings = (
        db.query(WaterReading)
        .filter(WaterReading.source_id == source_id)
        .order_by(WaterReading.timestamp.desc())
        .limit(limit)
        .all()
    )

    # Return chronological order (oldest to newest) for chart plotting
    readings.reverse()

    return [
        WaterReadingResponse(
            id=r.id,
            source_id=r.source_id,
            source_name=source.name,
            timestamp=r.timestamp,
            ph=r.ph,
            turbidity_ntu=r.turbidity_ntu,
            tds_ppm=r.tds_ppm,
            temperature_c=r.temperature_c,
            dissolved_oxygen_mg_l=r.dissolved_oxygen_mg_l,
            conductivity_us_cm=r.conductivity_us_cm,
            wqi=r.wqi,
            wqi_status=r.wqi_status,
            is_anomaly=r.is_anomaly,
            anomaly_score=r.anomaly_score,
            contamination_risk=r.contamination_risk,
            contamination_type=r.contamination_type,
            scenario=r.scenario
        )
        for r in readings
    ]

@router.get("/history")
def get_readings_history(
    source_id: Optional[int] = None,
    is_anomaly: Optional[bool] = None,
    scenario: Optional[str] = None,
    page: int = Query(1, ge=1),
    limit: int = Query(25, ge=1, le=200),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db)
):
    query = db.query(WaterReading, WaterSource.name.label("source_name")).join(
        WaterSource, WaterReading.source_id == WaterSource.id
    )

    if source_id:
        query = query.filter(WaterReading.source_id == source_id)
    if is_anomaly is not None:
        query = query.filter(WaterReading.is_anomaly == is_anomaly)
    if scenario:
        query = query.filter(WaterReading.scenario == scenario)

    total_count = query.count()
    offset = (page - 1) * limit
    items = query.order_by(WaterReading.timestamp.desc()).offset(offset).limit(limit).all()

    data = []
    for r, s_name in items:
        data.append({
            "id": r.id,
            "source_id": r.source_id,
            "source_name": s_name,
            "timestamp": r.timestamp.isoformat(),
            "ph": r.ph,
            "turbidity_ntu": r.turbidity_ntu,
            "tds_ppm": r.tds_ppm,
            "temperature_c": r.temperature_c,
            "dissolved_oxygen_mg_l": r.dissolved_oxygen_mg_l,
            "conductivity_us_cm": r.conductivity_us_cm,
            "wqi": r.wqi,
            "wqi_status": r.wqi_status,
            "is_anomaly": r.is_anomaly,
            "anomaly_score": r.anomaly_score,
            "contamination_risk": r.contamination_risk,
            "contamination_type": r.contamination_type,
            "scenario": r.scenario
        })

    return {
        "total": total_count,
        "page": page,
        "limit": limit,
        "total_pages": (total_count + limit - 1) // limit if total_count > 0 else 1,
        "items": data
    }
