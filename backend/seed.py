import random
from datetime import datetime, timedelta, timezone
from sqlalchemy.orm import Session

from app.database import SessionLocal, Base, engine
from app.models import User, WaterSource, WaterReading, Alert, ThresholdSetting
from app.auth.security import get_password_hash, verify_password
from app.ml.anomaly_detector import anomaly_detector, WaterQualityIndex
from app.ml.contamination_classifier import contamination_classifier
from app.simulation.scenarios import SCENARIO_PROFILES

DEFAULT_SOURCES = [
    {
        "name": "Central Municipal Borewell #4",
        "code": "BW-04-NORTH",
        "source_type": "borewell",
        "location": "North Suburb Aquifer Zone, Sector 12",
        "latitude": 28.6139,
        "longitude": 77.2090,
        "capacity_liters": 120000.0,
        "status": "active",
        "simulation_mode": "normal"
    },
    {
        "name": "Riverside Raw Intake Station",
        "code": "RIV-INTAKE-01",
        "source_type": "river_intake",
        "location": "Yamuna River Bank Pumping Station #2",
        "latitude": 28.6353,
        "longitude": 77.2250,
        "capacity_liters": 500000.0,
        "status": "warning",
        "simulation_mode": "warning"
    },
    {
        "name": "District General Public Tap System",
        "code": "PUB-TAP-09",
        "source_type": "public_tap",
        "location": "Market Square Community Hydrant, Ward 5",
        "latitude": 28.6289,
        "longitude": 77.2065,
        "capacity_liters": 30000.0,
        "status": "active",
        "simulation_mode": "normal"
    },
    {
        "name": "Elevated Distribution Reservoir Tank",
        "code": "RES-ELEV-03",
        "source_type": "water_tank",
        "location": "Hilltop Water Tower Complex",
        "latitude": 28.6415,
        "longitude": 77.1950,
        "capacity_liters": 350000.0,
        "status": "active",
        "simulation_mode": "normal"
    },
    {
        "name": "Industrial Belt Deep RO Treatment Plant",
        "code": "RO-PLANT-02",
        "source_type": "ro_plant",
        "location": "Industrial Park Phase 1 Treatment Facility",
        "latitude": 28.5900,
        "longitude": 77.3000,
        "capacity_liters": 250000.0,
        "status": "contaminated",
        "simulation_mode": "industrial_discharge"
    },
    {
        "name": "Southern Agriculture Zone Tube Well",
        "code": "AGRI-WELL-07",
        "source_type": "borewell",
        "location": "Rural Farmland Irrigation Reservoir, Gate 3",
        "latitude": 28.5200,
        "longitude": 77.1800,
        "capacity_liters": 80000.0,
        "status": "warning",
        "simulation_mode": "agricultural_runoff"
    }
]

DEFAULT_THRESHOLDS = [
    ("ph", "pH Level", "pH", 6.5, 8.5, "HIGH"),
    ("turbidity_ntu", "Turbidity", "NTU", 0.0, 5.0, "HIGH"),
    ("tds_ppm", "Total Dissolved Solids", "ppm", 0.0, 500.0, "MEDIUM"),
    ("temperature_c", "Temperature", "°C", 15.0, 28.0, "LOW"),
    ("dissolved_oxygen_mg_l", "Dissolved Oxygen", "mg/L", 5.0, 14.0, "HIGH"),
    ("conductivity_us_cm", "Conductivity", "µS/cm", 100.0, 800.0, "MEDIUM"),
]

def ensure_default_thresholds(db: Session):
    """Seed the regulatory threshold configuration if it is empty. Existing rows are never modified."""
    if db.query(ThresholdSetting).count() > 0:
        return
    for parameter, display_name, unit, min_value, max_value, severity in DEFAULT_THRESHOLDS:
        db.add(ThresholdSetting(
            parameter=parameter,
            display_name=display_name,
            unit=unit,
            min_value=min_value,
            max_value=max_value,
            severity=severity,
            is_enabled=True,
            updated_by="system",
        ))
    db.commit()
    print("Seeded default threshold configuration.")

def ensure_default_accounts(db: Session):
    accounts = [
        ("admin", "admin@aquatrust.com", "System Administrator", "admin123", "admin"),
        ("operator", "operator@aquatrust.com", "Water Quality Engineer", "operator123", "operator"),
        ("viewer", "viewer@aquatrust.com", "Compliance Auditor", "viewer123", "viewer"),
    ]
    for username, email, full_name, password, role in accounts:
        user = db.query(User).filter(User.username == username).first()
        if not user:
            user = User(
                username=username,
                email=email,
                full_name=full_name,
                hashed_password=get_password_hash(password),
                role=role,
                is_active=True
            )
            db.add(user)
            db.commit()
            print(f"Created account: {username} ({role})")
        else:
            # Ensure valid password, email, and active status
            user.email = email
            user.full_name = full_name
            user.role = role
            user.is_active = True
            if not verify_password(password, user.hashed_password):
                user.hashed_password = get_password_hash(password)
                print(f"Updated password hash for: {username}")
            db.commit()

def seed_database():
    Base.metadata.create_all(bind=engine)
    db = SessionLocal()
    try:
        ensure_default_accounts(db)
        ensure_default_thresholds(db)

        # Seed Default Water Sources if none exist
        if db.query(WaterSource).count() == 0:
            print("Seeding default water sources...")
            source_objs = []
            for s in DEFAULT_SOURCES:
                src = WaterSource(**s)
                db.add(src)
                db.flush()
                source_objs.append(src)
            db.commit()

            print("Generating initial 24-hour historical baseline readings & alerts...")
            now = datetime.now(timezone.utc)
            
            for src in source_objs:
                profile = SCENARIO_PROFILES.get(src.simulation_mode, SCENARIO_PROFILES["normal"])
                # Generate 48 readings over past 24 hours (every 30 mins)
                for i in range(48, 0, -1):
                    reading_time = now - timedelta(minutes=i * 30)
                    
                    ph = round(random.uniform(profile.ph_range[0], profile.ph_range[1]), 2)
                    turb = round(random.uniform(profile.turbidity_range[0], profile.turbidity_range[1]), 2)
                    tds = round(random.uniform(profile.tds_range[0], profile.tds_range[1]), 1)
                    temp = round(random.uniform(profile.temp_range[0], profile.temp_range[1]), 1)
                    do = round(random.uniform(profile.do_range[0], profile.do_range[1]), 2)
                    cond = round(random.uniform(profile.cond_range[0], profile.cond_range[1]), 1)

                    wqi, wqi_status = WaterQualityIndex.calculate(ph, turb, tds, do, cond, temp)
                    is_anomaly, anomaly_score = anomaly_detector.predict(ph, turb, tds, temp, do, cond)
                    contam_type, contam_risk = contamination_classifier.predict(ph, turb, tds, temp, do, cond)

                    reading = WaterReading(
                        source_id=src.id,
                        timestamp=reading_time,
                        ph=ph,
                        turbidity_ntu=turb,
                        tds_ppm=tds,
                        temperature_c=temp,
                        dissolved_oxygen_mg_l=do,
                        conductivity_us_cm=cond,
                        wqi=wqi,
                        wqi_status=wqi_status,
                        is_anomaly=is_anomaly,
                        anomaly_score=anomaly_score,
                        contamination_risk=contam_risk,
                        contamination_type=contam_type,
                        scenario=src.simulation_mode
                    )
                    db.add(reading)
                    db.flush()

                    if (is_anomaly or contam_risk > 60) and random.random() < 0.25:
                        severity = "CRITICAL" if contam_risk > 80 else "HIGH"
                        alert = Alert(
                            source_id=src.id,
                            reading_id=reading.id,
                            timestamp=reading_time,
                            severity=severity,
                            parameter="AI Contamination Signature" if is_anomaly else "Turbidity",
                            value=turb if not is_anomaly else contam_risk,
                            threshold_min=0.0,
                            threshold_max=5.0 if not is_anomaly else 50.0,
                            message=f"Detected abnormal water quality in {src.name}: {contam_type} (Risk: {contam_risk}%).",
                            status="ACKNOWLEDGED" if i > 10 else "NEW"
                        )
                        db.add(alert)

            db.commit()
            print("Database seeded with sample data successfully.")
    finally:
        db.close()

if __name__ == "__main__":
    seed_database()
