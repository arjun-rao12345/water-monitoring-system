import asyncio
import logging
import random
from datetime import datetime
from typing import Dict, Optional, Any
from sqlalchemy.orm import Session

from app.database import SessionLocal
from app.models import WaterSource, WaterReading, Alert
from app.simulation.scenarios import SCENARIO_PROFILES
from app.ml.anomaly_detector import anomaly_detector, WaterQualityIndex
from app.ml.contamination_classifier import contamination_classifier
from app.utils.websocket_manager import ws_manager

logger = logging.getLogger("uvicorn.error")

class SourceSimulationState:
    def __init__(self, source_id: int, scenario: str = "normal"):
        self.source_id = source_id
        self.scenario = scenario
        self.duration_ticks_remaining: Optional[int] = None
        self.fallback_scenario: str = "normal"
        
        # Initialize initial sensor state based on scenario
        profile = SCENARIO_PROFILES.get(scenario, SCENARIO_PROFILES["normal"])
        self.ph = (profile.ph_range[0] + profile.ph_range[1]) / 2.0
        self.turbidity = (profile.turbidity_range[0] + profile.turbidity_range[1]) / 2.0
        self.tds = (profile.tds_range[0] + profile.tds_range[1]) / 2.0
        self.temp = (profile.temp_range[0] + profile.temp_range[1]) / 2.0
        self.do = (profile.do_range[0] + profile.do_range[1]) / 2.0
        self.cond = (profile.cond_range[0] + profile.cond_range[1]) / 2.0

class WaterSimulationEngine:
    def __init__(self):
        self.is_running: bool = False
        self.interval_seconds: float = 3.0
        self.states: Dict[int, SourceSimulationState] = {}
        self.total_readings_generated: int = 0
        self._task: Optional[asyncio.Task] = None

    def start(self, interval_seconds: Optional[float] = None):
        if interval_seconds:
            self.interval_seconds = interval_seconds
        if not self.is_running:
            self.is_running = True
            self._task = asyncio.create_task(self._simulation_loop())
            logger.info("Water simulation engine started.")

    def stop(self):
        self.is_running = False
        if self._task and not self._task.done():
            self._task.cancel()
        logger.info("Water simulation engine stopped.")

    def set_source_scenario(self, source_id: int, scenario: str, duration_ticks: Optional[int] = None):
        if scenario not in SCENARIO_PROFILES:
            scenario = "normal"
        if source_id not in self.states:
            self.states[source_id] = SourceSimulationState(source_id, scenario)
        else:
            self.states[source_id].scenario = scenario
        
        self.states[source_id].duration_ticks_remaining = duration_ticks
        logger.info(f"Source {source_id} scenario set to '{scenario}' (duration: {duration_ticks} ticks)")

    def _mean_revert_step(self, current_val: float, target_range: tuple[float, float], rate: float = 0.25, noise_scale: float = 0.05) -> float:
        """
        Ornstein-Uhlenbeck style smooth transition towards the scenario target range with continuous Brownian jitter.
        """
        target_center = (target_range[0] + target_range[1]) / 2.0
        target_span = target_range[1] - target_range[0]
        drift = rate * (target_center - current_val)
        noise = random.gauss(0, target_span * noise_scale)
        new_val = current_val + drift + noise
        # Gently bound within slightly expanded envelope
        return float(max(target_range[0] - target_span * 0.1, min(target_range[1] + target_span * 0.1, new_val)))

    def step_source(self, source: WaterSource, db: Session) -> Optional[Dict[str, Any]]:
        state = self.states.get(source.id)
        if not state:
            state = SourceSimulationState(source.id, source.simulation_mode or "normal")
            self.states[source.id] = state

        # If source has a persistent simulation mode in DB, sync it
        if source.simulation_mode and state.scenario != source.simulation_mode and state.duration_ticks_remaining is None:
            state.scenario = source.simulation_mode

        profile = SCENARIO_PROFILES.get(state.scenario, SCENARIO_PROFILES["normal"])

        # Evolve readings smoothly
        state.ph = round(self._mean_revert_step(state.ph, profile.ph_range, rate=0.2, noise_scale=0.06), 2)
        state.turbidity = round(max(0.1, self._mean_revert_step(state.turbidity, profile.turbidity_range, rate=0.25, noise_scale=0.08)), 2)
        state.tds = round(max(10.0, self._mean_revert_step(state.tds, profile.tds_range, rate=0.2, noise_scale=0.05)), 1)
        state.temp = round(self._mean_revert_step(state.temp, profile.temp_range, rate=0.15, noise_scale=0.04), 1)
        state.do = round(max(0.2, self._mean_revert_step(state.do, profile.do_range, rate=0.2, noise_scale=0.07)), 2)
        state.cond = round(max(20.0, self._mean_revert_step(state.cond, profile.cond_range, rate=0.2, noise_scale=0.06)), 1)

        # Handle transient duration injection
        if state.duration_ticks_remaining is not None:
            state.duration_ticks_remaining -= 1
            if state.duration_ticks_remaining <= 0:
                state.scenario = state.fallback_scenario
                state.duration_ticks_remaining = None
                source.simulation_mode = state.fallback_scenario
                db.commit()

        # 1. Compute Water Quality Index (WQI)
        wqi, wqi_status = WaterQualityIndex.calculate(
            ph=state.ph,
            turbidity=state.turbidity,
            tds=state.tds,
            do=state.do,
            cond=state.cond,
            temp=state.temp
        )

        # 2. Run AI Anomaly Detection (Isolation Forest)
        is_anomaly, anomaly_score = anomaly_detector.predict(
            ph=state.ph,
            turbidity=state.turbidity,
            tds=state.tds,
            temp=state.temp,
            do=state.do,
            cond=state.cond
        )

        # 3. Run AI Contamination Classification (Random Forest)
        contam_type, contam_risk = contamination_classifier.predict(
            ph=state.ph,
            turbidity=state.turbidity,
            tds=state.tds,
            temp=state.temp,
            do=state.do,
            cond=state.cond
        )

        # Save reading to Database
        now = datetime.utcnow()
        reading = WaterReading(
            source_id=source.id,
            timestamp=now,
            ph=state.ph,
            turbidity_ntu=state.turbidity,
            tds_ppm=state.tds,
            temperature_c=state.temp,
            dissolved_oxygen_mg_l=state.do,
            conductivity_us_cm=state.cond,
            wqi=wqi,
            wqi_status=wqi_status,
            is_anomaly=is_anomaly,
            anomaly_score=anomaly_score,
            contamination_risk=contam_risk,
            contamination_type=contam_type,
            scenario=state.scenario
        )
        db.add(reading)
        db.flush()

        # Update source status accordingly
        if contam_risk >= 70.0 or wqi < 40.0:
            source.status = "contaminated"
        elif contam_risk >= 35.0 or is_anomaly or wqi < 70.0:
            source.status = "warning"
        else:
            source.status = "active"

        # 4. Generate Contamination Alerts if thresholds breached
        new_alerts = []

        # Check critical / warning thresholds
        if state.ph < 6.5 or state.ph > 8.5:
            severity = "CRITICAL" if (state.ph < 5.5 or state.ph > 9.5) else "HIGH"
            msg = f"Abnormal pH level detected: {state.ph} (Safe standard: 6.5 - 8.5). Potential chemical or acid influx."
            new_alerts.append(Alert(
                source_id=source.id,
                reading_id=reading.id,
                timestamp=now,
                severity=severity,
                parameter="pH",
                value=state.ph,
                threshold_min=6.5,
                threshold_max=8.5,
                message=msg
            ))

        if state.turbidity > 5.0:
            severity = "CRITICAL" if state.turbidity > 20.0 else ("HIGH" if state.turbidity > 10.0 else "MEDIUM")
            msg = f"High turbidity detected: {state.turbidity} NTU (Standard limit: < 5.0 NTU). Indicates suspended particulates, runoff or silt."
            new_alerts.append(Alert(
                source_id=source.id,
                reading_id=reading.id,
                timestamp=now,
                severity=severity,
                parameter="Turbidity",
                value=state.turbidity,
                threshold_min=0.0,
                threshold_max=5.0,
                message=msg
            ))

        if state.tds > 500.0:
            severity = "CRITICAL" if state.tds > 1500.0 else ("HIGH" if state.tds > 900.0 else "MEDIUM")
            msg = f"Elevated TDS: {state.tds} ppm (Acceptable limit: 500 ppm). High dissolved mineral / effluent content."
            new_alerts.append(Alert(
                source_id=source.id,
                reading_id=reading.id,
                timestamp=now,
                severity=severity,
                parameter="TDS",
                value=state.tds,
                threshold_min=0.0,
                threshold_max=500.0,
                message=msg
            ))

        if state.do < 5.0:
            severity = "CRITICAL" if state.do < 3.0 else "HIGH"
            msg = f"Dangerous Oxygen Depletion: {state.do} mg/L (Safe limit: >= 5.0 mg/L). Indicates organic waste or rapid bacterial respiration."
            new_alerts.append(Alert(
                source_id=source.id,
                reading_id=reading.id,
                timestamp=now,
                severity=severity,
                parameter="Dissolved Oxygen",
                value=state.do,
                threshold_min=5.0,
                threshold_max=14.0,
                message=msg
            ))

        if is_anomaly and contam_risk >= 50.0:
            new_alerts.append(Alert(
                source_id=source.id,
                reading_id=reading.id,
                timestamp=now,
                severity="CRITICAL" if contam_risk >= 80.0 else "HIGH",
                parameter="AI Contamination Signature",
                value=contam_risk,
                threshold_min=0.0,
                threshold_max=50.0,
                message=f"AI Isolation Forest flagged multivariate anomaly! Classified signature: '{contam_type}' with {contam_risk}% contamination risk."
            ))

        # Avoid alert floods: add at most 2 highest priority alerts per source reading tick
        alert_dicts = []
        if new_alerts:
            new_alerts.sort(key=lambda a: {"CRITICAL": 0, "HIGH": 1, "MEDIUM": 2, "LOW": 3}.get(a.severity, 4))
            for alert in new_alerts[:2]:
                db.add(alert)
                db.flush()
                alert_dicts.append({
                    "id": alert.id,
                    "source_id": alert.source_id,
                    "source_name": source.name,
                    "reading_id": alert.reading_id,
                    "timestamp": alert.timestamp.isoformat(),
                    "severity": alert.severity,
                    "parameter": alert.parameter,
                    "value": alert.value,
                    "threshold_min": alert.threshold_min,
                    "threshold_max": alert.threshold_max,
                    "message": alert.message,
                    "status": alert.status
                })

        db.commit()
        self.total_readings_generated += 1

        reading_dict = {
            "id": reading.id,
            "source_id": source.id,
            "source_name": source.name,
            "source_code": source.code,
            "source_type": source.source_type,
            "timestamp": reading.timestamp.isoformat(),
            "ph": reading.ph,
            "turbidity_ntu": reading.turbidity_ntu,
            "tds_ppm": reading.tds_ppm,
            "temperature_c": reading.temperature_c,
            "dissolved_oxygen_mg_l": reading.dissolved_oxygen_mg_l,
            "conductivity_us_cm": reading.conductivity_us_cm,
            "wqi": reading.wqi,
            "wqi_status": reading.wqi_status,
            "is_anomaly": reading.is_anomaly,
            "anomaly_score": reading.anomaly_score,
            "contamination_risk": reading.contamination_risk,
            "contamination_type": reading.contamination_type,
            "scenario": reading.scenario,
            "source_status": source.status,
            "alerts": alert_dicts
        }
        return reading_dict

    async def _simulation_loop(self):
        while self.is_running:
            try:
                db = SessionLocal()
                try:
                    sources = db.query(WaterSource).filter(WaterSource.is_active == True).all()
                    updates = []
                    for source in sources:
                        reading_data = self.step_source(source, db)
                        if reading_data:
                            updates.append(reading_data)

                    if updates:
                        # Broadcast via WebSocket
                        await ws_manager.broadcast({
                            "type": "SIMULATION_TICK",
                            "readings": updates,
                            "timestamp": datetime.utcnow().isoformat(),
                            "total_generated": self.total_readings_generated
                        })
                finally:
                    db.close()
            except asyncio.CancelledError:
                break
            except Exception as e:
                logger.error(f"Error in simulation loop: {e}", exc_info=True)

            await asyncio.sleep(self.interval_seconds)

simulation_engine = WaterSimulationEngine()
