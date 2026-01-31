"""
Enhanced Health Risk Classification Service
Implements WHO/EPA-aligned risk categories with historical learning
"""
import numpy as np
import pandas as pd
from typing import Dict, List, Tuple
from datetime import datetime, timedelta

# WHO/EPA AQI Standards (PM2.5 based)
AQI_THRESHOLDS = {
    "Good": (0, 50),
    "Moderate": (51, 100),
    "Unhealthy for Sensitive Groups": (101, 150),
    "Unhealthy": (151, 200),
    "Very Unhealthy": (201, 300),
    "Hazardous": (301, 500)
}

# Risk Categories aligned with WHO/EPA
RISK_CATEGORIES = {
    "Low": (0, 50),
    "Moderate": (51, 150),
    "High": (151, 300),
    "Hazardous": (301, 500)
}

def get_risk_category(aqi: float) -> str:
    """Get risk category based on AQI"""
    for category, (min_val, max_val) in RISK_CATEGORIES.items():
        if min_val <= aqi <= max_val:
            return category
    return "Hazardous"  # Default for extreme values

def get_aqi_level(aqi: float) -> str:
    """Get AQI level description"""
    for level, (min_val, max_val) in AQI_THRESHOLDS.items():
        if min_val <= aqi <= max_val:
            return level
    return "Hazardous"

def analyze_historical_trend(station_data: pd.DataFrame, hours: int = 24) -> Dict:
    """
    Analyzes historical air quality behavior to learn patterns.
    Returns insights about pollution trends and contributing factors.
    """
    if station_data is None or station_data.empty:
        return {
            "trend": "stable",
            "volatility": "low",
            "peak_hours": [],
            "avg_aqi": 100,
            "max_aqi": 100,
            "min_aqi": 100
        }
    
    # Get last N hours of data
    recent_data = station_data.tail(hours).copy()
    
    if len(recent_data) < 2:
        return {
            "trend": "stable",
            "volatility": "low",
            "peak_hours": [],
            "avg_aqi": float(recent_data['pm25'].mean()) if 'pm25' in recent_data.columns else 100,
            "max_aqi": float(recent_data['pm25'].max()) if 'pm25' in recent_data.columns else 100,
            "min_aqi": float(recent_data['pm25'].min()) if 'pm25' in recent_data.columns else 100
        }
    
    pm25_values = recent_data['pm25'].values if 'pm25' in recent_data.columns else np.array([100])
    
    # Calculate trend (increasing, decreasing, stable)
    if len(pm25_values) >= 3:
        recent_avg = np.mean(pm25_values[-6:])  # Last 6 hours
        earlier_avg = np.mean(pm25_values[-12:-6]) if len(pm25_values) >= 12 else np.mean(pm25_values[:-6])
        trend_change = recent_avg - earlier_avg
        
        if trend_change > 20:
            trend = "increasing"
        elif trend_change < -20:
            trend = "decreasing"
        else:
            trend = "stable"
    else:
        trend = "stable"
    
    # Calculate volatility (standard deviation)
    volatility_val = float(np.std(pm25_values))
    if volatility_val > 50:
        volatility = "high"
    elif volatility_val > 20:
        volatility = "moderate"
    else:
        volatility = "low"
    
    # Identify peak hours (hours with highest average AQI)
    if 'hour' in recent_data.columns:
        hourly_avg = recent_data.groupby('hour')['pm25'].mean() if 'pm25' in recent_data.columns else pd.Series()
        if not hourly_avg.empty:
            peak_hours = hourly_avg.nlargest(3).index.tolist()
        else:
            peak_hours = []
    else:
        peak_hours = []
    
    return {
        "trend": trend,
        "volatility": volatility,
        "peak_hours": peak_hours,
        "avg_aqi": float(np.mean(pm25_values)),
        "max_aqi": float(np.max(pm25_values)),
        "min_aqi": float(np.min(pm25_values)),
        "std_aqi": float(volatility_val)
    }

def get_persona_risk_assessment(
    aqi: float,
    forecast_hourly: List[float],
    persona: str,
    historical_insights: Dict = None
) -> Dict:
    """
    Get personalized risk assessment for a specific persona.
    Uses historical learning to adjust thresholds based on local patterns.
    """
    if historical_insights is None:
        historical_insights = {}
    
    # Base thresholds from WHO/EPA
    # Adjust based on historical volatility and trends
    volatility_factor = 1.0
    if historical_insights.get("volatility") == "high":
        volatility_factor = 1.1  # More conservative for volatile areas
    elif historical_insights.get("volatility") == "low":
        volatility_factor = 0.95  # Slightly less conservative for stable areas
    
    # Get forecasted max AQI for next 6 hours
    forecast_6h = forecast_hourly[:6] if len(forecast_hourly) >= 6 else forecast_hourly
    max_forecast_aqi = max(forecast_6h) if forecast_6h else aqi
    avg_forecast_aqi = np.mean(forecast_6h) if forecast_6h else aqi
    
    # Adjust thresholds based on persona sensitivity
    if persona == "sensitive":  # Children / Elderly
        adjusted_thresholds = {
            "low": 50 * volatility_factor,
            "moderate": 100 * volatility_factor,
            "high": 150 * volatility_factor,
            "hazardous": 200 * volatility_factor
        }
    elif persona == "active":  # Outdoor Workers / Athletes
        adjusted_thresholds = {
            "low": 50 * volatility_factor,
            "moderate": 100 * volatility_factor,
            "high": 200 * volatility_factor,
            "hazardous": 300 * volatility_factor
        }
    else:  # General Public
        adjusted_thresholds = {
            "low": 50 * volatility_factor,
            "moderate": 150 * volatility_factor,
            "high": 250 * volatility_factor,
            "hazardous": 300 * volatility_factor
        }
    
    # Determine risk based on forecasted max (more predictive)
    risk_aqi = max(aqi, max_forecast_aqi)
    
    if risk_aqi <= adjusted_thresholds["low"]:
        risk_category = "Low"
        risk_level = "low"
    elif risk_aqi <= adjusted_thresholds["moderate"]:
        risk_category = "Moderate"
        risk_level = "moderate"
    elif risk_aqi <= adjusted_thresholds["high"]:
        risk_category = "High"
        risk_level = "high"
    else:
        risk_category = "Hazardous"
        risk_level = "hazardous"
    
    # Generate personalized advice
    advice = generate_persona_advice(persona, risk_aqi, risk_category, forecast_6h, historical_insights)
    
    return {
        "risk_category": risk_category,
        "risk_level": risk_level,
        "current_aqi": aqi,
        "forecast_max_6h": max_forecast_aqi,
        "forecast_avg_6h": avg_forecast_aqi,
        "forecast_6h": forecast_6h,
        "advice": advice,
        "aqi_level": get_aqi_level(risk_aqi)
    }

def generate_persona_advice(
    persona: str,
    risk_aqi: float,
    risk_category: str,
    forecast_6h: List[float],
    historical_insights: Dict
) -> str:
    """Generate personalized health advice based on persona and risk"""
    
    # Check if trend is improving or worsening
    is_improving = len(forecast_6h) >= 2 and forecast_6h[-1] < forecast_6h[0]
    is_worsening = len(forecast_6h) >= 2 and forecast_6h[-1] > forecast_6h[0]
    
    trend_note = ""
    if is_improving:
        trend_note = " Conditions are expected to improve over the next few hours."
    elif is_worsening:
        trend_note = " Conditions are expected to worsen. Take precautions now."
    
    if persona == "sensitive":  # Children / Elderly
        if risk_category == "Hazardous" or risk_aqi > 200:
            return f"CRITICAL: Air quality is {risk_category.lower()} (AQI: {int(risk_aqi)}). Avoid ALL outdoor activities immediately. Stay indoors with windows closed. Use air purifiers if available.{trend_note}"
        elif risk_category == "High" or risk_aqi > 150:
            return f"WARNING: Air quality is {risk_category.lower()} (AQI: {int(risk_aqi)}). Limit outdoor exposure to essential activities only. Wear N95 masks if going outside. Keep windows closed.{trend_note}"
        elif risk_category == "Moderate" or risk_aqi > 100:
            return f"CAUTION: Air quality is {risk_category.lower()} (AQI: {int(risk_aqi)}). Sensitive individuals should reduce outdoor activities. Monitor for respiratory symptoms.{trend_note}"
        else:
            return f"Air quality is {risk_category.lower()} (AQI: {int(risk_aqi)}). Generally safe for sensitive groups, but continue monitoring.{trend_note}"
    
    elif persona == "active":  # Outdoor Workers / Athletes
        if risk_category == "Hazardous" or risk_aqi > 300:
            return f"STOP: Air quality is {risk_category.lower()} (AQI: {int(risk_aqi)}). Cease all outdoor work/exercise immediately. Reschedule activities for when air quality improves.{trend_note}"
        elif risk_category == "High" or risk_aqi > 200:
            return f"REDUCE: Air quality is {risk_category.lower()} (AQI: {int(risk_aqi)}). Avoid prolonged or intense outdoor activities. Take frequent breaks. Wear protective masks.{trend_note}"
        elif risk_category == "Moderate" or risk_aqi > 100:
            return f"MODERATE: Air quality is {risk_category.lower()} (AQI: {int(risk_aqi)}). Reduce intensity and duration of outdoor activities. Monitor breathing and take breaks as needed.{trend_note}"
        else:
            return f"GOOD: Air quality is {risk_category.lower()} (AQI: {int(risk_aqi)}). Suitable for outdoor work and exercise.{trend_note}"
    
    else:  # General Public
        if risk_category == "Hazardous" or risk_aqi > 300:
            return f"AVOID: Air quality is {risk_category.lower()} (AQI: {int(risk_aqi)}). Stay indoors when possible. Use air purifiers. Limit outdoor exposure.{trend_note}"
        elif risk_category == "High" or risk_aqi > 200:
            return f"REDUCE: Air quality is {risk_category.lower()} (AQI: {int(risk_aqi)}). Reduce outdoor activities. Sensitive groups should wear masks. Keep windows closed.{trend_note}"
        elif risk_category == "Moderate" or risk_aqi > 150:
            return f"MODERATE: Air quality is {risk_category.lower()} (AQI: {int(risk_aqi)}). Unusually sensitive people may experience minor discomfort. General public can continue normal activities.{trend_note}"
        else:
            return f"GOOD: Air quality is {risk_category.lower()} (AQI: {int(risk_aqi)}). Air quality is acceptable. Enjoy your day!{trend_note}"

def get_comprehensive_health_assessment(
    aqi: float,
    forecast_hourly: List[float],
    station_data: pd.DataFrame = None
) -> Dict:
    """
    Get comprehensive health assessment for all personas with historical learning.
    """
    # Analyze historical trends
    historical_insights = analyze_historical_trend(station_data, hours=24)
    
    # Get assessments for all personas
    assessments = {}
    for persona in ["sensitive", "active", "general"]:
        assessments[persona] = get_persona_risk_assessment(
            aqi, forecast_hourly, persona, historical_insights
        )
    
    return {
        "assessments": assessments,
        "historical_insights": historical_insights,
        "risk_categories": RISK_CATEGORIES,
        "aqi_levels": AQI_THRESHOLDS
    }

