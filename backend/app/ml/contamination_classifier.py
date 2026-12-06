import joblib
import numpy as np
from pathlib import Path

MODEL_DIR = Path(__file__).resolve().parent / "saved_models"
CLASSIFIER_PATH = MODEL_DIR / "contamination_classifier.joblib"
SCALER_PATH = MODEL_DIR / "scaler.joblib"

CONTAMINATION_CLASSES = [
    "Normal / Clean Water",
    "Industrial Chemical / Acidic Influx",
    "Agricultural Fertilizer / Nitrate Runoff",
    "Sewage / Organic Wastewater Leakage",
    "Pipeline Corrosion / Heavy Silt",
    "Hypoxic / Thermal Degradation"
]

class ContaminationClassifier:
    def __init__(self):
        self.model = None
        self.scaler = None
        self._load_or_init()

    def _load_or_init(self):
        if CLASSIFIER_PATH.exists() and SCALER_PATH.exists():
            try:
                self.model = joblib.load(CLASSIFIER_PATH)
                self.scaler = joblib.load(SCALER_PATH)
            except Exception:
                self._train_and_save()
        else:
            self._train_and_save()

    def _train_and_save(self):
        from app.ml.train_models import train_all_models
        train_all_models()
        self.model = joblib.load(CLASSIFIER_PATH)
        self.scaler = joblib.load(SCALER_PATH)

    def predict(self, ph: float, turbidity: float, tds: float, temp: float, do: float, cond: float) -> tuple[str, float]:
        """
        Returns:
            contamination_type: str
            contamination_risk_pct: float (0.0 to 100.0)
        """
        features = np.array([[ph, turbidity, tds, temp, do, cond]])
        scaled_features = self.scaler.transform(features)

        probabilities = self.model.predict_proba(scaled_features)[0]
        predicted_idx = int(np.argmax(probabilities))
        predicted_label = CONTAMINATION_CLASSES[predicted_idx]

        # Contamination risk = sum of probabilities of all non-normal classes
        # Class 0 is "Normal / Clean Water"
        normal_prob = probabilities[0]
        contamination_risk_pct = round(float((1.0 - normal_prob) * 100.0), 2)

        # Apply rule-based overrides for extreme critical values
        if ph < 5.5 or ph > 9.5 or cond > 2000 or tds > 1800:
            predicted_label = "Industrial Chemical / Acidic Influx"
            contamination_risk_pct = max(contamination_risk_pct, 95.0)
        elif turbidity > 30 and do < 3.0:
            predicted_label = "Sewage / Organic Wastewater Leakage"
            contamination_risk_pct = max(contamination_risk_pct, 92.0)
        elif do < 3.5 and tds > 900:
            predicted_label = "Agricultural Fertilizer / Nitrate Runoff"
            contamination_risk_pct = max(contamination_risk_pct, 88.0)
        elif turbidity > 15 and 6.0 <= ph <= 7.0 and tds < 800:
            predicted_label = "Pipeline Corrosion / Heavy Silt"
            contamination_risk_pct = max(contamination_risk_pct, 80.0)

        if contamination_risk_pct < 15.0:
            predicted_label = "Normal / Clean Water"

        return predicted_label, contamination_risk_pct

contamination_classifier = ContaminationClassifier()
