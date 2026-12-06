import os
import joblib
import numpy as np
from pathlib import Path

MODEL_DIR = Path(__file__).resolve().parent / "saved_models"
MODEL_DIR.mkdir(parents=True, exist_ok=True)

IFOREST_PATH = MODEL_DIR / "isolation_forest.joblib"
SCALER_PATH = MODEL_DIR / "scaler.joblib"

class WaterQualityIndex:
    """
    Weighted Arithmetic Water Quality Index (WQI) based on WHO & Central Pollution Control Board guidelines.
    Parameters evaluated:
    - pH (Ideal: 7.0, Permissible: 6.5 - 8.5)
    - Turbidity (Ideal: 0 NTU, Permissible: 5 NTU)
    - TDS (Ideal: 0 ppm, Permissible: 500 ppm)
    - Dissolved Oxygen (Ideal: 9.0 mg/L, Permissible: >= 5.0 mg/L)
    - Conductivity (Ideal: 0 µS/cm, Permissible: 800 µS/cm)
    - Temperature (Ideal: 20 °C, Permissible: 15 - 28 °C)
    """

    @staticmethod
    def calculate(ph: float, turbidity: float, tds: float, do: float, cond: float, temp: float) -> tuple[float, str]:
        # Sub-index q_i for each parameter (0 to 100, where 100 is ideal, 0 is worst)
        # 1. pH sub-index
        if 6.5 <= ph <= 8.5:
            # Optimal band: 7.0 is 100%
            q_ph = 100.0 - (abs(ph - 7.0) / 1.5) * 20.0
        elif ph < 6.5:
            q_ph = max(0.0, 80.0 - ((6.5 - ph) / 3.0) * 80.0)
        else: # ph > 8.5
            q_ph = max(0.0, 80.0 - ((ph - 8.5) / 3.0) * 80.0)

        # 2. Turbidity sub-index (0 is ideal, 5 is acceptable, > 25 is terrible)
        if turbidity <= 1.0:
            q_turb = 100.0 - (turbidity / 1.0) * 10.0
        elif turbidity <= 5.0:
            q_turb = 90.0 - ((turbidity - 1.0) / 4.0) * 25.0
        else:
            q_turb = max(0.0, 65.0 - ((turbidity - 5.0) / 30.0) * 65.0)

        # 3. TDS sub-index (0-300 ideal, 500 standard, > 1500 severe)
        if tds <= 300.0:
            q_tds = 100.0 - (tds / 300.0) * 10.0
        elif tds <= 500.0:
            q_tds = 90.0 - ((tds - 300.0) / 200.0) * 20.0
        elif tds <= 1000.0:
            q_tds = 70.0 - ((tds - 500.0) / 500.0) * 35.0
        else:
            q_tds = max(0.0, 35.0 - ((tds - 1000.0) / 1500.0) * 35.0)

        # 4. Dissolved Oxygen sub-index (>= 7.5 ideal, 5.0 standard, < 3.0 severe hypoxia)
        if do >= 7.5:
            q_do = min(100.0, 90.0 + ((do - 7.5) / 2.5) * 10.0)
        elif do >= 5.0:
            q_do = 70.0 + ((do - 5.0) / 2.5) * 20.0
        elif do >= 3.0:
            q_do = 35.0 + ((do - 3.0) / 2.0) * 35.0
        else:
            q_do = max(0.0, (do / 3.0) * 35.0)

        # 5. Electrical Conductivity (µS/cm) (200-500 good, 800 standard, > 1500 high)
        if cond <= 500.0:
            q_cond = 100.0 - (cond / 500.0) * 15.0
        elif cond <= 800.0:
            q_cond = 85.0 - ((cond - 500.0) / 300.0) * 20.0
        elif cond <= 1500.0:
            q_cond = 65.0 - ((cond - 800.0) / 700.0) * 35.0
        else:
            q_cond = max(0.0, 30.0 - ((cond - 1500.0) / 1500.0) * 30.0)

        # 6. Temperature (°C)
        if 18.0 <= temp <= 25.0:
            q_temp = 95.0
        elif 15.0 <= temp < 18.0 or 25.0 < temp <= 29.0:
            q_temp = 80.0
        else:
            q_temp = max(20.0, 70.0 - abs(temp - 22.0) * 3.0)

        # Relative unit weights (sum = 1.0)
        weights = {
            "ph": 0.22,
            "turb": 0.20,
            "tds": 0.20,
            "do": 0.22,
            "cond": 0.11,
            "temp": 0.05
        }

        wqi = (
            q_ph * weights["ph"] +
            q_turb * weights["turb"] +
            q_tds * weights["tds"] +
            q_do * weights["do"] +
            q_cond * weights["cond"] +
            q_temp * weights["temp"]
        )

        wqi = round(float(np.clip(wqi, 0.0, 100.0)), 2)

        if wqi >= 85.0:
            status = "Excellent"
        elif wqi >= 70.0:
            status = "Good"
        elif wqi >= 50.0:
            status = "Fair"
        elif wqi >= 30.0:
            status = "Poor"
        else:
            status = "Very Poor"

        return wqi, status


class AnomalyDetector:
    def __init__(self):
        self.model = None
        self.scaler = None
        self._load_or_init()

    def _load_or_init(self):
        if IFOREST_PATH.exists() and SCALER_PATH.exists():
            try:
                self.model = joblib.load(IFOREST_PATH)
                self.scaler = joblib.load(SCALER_PATH)
            except Exception:
                self._train_and_save()
        else:
            self._train_and_save()

    def _train_and_save(self):
        from app.ml.train_models import train_all_models
        train_all_models()
        self.model = joblib.load(IFOREST_PATH)
        self.scaler = joblib.load(SCALER_PATH)

    def predict(self, ph: float, turbidity: float, tds: float, temp: float, do: float, cond: float) -> tuple[bool, float]:
        """
        Returns:
            is_anomaly: bool (True if anomalous outlier)
            anomaly_score: float (0.0 normal -> 1.0 severe anomaly)
        """
        features = np.array([[ph, turbidity, tds, temp, do, cond]])
        scaled_features = self.scaler.transform(features)
        
        # Decision function: lower values mean more anomalous (negative for outliers)
        raw_score = self.model.decision_function(scaled_features)[0]
        prediction = self.model.predict(scaled_features)[0]  # -1 for anomaly, 1 for normal

        # Normalize score into [0.0, 1.0] where 1.0 = highly anomalous
        # Typical raw_score ranges from -0.35 (severe anomaly) to +0.25 (typical normal)
        anomaly_score = float(np.clip(1.0 / (1.0 + np.exp(raw_score * 8.0)), 0.0, 1.0))

        # Check hard chemical thresholds as safety guardrails
        hard_anomaly = (
            ph < 6.0 or ph > 9.0 or
            turbidity > 7.0 or
            tds > 800.0 or
            do < 4.0 or
            cond > 1200.0
        )

        is_anomaly = bool(prediction == -1 or hard_anomaly or anomaly_score > 0.55)
        return is_anomaly, round(anomaly_score, 4)

anomaly_detector = AnomalyDetector()
