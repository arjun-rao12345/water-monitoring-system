from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List, Optional
from datetime import datetime

from app.database import get_db
from app.models import WaterSource, WaterReading, Alert, User
from app.schemas import (
    WaterSourceCreate,
    WaterSourceUpdate,
    WaterSourceResponse,
    WaterReadingResponse
)
from app.auth.security import get_current_user, get_current_operator
from app.simulation.engine import simulation_engine
from app.simulation.scenarios import SCENARIO_PROFILES
from app.utils.audit import log_action

router = APIRouter(prefix="/sources", tags=["Water Sources"])

@router.get("", response_model=List[WaterSourceResponse])
def list_water_sources(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    sources = db.query(WaterSource).order_id_asc if hasattr(WaterSource, 'order_id_asc') else db.query(WaterSource).order_by(WaterSource.id.asc()).all()
    results = []
    for s in sources:
        latest = db.query(WaterReading).filter(WaterReading.source_id == s.id).order_by(WaterReading.timestamp.desc()).first()
        active_alerts = db.query(Alert).filter(Alert.source_id == s.id, Alert.status != "RESOLVED").count()
        
        latest_schema = None
        if latest:
            latest_schema = WaterReadingResponse(
                id=latest.id,
                source_id=latest.source_id,
                source_name=s.name,
                timestamp=latest.timestamp,
                ph=latest.ph,
                turbidity_ntu=latest.turbidity_ntu,
                tds_ppm=latest.tds_ppm,
                temperature_c=latest.temperature_c,
                dissolved_oxygen_mg_l=latest.dissolved_oxygen_mg_l,
                conductivity_us_cm=latest.conductivity_us_cm,
                wqi=latest.wqi,
                wqi_status=latest.wqi_status,
                is_anomaly=latest.is_anomaly,
                anomaly_score=latest.anomaly_score,
                contamination_risk=latest.contamination_risk,
                contamination_type=latest.contamination_type,
                scenario=latest.scenario
            )

        resp = WaterSourceResponse(
            id=s.id,
            name=s.name,
            code=s.code,
            source_type=s.source_type,
            location=s.location,
            latitude=s.latitude,
            longitude=s.longitude,
            capacity_liters=s.capacity_liters,
            status=s.status,
            simulation_mode=s.simulation_mode,
            is_active=s.is_active,
            created_at=s.created_at,
            updated_at=s.updated_at,
            latest_reading=latest_schema,
            active_alerts_count=active_alerts
        )
        results.append(resp)
    return results

@router.post("", response_model=WaterSourceResponse, status_code=status.HTTP_201_CREATED)
def create_water_source(
    source_in: WaterSourceCreate,
    current_user: User = Depends(get_current_operator),
    db: Session = Depends(get_db)
):
    if db.query(WaterSource).filter(WaterSource.code == source_in.code).first():
        raise HTTPException(status_code=400, detail="Water source code already exists")

    new_source = WaterSource(
        name=source_in.name,
        code=source_in.code,
        source_type=source_in.source_type,
        location=source_in.location,
        latitude=source_in.latitude,
        longitude=source_in.longitude,
        capacity_liters=source_in.capacity_liters or 50000.0,
        status="active",
        simulation_mode=source_in.simulation_mode or "normal",
        is_active=source_in.is_active if source_in.is_active is not None else True
    )
    db.add(new_source)
    db.commit()
    db.refresh(new_source)

    log_action(db, current_user, "source.create", "water_source", new_source.id,
               f"Created water source '{new_source.name}' ({new_source.code})")

    # Initialize simulation state for new source
    simulation_engine.set_source_scenario(new_source.id, new_source.simulation_mode or "normal")

    # Generate an initial reading immediately
    simulation_engine.step_source(new_source, db)

    return WaterSourceResponse(
        id=new_source.id,
        name=new_source.name,
        code=new_source.code,
        source_type=new_source.source_type,
        location=new_source.location,
        latitude=new_source.latitude,
        longitude=new_source.longitude,
        capacity_liters=new_source.capacity_liters,
        status=new_source.status,
        simulation_mode=new_source.simulation_mode,
        is_active=new_source.is_active,
        created_at=new_source.created_at,
        updated_at=new_source.updated_at,
        latest_reading=None,
        active_alerts_count=0
    )

@router.get("/{source_id}", response_model=WaterSourceResponse)
def get_water_source(source_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    s = db.query(WaterSource).filter(WaterSource.id == source_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Water source not found")

    latest = db.query(WaterReading).filter(WaterReading.source_id == s.id).order_by(WaterReading.timestamp.desc()).first()
    active_alerts = db.query(Alert).filter(Alert.source_id == s.id, Alert.status != "RESOLVED").count()

    latest_schema = None
    if latest:
        latest_schema = WaterReadingResponse(
            id=latest.id,
            source_id=latest.source_id,
            source_name=s.name,
            timestamp=latest.timestamp,
            ph=latest.ph,
            turbidity_ntu=latest.turbidity_ntu,
            tds_ppm=latest.tds_ppm,
            temperature_c=latest.temperature_c,
            dissolved_oxygen_mg_l=latest.dissolved_oxygen_mg_l,
            conductivity_us_cm=latest.conductivity_us_cm,
            wqi=latest.wqi,
            wqi_status=latest.wqi_status,
            is_anomaly=latest.is_anomaly,
            anomaly_score=latest.anomaly_score,
            contamination_risk=latest.contamination_risk,
            contamination_type=latest.contamination_type,
            scenario=latest.scenario
        )

    return WaterSourceResponse(
        id=s.id,
        name=s.name,
        code=s.code,
        source_type=s.source_type,
        location=s.location,
        latitude=s.latitude,
        longitude=s.longitude,
        capacity_liters=s.capacity_liters,
        status=s.status,
        simulation_mode=s.simulation_mode,
        is_active=s.is_active,
        created_at=s.created_at,
        updated_at=s.updated_at,
        latest_reading=latest_schema,
        active_alerts_count=active_alerts
    )

@router.put("/{source_id}", response_model=WaterSourceResponse)
def update_water_source(
    source_id: int,
    source_update: WaterSourceUpdate,
    current_user: User = Depends(get_current_operator),
    db: Session = Depends(get_db)
):
    s = db.query(WaterSource).filter(WaterSource.id == source_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Water source not found")

    for field, val in source_update.dict(exclude_unset=True).items():
        setattr(s, field, val)

    s.updated_at = datetime.utcnow()
    db.commit()
    db.refresh(s)

    log_action(db, current_user, "source.update", "water_source", s.id,
               f"Updated water source '{s.name}' ({s.code})")

    if source_update.simulation_mode:
        simulation_engine.set_source_scenario(s.id, source_update.simulation_mode)

    return get_water_source(source_id=s.id, db=db)

@router.delete("/{source_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_water_source(
    source_id: int,
    current_user: User = Depends(get_current_operator),
    db: Session = Depends(get_db)
):
    s = db.query(WaterSource).filter(WaterSource.id == source_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Water source not found")

    src_name, src_code = s.name, s.code
    db.delete(s)
    db.commit()
    if source_id in simulation_engine.states:
        del simulation_engine.states[source_id]

    log_action(db, current_user, "source.delete", "water_source", source_id,
               f"Deleted water source '{src_name}' ({src_code})")
    return None

@router.post("/{source_id}/toggle-active")
def toggle_source_active(
    source_id: int,
    current_user: User = Depends(get_current_operator),
    db: Session = Depends(get_db)
):
    s = db.query(WaterSource).filter(WaterSource.id == source_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Water source not found")

    s.is_active = not s.is_active
    s.updated_at = datetime.utcnow()
    db.commit()

    log_action(db, current_user, "source.toggle_active", "water_source", s.id,
               f"Set source '{s.name}' active={s.is_active}")
    return {"id": s.id, "is_active": s.is_active, "name": s.name}

@router.post("/{source_id}/set-scenario")
def set_source_scenario(
    source_id: int,
    scenario: str,
    duration_ticks: Optional[int] = None,
    current_user: User = Depends(get_current_operator),
    db: Session = Depends(get_db)
):
    s = db.query(WaterSource).filter(WaterSource.id == source_id).first()
    if not s:
        raise HTTPException(status_code=404, detail="Water source not found")

    if scenario not in SCENARIO_PROFILES:
        raise HTTPException(status_code=400, detail=f"Invalid scenario. Available: {list(SCENARIO_PROFILES.keys())}")

    s.simulation_mode = scenario
    s.updated_at = datetime.utcnow()
    db.commit()

    simulation_engine.set_source_scenario(source_id, scenario, duration_ticks=duration_ticks)

    log_action(db, current_user, "source.set_scenario", "water_source", s.id,
               f"Injected scenario '{scenario}' on '{s.name}'")
    return {
        "status": "success",
        "source_id": s.id,
        "name": s.name,
        "scenario": scenario,
        "duration_ticks": duration_ticks
    }
