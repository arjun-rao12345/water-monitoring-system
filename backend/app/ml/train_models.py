import os
import joblib
import numpy as np
import pandas as pd
from pathlib import Path
from sklearn.preprocessing import StandardScaler
from sklearn.ensemble import IsolationForest, RandomForestClassifier
from sklearn.model_selection import train_test_split

MODEL_DIR = Path(__file__).resolve().parent / "saved_models"
MODEL_DIR.mkdir(parents=True, exist_ok=True)

def generate_synthetic_water_dataset(n_samples: int = 6000) -> tuple[pd.DataFrame, np.ndarray]:
    """
    Synthesizes realistic water chemistry data across 6 distinct profiles:
    0: Normal clean water
    1: Industrial chemical / acidic influx
    2: Agricultural fertilizer / nitrate runoff
    3: Sewage / organic wastewater leakage
    4: Pipeline corrosion / heavy silt
    5: Hypoxic / thermal degradation
    """
    np.random.seed(42)
    per_class = n_samples // 6

    # 0: Normal
    ph_0 = np.random.normal(7.2, 0.3, per_class)
    turb_0 = np.random.exponential(0.8, per_class) + 0.3
    tds_0 = np.random.normal(240.0, 45.0, per_class)
    temp_0 = np.random.normal(21.0, 2.5, per_class)
    do_0 = np.random.normal(7.8, 0.5, per_class)
    cond_0 = np.random.normal(320.0, 50.0, per_class)

    # 1: Industrial Chemical / Acidic
    ph_1 = np.concatenate([np.random.uniform(2.8, 5.2, per_class // 2), np.random.uniform(9.8, 12.0, per_class - per_class // 2)])
    turb_1 = np.random.uniform(12.0, 55.0, per_class)
    tds_1 = np.random.uniform(1100.0, 3200.0, per_class)
    temp_1 = np.random.normal(25.0, 4.0, per_class)
    do_1 = np.random.uniform(1.5, 4.8, per_class)
    cond_1 = np.random.uniform(1400.0, 3800.0, per_class)

    # 2: Agricultural Fertilizer Runoff
    ph_2 = np.random.normal(7.8, 0.4, per_class)
    turb_2 = np.random.uniform(8.0, 28.0, per_class)
    tds_2 = np.random.uniform(750.0, 1600.0, per_class)
    temp_2 = np.random.normal(24.0, 3.0, per_class)
    do_2 = np.random.uniform(2.5, 5.0, per_class)
    cond_2 = np.random.uniform(900.0, 1900.0, per_class)

    # 3: Sewage / Organic Wastewater
    ph_3 = np.random.normal(6.6, 0.5, per_class)
    turb_3 = np.random.uniform(18.0, 70.0, per_class)
    tds_3 = np.random.uniform(850.0, 2100.0, per_class)
    temp_3 = np.random.normal(26.0, 2.5, per_class)
    do_3 = np.random.uniform(0.8, 3.2, per_class) # Deep depletion of oxygen
    cond_3 = np.random.uniform(1100.0, 2400.0, per_class)

    # 4: Pipeline Rust / Heavy Silt
    ph_4 = np.random.normal(6.4, 0.3, per_class)
    turb_4 = np.random.uniform(10.0, 35.0, per_class)
    tds_4 = np.random.uniform(550.0, 950.0, per_class)
    temp_4 = np.random.normal(20.0, 2.0, per_class)
    do_4 = np.random.normal(6.2, 0.6, per_class)
    cond_4 = np.random.normal(650.0, 100.0, per_class)

    # 5: Hypoxic / Thermal Degradation
    ph_5 = np.random.normal(7.3, 0.4, per_class)
    turb_5 = np.random.uniform(2.0, 8.0, per_class)
    tds_5 = np.random.normal(380.0, 60.0, per_class)
    temp_5 = np.random.uniform(31.0, 42.0, per_class) # Heat shock
    do_5 = np.random.uniform(1.2, 3.8, per_class)
    cond_5 = np.random.normal(480.0, 80.0, per_class)

    ph = np.concatenate([ph_0, ph_1, ph_2, ph_3, ph_4, ph_5])
    turb = np.concatenate([turb_0, turb_1, turb_2, turb_3, turb_4, turb_5])
    tds = np.concatenate([tds_0, tds_1, tds_2, tds_3, tds_4, tds_5])
    temp = np.concatenate([temp_0, temp_1, temp_2, temp_3, temp_4, temp_5])
    do = np.concatenate([do_0, do_1, do_2, do_3, do_4, do_5])
    cond = np.concatenate([cond_0, cond_1, cond_2, cond_3, cond_4, cond_5])

    labels = np.array([0] * per_class + [1] * per_class + [2] * per_class + [3] * per_class + [4] * per_class + [5] * per_class)

    df = pd.DataFrame({
        "ph": np.clip(ph, 0.0, 14.0),
        "turbidity_ntu": np.clip(turb, 0.0, 200.0),
        "tds_ppm": np.clip(tds, 10.0, 5000.0),
        "temperature_c": np.clip(temp, 0.0, 55.0),
        "dissolved_oxygen_mg_l": np.clip(do, 0.0, 15.0),
        "conductivity_us_cm": np.clip(cond, 10.0, 8000.0),
    })

    return df, labels

def train_all_models():
    print("Generating synthetic water quality training dataset...")
    df, labels = generate_synthetic_water_dataset(n_samples=6000)
    X = df.values

    print("Fitting feature scaler...")
    scaler = StandardScaler()
    X_scaled = scaler.fit_transform(X)

    # Train Isolation Forest (anomaly detection: normal vs abnormal)
    print("Training Isolation Forest Anomaly Detector...")
    # Train primarily on normal data with slight contamination parameter
    normal_indices = np.where(labels == 0)[0]
    X_normal_scaled = X_scaled[normal_indices]
    
    # Mix in 8% outliers in training set
    outlier_indices = np.random.choice(np.where(labels > 0)[0], size=int(len(normal_indices) * 0.08), replace=False)
    X_iforest_train = np.vstack([X_normal_scaled, X_scaled[outlier_indices]])

    iforest = IsolationForest(
        n_estimators=150,
        contamination=0.08,
        random_state=42,
        n_jobs=-1
    )
    iforest.fit(X_iforest_train)

    # Train Contamination Classifier (Random Forest)
    print("Training Random Forest Contamination Classifier...")
    X_train, X_test, y_train, y_test = train_test_split(X_scaled, labels, test_size=0.2, random_state=42, stratify=labels)
    classifier = RandomForestClassifier(
        n_estimators=120,
        max_depth=12,
        random_state=42,
        n_jobs=-1
    )
    classifier.fit(X_train, y_train)
    acc = classifier.score(X_test, y_test)
    print(f"Classifier Test Accuracy: {acc * 100:.2f}%")

    # Save models
    joblib.dump(scaler, MODEL_DIR / "scaler.joblib")
    joblib.dump(iforest, MODEL_DIR / "isolation_forest.joblib")
    joblib.dump(classifier, MODEL_DIR / "contamination_classifier.joblib")
    print(f"Models saved successfully to {MODEL_DIR}")

if __name__ == "__main__":
    train_all_models()
