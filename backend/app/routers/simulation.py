from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import Dict, Any, Optional

from app.database import get_db
from app.models import WaterSource, User
from app.schemas import SimulationStatus, SimulationControl, ScenarioInjection
from app.auth.security import get_current_user, get_current_operator
from app.simulation.engine import simulation_engine
from app.simulation.scenarios import SCENARIO_PROFILES
from app.utils.audit import log_action

router = APIRouter(prefix="/simulation", tags=["Simulation Control"])

@router.get("/status", response_model=SimulationStatus)
def get_simulation_status(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    total_sources = db.query(WaterSource).count()
    active_sources = db.query(WaterSource).filter(WaterSource.is_active == True).count()
    
    scenarios = {}
    for s_id, state in simulation_engine.states.items():
        scenarios[str(s_id)] = state.scenario

    return SimulationStatus(
        is_running=simulation_engine.is_running,
        interval_seconds=simulation_engine.interval_seconds,
        total_sources=total_sources,
        active_sources=active_sources,
        readings_generated_count=simulation_engine.total_readings_generated,
        active_scenarios=scenarios
    )

@router.post("/start")
def start_simulation(
    interval_seconds: Optional[float] = None,
    current_user: User = Depends(get_current_operator),
    db: Session = Depends(get_db)
):
    simulation_engine.start(interval_seconds=interval_seconds)
    log_action(db, current_user, "simulation.start", "simulation", None,
               f"Started simulation engine (interval={simulation_engine.interval_seconds}s)")
    return {
        "status": "started",
        "is_running": simulation_engine.is_running,
        "interval_seconds": simulation_engine.interval_seconds
    }

@router.post("/stop")
def stop_simulation(current_user: User = Depends(get_current_operator), db: Session = Depends(get_db)):
    simulation_engine.stop()
    log_action(db, current_user, "simulation.stop", "simulation", None, "Stopped simulation engine")
    return {
        "status": "stopped",
        "is_running": simulation_engine.is_running
    }

@router.post("/set-interval")
def set_interval(
    seconds: float,
    current_user: User = Depends(get_current_operator),
    db: Session = Depends(get_db)
):
    if seconds < 0.5 or seconds > 60.0:
        raise HTTPException(status_code=400, detail="Interval must be between 0.5 and 60 seconds")
    simulation_engine.interval_seconds = seconds
    log_action(db, current_user, "simulation.set_interval", "simulation", None,
               f"Set simulation interval to {seconds}s")
    return {"status": "updated", "interval_seconds": seconds}

@router.get("/scenarios")
def list_available_scenarios(current_user: User = Depends(get_current_user)):
    return [
        {
            "id": key,
            "name": prof.name,
            "description": prof.description,
            "severity": prof.severity,
            "ranges": {
                "ph": prof.ph_range,
                "turbidity_ntu": prof.turbidity_range,
                "tds_ppm": prof.tds_range,
                "temperature_c": prof.temp_range,
                "dissolved_oxygen_mg_l": prof.do_range,
                "conductivity_us_cm": prof.cond_range
            }
        }
        for key, prof in SCENARIO_PROFILES.items()
    ]

@router.post("/inject-scenario")
def inject_scenario(
    injection: ScenarioInjection,
    current_user: User = Depends(get_current_operator),
    db: Session = Depends(get_db)
):
    source = db.query(WaterSource).filter(WaterSource.id == injection.source_id).first()
    if not source:
        raise HTTPException(status_code=404, detail="Water source not found")

    if injection.scenario not in SCENARIO_PROFILES:
        raise HTTPException(status_code=400, detail="Unknown scenario profile")

    source.simulation_mode = injection.scenario
    db.commit()

    simulation_engine.set_source_scenario(
        source_id=source.id,
        scenario=injection.scenario,
        duration_ticks=injection.duration_ticks
    )

    # Immediately advance one tick so the user sees results immediately
    result = simulation_engine.step_source(source, db)

    log_action(db, current_user, "simulation.inject_scenario", "water_source", source.id,
               f"Injected scenario '{injection.scenario}' on '{source.name}' "
               f"(duration={injection.duration_ticks} ticks)")

    return {
        "status": "injected",
        "source_id": source.id,
        "source_name": source.name,
        "scenario": injection.scenario,
        "duration_ticks": injection.duration_ticks,
        "latest_reading": result
    }

@router.post("/tick-manual")
def manual_tick(
    current_user: User = Depends(get_current_operator),
    db: Session = Depends(get_db)
):
    sources = db.query(WaterSource).filter(WaterSource.is_active == True).all()
    results = []
    for s in sources:
        reading = simulation_engine.step_source(s, db)
        if reading:
            results.append(reading)

    log_action(db, current_user, "simulation.manual_tick", "simulation", None,
               f"Triggered manual tick across {len(results)} active sources")

    return {
        "status": "success",
        "tick_count": len(results),
        "readings": results
    }
