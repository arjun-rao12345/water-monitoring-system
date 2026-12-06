# 💧 AquaTrust: Smart Water Quality Monitoring & Contamination Alert System

A complete, enterprise full-stack, software-based simulation platform for real-time water quality monitoring, AI-powered multivariate anomaly detection, and automated contamination alerting—**built entirely without requiring physical sensors, ESP32 microcontrollers, or hardware devices.**

---

## 🌟 Key Capabilities

1. **Zero-Hardware Simulation Engine:**
   - Realistically generates continuously fluctuating water quality parameters (pH, Turbidity, TDS, Temperature, Dissolved Oxygen, Electrical Conductivity) using smooth Ornstein-Uhlenbeck mean-reverting Brownian drift.
   - Includes 7 preset scenarios: **Normal (Potable)**, **Elevated Mineral / Warning**, **Industrial Acid & Chemical Discharge**, **Agricultural Fertilizer Runoff**, **Municipal Sewage Infiltration**, **Pipeline Corrosion & Silt**, and **Watershed Acidification**.

2. **AI-Driven Anomaly Detection & Classification:**
   - **Weighted Arithmetic Water Quality Index (WQI):** Evaluates overall potability on a 0–100 scale according to WHO & Central Pollution Control Board standards.
   - **Scikit-Learn Isolation Forest:** Evaluates the multivariate parameter space to detect non-linear outlier anomalies before hard thresholds are breached.
   - **Random Forest Contamination Classifier:** Classifies specific contamination chemical fingerprints and calculates contamination risk probability (0% to 100%).

3. **Smart Interactive Dashboard:**
   - Circular SVG WQI meter with live color-coded status grading (Excellent, Good, Fair, Poor, Very Poor).
   - Real-time parameter metric cards with regulatory safety bounds and dynamic status pills.
   - Interactive Recharts time series with threshold reference lines and parameter toggles.
   - Live streaming telemetry feed powered by WebSockets (`/ws/live`).

4. **Multi-Tier Contamination Alerting:**
   - Automated detection with four severity tiers: `CRITICAL`, `HIGH`, `MEDIUM`, `LOW`.
   - Incident management workflow: `NEW` ➔ `ACKNOWLEDGED` ➔ `RESOLVED`.
   - Real-time top banner warning bar with instant acknowledgement action.

5. **Water Source Fleet Management:**
   - Monitor, create, update, and delete water sources (Borewells, Public Taps, Elevated Tanks, River Intakes, RO Plants, Distribution Reservoirs).
   - Toggle individual sources between active and paused simulation states.
   - Inject specific contamination scenarios per source with custom tick durations.

6. **Analytics & Regulatory Reporting:**
   - Cross-parameter Pearson correlation matrix heatmap (calculated via Pandas).
   - Contamination signature distribution charts.
   - Instant 1-click **CSV Dataset Export** and **Executive PDF Compliance Audit Report** generation (via ReportLab).

7. **Role-Based User Authentication:**
   - JWT authentication (`HS256`) with secure password hashing (`bcrypt`).
   - Role permissions for `admin`, `operator`, and `viewer`.
   - One-click demo credentials on the login screen.

---

## 🛠️ Tech Stack

| Layer | Technologies |
|---|---|
| **Frontend** | React 18, TypeScript, Tailwind CSS, Recharts, Lucide Icons, Vite |
| **Backend** | Python 3.12, FastAPI, Uvicorn, WebSockets, Pydantic v2 |
| **Database** | PostgreSQL (with seamless automatic fallback to SQLite via SQLAlchemy) |
| **AI / ML** | Scikit-learn (Isolation Forest & Random Forest), Pandas, NumPy, Joblib |
| **Reporting** | ReportLab (PDF generation) & Python CSV streaming |

---

## 📐 Project Directory Structure

```text
Water_System/
├── backend/
│   ├── app/
│   │   ├── auth/              # JWT security, token creation, bcrypt hashing
│   │   ├── ml/                # Isolation Forest, Random Forest & WQI math
│   │   │   ├── anomaly_detector.py
│   │   │   ├── contamination_classifier.py
│   │   │   ├── train_models.py
│   │   │   └── saved_models/  # Serialized .joblib model binaries
│   │   ├── models/            # SQLAlchemy models (User, WaterSource, Reading, Alert)
│   │   ├── routers/           # FastAPI REST endpoints
│   │   │   ├── auth.py
│   │   │   ├── sources.py
│   │   │   ├── readings.py
│   │   │   ├── alerts.py
│   │   │   ├── simulation.py
│   │   │   ├── analytics.py
│   │   │   └── reports.py
│   │   ├── schemas/           # Pydantic v2 data transfer schemas
│   │   ├── simulation/        # Brownian engine & 7 contamination profiles
│   │   │   ├── engine.py
│   │   │   └── scenarios.py
│   │   ├── utils/             # WebSocket broadcaster & export utilities
│   │   ├── config.py          # System settings & environment configuration
│   │   ├── database.py        # Database engine with PostgreSQL / SQLite support
│   │   └── main.py            # FastAPI main application entrypoint
│   ├── requirements.txt
│   └── seed.py                # Database seeder (creates users, sources, & 24h baseline)
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── Dashboard/     # WQIGauge, MetricCard, ParameterChart, LiveStreamFeed
│   │   │   ├── Simulation/    # ScenarioController master panel
│   │   │   ├── Sources/       # SourceCard, SourceModal
│   │   │   ├── Alerts/        # AlertList & incident management table
│   │   │   └── Layout/        # Navbar, Sidebar, AlertBanner
│   │   ├── context/           # AuthContext & LiveDataContext (WebSocket)
│   │   ├── pages/             # Dashboard, Sources, Simulation, Alerts, Analytics, Reports, Login, Register
│   │   ├── services/          # Axios API service client
│   │   ├── types/             # TypeScript interfaces
│   │   ├── App.tsx
│   │   ├── main.tsx
│   │   └── index.css
│   ├── package.json
│   ├── tsconfig.json
│   ├── tailwind.config.js
│   └── vite.config.ts
├── start.sh                   # 1-Click launcher script
└── README.md
```

---

## 🚀 Quick Start Guide

### Prerequisites
- Python 3.10+ (Recommended: Python 3.12)
- Node.js 18+ & npm

### Method 1: One-Click Launch Script

Simply run:
```bash
./start.sh
```
This script will:
1. Initialize the Python virtual environment and install backend dependencies.
2. Initialize and build frontend packages.
3. Pre-train the Scikit-learn AI models and seed initial water sources with 24 hours of simulated baseline data.
4. Launch the FastAPI backend on `http://127.0.0.1:8000`.
5. Launch the React frontend on `http://localhost:5173`.

---

### Method 2: Manual Step-by-Step Setup

#### 1. Backend Setup
```bash
cd backend

# Create virtual environment
python3 -m venv venv
source venv/bin/activate

# Install dependencies
pip install -r requirements.txt

# (Optional) Configure PostgreSQL:
# export DATABASE_URL="postgresql://username:password@localhost:5432/water_quality"
# If not set, it defaults seamlessly to SQLite (sqlite:///./water_quality.db)

# Train ML models and seed initial database
PYTHONPATH=. python3 seed.py

# Start backend server
PYTHONPATH=. uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
```

#### 2. Frontend Setup
```bash
cd frontend

# Install dependencies
npm install

# Start Vite development server
npm run dev
```

Visit the application in your browser at:
👉 **`http://localhost:5173`**

Interactive Swagger API Documentation:
👉 **`http://127.0.0.1:8000/docs`**

---

## 🔑 Demo Login Accounts

| Role | Username | Password | Access Privileges |
|---|---|---|---|
| **Administrator** | `admin` | `admin123` | Full access: Source CRUD, Alert management, Simulation control, System logs |
| **Field Operator** | `operator` | `operator123` | Operational access: Acknowledge alerts, inject scenarios, edit source metadata |
| **Public Viewer** | `viewer` | `viewer123` | Read-only access: View dashboard, inspect charts, download reports |

*(Clickable one-click demo buttons are provided on the login page for rapid testing)*

---

## 🧪 Contamination Scenarios

Users can trigger or inject the following scenarios on demand from the **Contamination Sim** page or via individual source cards:

| Scenario | Primary Chemical Symptoms | Classified Threat | Severity |
|---|---|---|---|
| **Normal / Clean** | pH 7.0–7.6, Turbidity < 1.8 NTU, TDS 180–320 ppm, DO 7.4–8.8 mg/L | Clean Potable Water | `NORMAL` |
| **Warning Drift** | pH 6.3–6.7, Turbidity 5.2–7.8 NTU, TDS 480–680 ppm | Mineral / Particulate Infiltration | `WARNING` |
| **Industrial Discharge** | pH 3.2–5.0 (acidic), Turbidity 20–52 NTU, TDS 1250–2800 ppm, Cond 1600–3400 µS | Corrosive Toxic Chemical Plume | `CRITICAL` |
| **Agricultural Runoff** | Turbidity 12–32 NTU, TDS 820–1550 ppm, DO 2.2–4.2 mg/L (hypoxia) | Fertilizer Nitrates & Phosphates | `HIGH` |
| **Sewage Infiltration** | DO 0.8–2.6 mg/L (near anaerobic), Turbidity 24–68 NTU, TDS 920–2200 ppm | Organic Pathogen & Coliform Breakthrough | `CRITICAL` |
| **Pipeline Corrosion** | pH 6.1–6.5, Turbidity 9–24 NTU, TDS 560–920 ppm | Heavy Iron Rust & Metallic Precipitates | `MEDIUM` |
| **Acidification** | pH 4.2–5.6, DO 6.0–7.5 mg/L, Cond 700–1250 µS | Atmospheric Acid Leaching | `HIGH` |

---

## 📊 Water Quality Index (WQI) Formula

The system computes the composite potability index using the standard **Weighted Arithmetic Water Quality Index Method**:

$$WQI = \sum_{i=1}^{n} w_i \cdot q_i$$

Where:
- $q_i$: Quality rating sub-index for parameter $i$, normalized against ideal and permissible limits.
- $w_i$: Unit weight assigned to parameter $i$ ($\sum w_i = 1.0$), prioritizing critical indicators:
  - Dissolved Oxygen ($w = 0.22$)
  - pH Level ($w = 0.22$)
  - Turbidity ($w = 0.20$)
  - Total Dissolved Solids ($w = 0.20$)
  - Electrical Conductivity ($w = 0.11$)
  - Water Temperature ($w = 0.05$)

---

## 📄 Compliance Reports & Data Exports

- **CSV Export:** Comprehensive raw telemetry with timestamps, source codes, all 6 chemical parameters, WQI scores, anomaly flags, and contamination risks.
- **Executive PDF Audit Report:** Formatted document with executive summary tables, WHO/EPA compliance benchmarks, current fleet inventory, and recent incident logs generated using ReportLab.
