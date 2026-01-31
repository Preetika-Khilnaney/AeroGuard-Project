"""
What-If Scenario Simulator Service
Uses indian_air_quality_scenario_simulator.csv for baseline calibration.
Intervention factors aligned with WHO, CPCB, SAFAR literature.
"""
import os
import pandas as pd
import numpy as np
from typing import Dict, List, Optional, Any
from datetime import datetime

# Default path: project data dir
DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'data')
SCENARIO_CSV = os.path.join(DATA_DIR, 'indian_air_quality_scenario_simulator.csv')

# --- Intervention impact factors (WHO/CPCB/SAFAR-aligned, simplified dispersion assumptions) ---
# Each intervention: (pm25_reduction, pm10_reduction, no2_reduction) as fraction of baseline contribution
# Applied multiplicatively: new = baseline * (1 - factor * intensity)
INTERVENTION_FACTORS = {
    "ev_conversion": {
        "label": "Petrol/Diesel to Electric Vehicles",
        "pm25": 0.12,   # ~12% of PM2.5 from traffic; 20% EV → ~2.4% reduction per 20%
        "pm10": 0.10,
        "no2": 0.25,    # NO2 strongly from vehicles
        "per_unit": 0.20,  # 20% conversion = 1 unit
    },
    "green_cover": {
        "label": "Increase Green Cover (e.g. park in concrete area)",
        "pm25": 0.08,
        "pm10": 0.12,
        "no2": 0.05,
        "per_unit": 0.15,  # 15% more green = 1 unit
    },
    "odd_even": {
        "label": "Odd-Even Traffic Restriction",
        "pm25": 0.15,
        "pm10": 0.12,
        "no2": 0.20,
        "per_unit": 1.0,   # on/off or compliance level
    },
    "industrial_reduction": {
        "label": "Reduce Industrial Activity",
        "pm25": 0.20,
        "pm10": 0.22,
        "no2": 0.15,
        "per_unit": 0.10,  # 10% reduction = 1 unit
    },
    "work_from_home": {
        "label": "Work-from-Home / Reduced Commute",
        "pm25": 0.10,
        "pm10": 0.08,
        "no2": 0.18,
        "per_unit": 0.20,  # 20% WFH = 1 unit
    },
}

# CPCB/NAAQS AQI sub-index breakpoints (PM2.5 µg/m³) - Indian standard
AQI_PM25_BREAKPOINTS = [
    (0, 30, 0, 50),      # Good
    (31, 60, 51, 100),   # Satisfactory
    (61, 90, 101, 200),  # Moderate
    (91, 120, 201, 300), # Poor
    (121, 250, 301, 400),# Very Poor
    (251, 500, 401, 500),# Severe
]

def _pm25_to_aqi(pm25: float) -> int:
    """Convert PM2.5 (µg/m³) to AQI using CPCB breakpoints."""
    if pm25 <= 0:
        return 0
    for (clow, chigh, ilow, ihigh) in AQI_PM25_BREAKPOINTS:
        if clow <= pm25 <= chigh:
            return int(ilow + (ihigh - ilow) * (pm25 - clow) / (chigh - clow))
    return min(500, int(401 + (pm25 - 251) * 99 / 249)) if pm25 > 250 else 500

def load_scenario_baselines() -> pd.DataFrame:
    """Load and aggregate scenario dataset for baseline stats."""
    if not os.path.exists(SCENARIO_CSV):
        return pd.DataFrame()
    df = pd.read_csv(SCENARIO_CSV)
    # Normalize columns
    df = df.rename(columns={"pm2_5": "pm25"})
    for col in ["pm25", "pm10", "no2", "aqi"]:
        if col in df.columns:
            df[col] = pd.to_numeric(df[col], errors="coerce")
    df = df.dropna(subset=["pm25", "aqi"])
    return df

def get_baseline_by_city(city: str = "Delhi", season: Optional[str] = None) -> Dict[str, float]:
    """Get average PM2.5, PM10, NO2, AQI for city (and optional season)."""
    df = load_scenario_baselines()
    if df.empty:
        return {"pm25": 150.0, "pm10": 270.0, "no2": 65.0, "aqi": 320}
    subset = df[df["city"].astype(str).str.strip().str.lower() == city.strip().lower()]
    if season:
        subset = subset[subset["season"].astype(str).str.strip().str.lower() == season.strip().lower()]
    if subset.empty:
        subset = df
    return {
        "pm25": float(subset["pm25"].mean()),
        "pm10": float(subset["pm10"].mean()),
        "no2": float(subset["no2"].mean()),
        "aqi": float(subset["aqi"].mean()),
    }

def run_simulation(
    city: str = "Delhi",
    season: Optional[str] = None,
    ev_percent: float = 0,
    green_cover_increase: float = 0,
    odd_even_active: bool = False,
    industrial_reduction_percent: float = 0,
    wfh_percent: float = 0,
) -> Dict[str, Any]:
    """
    Run what-if scenario. All intervention inputs are 0–100 (percent) except odd_even (bool).
    Returns baseline, projected pollutants, AQI, and health impacts.
    """
    baseline = get_baseline_by_city(city, season)
    pm25 = baseline["pm25"]
    pm10 = baseline["pm10"]
    no2 = baseline["no2"]

    # Intensity 0–1: full effect at reference level (e.g. 20% EV = 1)
    ev_intensity = min(1.0, max(0, ev_percent / 100.0) / 0.20)
    green_intensity = min(1.0, max(0, green_cover_increase / 100.0) / 0.15)
    odd_intensity = 1.0 if odd_even_active else 0.0
    ind_intensity = min(1.0, max(0, industrial_reduction_percent / 100.0) / 0.10)
    wfh_intensity = min(1.0, max(0, wfh_percent / 100.0) / 0.20)

    f = INTERVENTION_FACTORS
    r_pm25 = (
        (1 - f["ev_conversion"]["pm25"] * ev_intensity)
        * (1 - f["green_cover"]["pm25"] * green_intensity)
        * (1 - f["odd_even"]["pm25"] * odd_intensity)
        * (1 - f["industrial_reduction"]["pm25"] * ind_intensity)
        * (1 - f["work_from_home"]["pm25"] * wfh_intensity)
    )
    r_pm10 = (
        (1 - f["ev_conversion"]["pm10"] * ev_intensity)
        * (1 - f["green_cover"]["pm10"] * green_intensity)
        * (1 - f["odd_even"]["pm10"] * odd_intensity)
        * (1 - f["industrial_reduction"]["pm10"] * ind_intensity)
        * (1 - f["work_from_home"]["pm10"] * wfh_intensity)
    )
    r_no2 = (
        (1 - f["ev_conversion"]["no2"] * ev_intensity)
        * (1 - f["green_cover"]["no2"] * green_intensity)
        * (1 - f["odd_even"]["no2"] * odd_intensity)
        * (1 - f["industrial_reduction"]["no2"] * ind_intensity)
        * (1 - f["work_from_home"]["no2"] * wfh_intensity)
    )

    projected_pm25 = max(0, pm25 * r_pm25)
    projected_pm10 = max(0, pm10 * r_pm10)
    projected_no2 = max(0, no2 * r_no2)
    projected_aqi = _pm25_to_aqi(projected_pm25)
    baseline_aqi = _pm25_to_aqi(pm25)

    # Health impacts (WHO/epidemiological simplified)
    # Asthma: ~1.2% increase in exacerbations per 10 µg/m³ PM2.5 (range used in literature)
    pop_assumed = 20_000_000  # Delhi NCR order
    asthma_rate_per_100k = 8.0  # approximate
    delta_pm25 = pm25 - projected_pm25
    asthma_prevented_per_10ug = (delta_pm25 / 10.0) * 0.012 * (pop_assumed / 1e5) * asthma_rate_per_100k * 0.3  # scaling
    asthma_prevented = max(0, asthma_prevented_per_10ug)

    # Life-years: simplified – 0.1–0.2 life-years lost per person per 10 µg/m³ long-term (WHO)
    life_years_gained_per_10ug = (delta_pm25 / 10.0) * 0.15 * (pop_assumed / 1e6)  # per million
    life_years_gained = max(0, life_years_gained_per_10ug)

    # Persona-specific respiratory risk reduction (relative)
    aqi_improvement_pct = ((baseline_aqi - projected_aqi) / baseline_aqi * 100) if baseline_aqi > 0 else 0
    risk_reduction_sensitive = min(100, aqi_improvement_pct * 1.2)  # children/elderly benefit more
    risk_reduction_active = min(100, aqi_improvement_pct * 1.1)     # outdoor workers
    risk_reduction_general = min(100, aqi_improvement_pct)

    return {
        "baseline": {
            "pm25": round(pm25, 2),
            "pm10": round(pm10, 2),
            "no2": round(no2, 2),
            "aqi": int(round(baseline_aqi)),
        },
        "projected": {
            "pm25": round(projected_pm25, 2),
            "pm10": round(projected_pm10, 2),
            "no2": round(projected_no2, 2),
            "aqi": projected_aqi,
        },
        "improvement": {
            "aqi_points": int(round(baseline_aqi - projected_aqi)),
            "aqi_percent": round(aqi_improvement_pct, 1),
            "pm25_percent": round((1 - projected_pm25 / pm25) * 100, 1) if pm25 > 0 else 0,
        },
        "health_impacts": {
            "asthma_exacerbations_prevented_annual": round(asthma_prevented, 0),
            "life_years_gained_annual": round(life_years_gained, 1),
            "respiratory_risk_reduction": {
                "children_elderly_percent": round(risk_reduction_sensitive, 1),
                "outdoor_workers_athletes_percent": round(risk_reduction_active, 1),
                "general_public_percent": round(risk_reduction_general, 1),
            },
        },
        "assumptions": [
            "Baseline from indian_air_quality_scenario_simulator.csv (region-specific).",
            "Intervention factors from WHO/CPCB/SAFAR literature; simplified dispersion.",
            "EV impact assumes tailpipe reduction; indirect (e.g. power source) not included in this run.",
            "Health estimates are indicative; population and rates are approximate.",
        ],
        "city": city,
        "season": season,
    }

def get_available_cities_seasons() -> Dict[str, Any]:
    """Return list of cities and seasons available in the dataset."""
    df = load_scenario_baselines()
    if df.empty:
        return {"cities": ["Delhi"], "seasons": ["winter", "summer", "monsoon", "post-monsoon"]}
    cities = df["city"].astype(str).str.strip().unique().tolist()
    seasons = df["season"].astype(str).str.strip().unique().tolist()
    return {"cities": list(cities), "seasons": list(seasons)}
