from dataclasses import dataclass
from typing import Dict, Tuple

@dataclass
class ScenarioProfile:
    name: str
    description: str
    severity: str
    ph_range: Tuple[float, float]
    turbidity_range: Tuple[float, float]
    tds_range: Tuple[float, float]
    temp_range: Tuple[float, float]
    do_range: Tuple[float, float]
    cond_range: Tuple[float, float]

SCENARIO_PROFILES: Dict[str, ScenarioProfile] = {
    "normal": ScenarioProfile(
        name="Normal / Potable",
        description="Pristine drinking water meeting standard WHO / EPA quality metrics.",
        severity="NORMAL",
        ph_range=(6.9, 7.6),
        turbidity_range=(0.4, 1.8),
        tds_range=(180.0, 320.0),
        temp_range=(19.0, 23.5),
        do_range=(7.4, 8.8),
        cond_range=(240.0, 420.0),
    ),
    "warning": ScenarioProfile(
        name="Elevated Turbidity / Mineral Drift",
        description="Mild water quality degradation, seasonal particulate drift or pipe sediment.",
        severity="WARNING",
        ph_range=(6.3, 6.7),
        turbidity_range=(5.2, 7.8),
        tds_range=(480.0, 680.0),
        temp_range=(24.0, 27.5),
        do_range=(4.8, 5.8),
        cond_range=(680.0, 920.0),
    ),
    "industrial_discharge": ScenarioProfile(
        name="Industrial Effluent / Acidic Chemical Spill",
        description="Hazardous industrial discharge containing corrosive acidic agents and toxic dissolved minerals.",
        severity="CRITICAL",
        ph_range=(3.2, 5.0),
        turbidity_range=(20.0, 52.0),
        tds_range=(1250.0, 2800.0),
        temp_range=(26.0, 32.0),
        do_range=(1.8, 4.2),
        cond_range=(1600.0, 3400.0),
    ),
    "agricultural_runoff": ScenarioProfile(
        name="Agricultural Fertilizer Runoff",
        description="Nutrient overload from fertilizers (nitrates & phosphates), sparking algal bloom and oxygen sag.",
        severity="HIGH",
        ph_range=(7.9, 8.7),
        turbidity_range=(12.0, 32.0),
        tds_range=(820.0, 1550.0),
        temp_range=(23.5, 27.5),
        do_range=(2.2, 4.2),
        cond_range=(980.0, 1750.0),
    ),
    "sewage_leak": ScenarioProfile(
        name="Municipal Sewage Infiltration",
        description="Severe organic pathogen and coliform wastewater breakthrough causing rapid dissolved oxygen depletion.",
        severity="CRITICAL",
        ph_range=(6.4, 7.0),
        turbidity_range=(24.0, 68.0),
        tds_range=(920.0, 2200.0),
        temp_range=(25.0, 29.5),
        do_range=(0.8, 2.6),
        cond_range=(1150.0, 2500.0),
    ),
    "pipe_corrosion": ScenarioProfile(
        name="Pipeline Corrosion & Iron Rust Silt",
        description="Aged galvanized or cast iron distribution main degradation releasing metallic particulates.",
        severity="MEDIUM",
        ph_range=(6.1, 6.5),
        turbidity_range=(9.0, 24.0),
        tds_range=(560.0, 920.0),
        temp_range=(19.0, 22.0),
        do_range=(5.5, 7.0),
        cond_range=(620.0, 980.0),
    ),
    "acidification": ScenarioProfile(
        name="Acid Rain & Watershed Leaching",
        description="Low pH atmospheric deposition accelerating soil heavy-metal elution.",
        severity="HIGH",
        ph_range=(4.2, 5.6),
        turbidity_range=(3.0, 9.0),
        tds_range=(420.0, 780.0),
        temp_range=(20.0, 24.0),
        do_range=(6.0, 7.5),
        cond_range=(700.0, 1250.0),
    )
}
