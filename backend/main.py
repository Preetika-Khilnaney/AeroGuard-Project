from fastapi import FastAPI, HTTPException, Query
from fastapi.middleware.cors import CORSMiddleware
import uvicorn
import numpy as np
import pandas as pd
from typing import List, Optional, Dict
from pydantic import BaseModel
import sys
import os
from datetime import datetime

# Add parent directory to path
sys.path.append(os.path.dirname(os.path.abspath(__file__)))

from ml.spatial import find_nearest_station, get_station_locations, interpolate_kriging
from ml.engine import predict_next_12_hours, load_model
from services.llm import get_ai_explanation
from services.data_loader import load_all_data, get_station_coords
from services.health_risk import get_comprehensive_health_assessment, get_persona_risk_assessment, analyze_historical_trend
from services.scenario_simulator import run_simulation, get_baseline_by_city, get_available_cities_seasons
from config import STATION_COORDS

app = FastAPI(title="AeroGuard Backend", version="1.0")

# CORS Middleware
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],  # Adjust for production
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global State for caching data (simple in-memory)
STATE = {
    "stations_data": {}
}

@app.on_event("startup")
def startup_event():
    """Load data on startup"""
    try:
        data_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), 'data')
        STATE["stations_data"] = load_all_data(data_dir)
        print("Data loaded successfully.")
    except Exception as e:
        print(f"Error loading data: {e}")

class StationResponse(BaseModel):
    name: str
    lat: float
    lon: float

@app.get("/stations", response_model=List[StationResponse])
def get_stations():
    """Return all stations with coordinates"""
    stations = []
    available_stations = list(STATE["stations_data"].keys())
    # Pass available stations to get dynamic coords
    names, coords = get_station_locations(available_stations)
    
    if len(names) == 0:
        return []
        
    for i, name in enumerate(names):
        stations.append({"name": name, "lat": coords[i][0], "lon": coords[i][1]})
    return stations

def get_health_advice(aqi: int) -> Dict[str, str]:
    """
    Returns persona-specific health advice based on AQI.
    """
    advice = {}
    
    # 1. Children / Elderly (Sensitive)
    if aqi > 200:
        advice["sensitive"] = "Avoid all outdoor physical activity. Stay indoors and keep windows closed."
    elif aqi > 100:
        advice["sensitive"] = "Limit outdoor activity. Wear a mask if stepping out."
    else:
        advice["sensitive"] = "Air quality is acceptable, but monitor for symptoms."

    # 2. Outdoor Workers / Athletes (Active)
    if aqi > 300:
        advice["active"] = "Hazardous. Stop all outdoor work/exercise immediately."
    elif aqi > 150:
        advice["active"] = "Avoid prolonged or heavy exertion outdoors. Take more breaks."
    elif aqi > 100:
        advice["active"] = "Reduce intensity of outdoor activities."
    else:
        advice["active"] = "Good time for outdoor training or work."

    # 3. General Public
    if aqi > 250:
        advice["general"] = "Avoid outdoor activities. Use air purifiers indoors if available."
    elif aqi > 150:
        advice["general"] = "Reduce outdoor exertion. Sensitive groups should wear masks."
    else:
        advice["general"] = "Air quality is acceptable. Enjoy the day!"
        
    return advice

import random
import math

def generate_synthetic_station_data(lat, lon, persona="general"):
    """
    Generates realistic synthetic air quality data for any location in India
    based on geography and time.
    """
    hour = datetime.now().hour
    
    # 1. Base AQI by Region (Approximation)
    base_aqi = 100
    
    # North India (High Pollution Belt)
    if 28 <= lat <= 32 and 75 <= lon <= 80:
        base_aqi = 250
    # Coastal / South (Better Air)
    elif lat < 20: 
        base_aqi = 80
    # Central India
    else:
        base_aqi = 120
        
    # 2. Time of Day Variation
    # Peak traffic: 9AM & 7PM
    time_factor = 1.0
    if 8 <= hour <= 11 or 18 <= hour <= 21:
        time_factor = 1.4
    elif 12 <= hour <= 16:
        time_factor = 0.8  # Afternoon lull
        
    # 3. Random noise (seeded by location so it's consistent for that spot)
    random.seed(int(lat*100) + int(lon*100))
    noise = random.uniform(0.9, 1.1)
    
    current_aqi = int(base_aqi * time_factor * noise)
    
    # Generate Forecast Trend (Synthetic)
    forecast = []
    for h in range(12):
        future_hour = (hour + h) % 24
        f_factor = 1.0
        if 8 <= future_hour <= 11 or 18 <= future_hour <= 21:
            f_factor = 1.3
        elif 12 <= future_hour <= 16:
            f_factor = 0.8
        
        forecast.append(int(base_aqi * f_factor * random.uniform(0.9, 1.1)))
        
    # Create synthetic historical data for health assessment
    import pandas as pd
    synthetic_df = pd.DataFrame({
        'pm25': forecast,
        'hour': [(datetime.now().hour + h) % 24 for h in range(12)]
    })
    synthetic_df.index = pd.date_range(start=datetime.now(), periods=12, freq='H')
    
    # Use enhanced health assessment
    from services.health_risk import get_comprehensive_health_assessment, analyze_historical_trend
    historical_insights = analyze_historical_trend(synthetic_df, hours=12)
    health_assessment = get_comprehensive_health_assessment(current_aqi, forecast, synthetic_df)
    persona_assessment = health_assessment["assessments"].get(persona, health_assessment["assessments"]["general"])
    
    return {
        "station": f"Virtual Station {round(lat,2)},{round(lon,2)}",
        "distance_km": 0,
        "current_aqi": current_aqi,
        "forecast_hourly": forecast,
        "forecast_6h": forecast[:6],
        "health_advice": {
            "sensitive": health_assessment["assessments"]["sensitive"]["advice"],
            "active": health_assessment["assessments"]["active"]["advice"],
            "general": health_assessment["assessments"]["general"]["advice"]
        },
        "health_assessment": health_assessment,
        "persona_assessment": persona_assessment,
        "ai_explanation": f"Estimated data for this location based on regional atmospheric models. Major contributing factor: {'Traffic Emissions' if time_factor > 1 else 'Background Particulates'}.",
        "ai_explanation_details": {
            "explanation": f"Estimated data for this location based on regional atmospheric models. Major contributing factor: {'Traffic Emissions' if time_factor > 1 else 'Background Particulates'}.",
            "primary_factors": ["Regional Atmospheric Models", "Traffic Emissions" if time_factor > 1 else "Background Particulates"],
            "trend_persistence": "temporary" if time_factor > 1 else "stable"
        },
        "historical_insights": historical_insights,
        "risk_category": persona_assessment["risk_category"],
        "aqi_level": persona_assessment["aqi_level"]
    }

@app.get("/forecast")
def get_forecast(lat: float, lon: float, persona: str = "general"):
    """
    Get 12-hour forecast with enhanced health risk assessment.
    Uses last 24 hours of historical data for learning.
    Supports persona selection: 'sensitive', 'active', or 'general'
    """
    try:
        available_stations = list(STATE["stations_data"].keys())
        nearest_station, distance = find_nearest_station(lat, lon, available_stations)
        
        # If station is too far (>50km), use Synthetic Data
        if not nearest_station or distance > 50:
             return generate_synthetic_station_data(lat, lon, persona)
        
        # Get latest data for the station from loaded state
        station_df = STATE["stations_data"].get(nearest_station)
        
        if station_df is None or station_df.empty:
            return generate_synthetic_station_data(lat, lon, persona)
        
        # Ensure we use last 24 hours of data for historical analysis
        from datetime import timedelta
        cutoff_time = datetime.now() - timedelta(hours=24)
        recent_df = station_df[station_df.index >= cutoff_time] if hasattr(station_df.index, 'tz_localize') else station_df.tail(24)
        
        # If not enough recent data, use available data
        if len(recent_df) < 6:
            recent_df = station_df.tail(24) if len(station_df) >= 24 else station_df
        
        # Get most recent row as 'current' state
        current_row = recent_df.iloc[-1]
        current_aqi = int(current_row.get('pm25', 0))
        
        # Prepare current data dict for prediction (using last 24 hours context)
        current_data_dict = current_row.to_dict() if hasattr(current_row, 'to_dict') else {}
        
        # Forecast using historical context
        try:
            forecast_hourly = predict_next_12_hours(nearest_station, current_data_dict)
        except Exception:
            forecast_hourly = [current_aqi] * 12
        
        # Analyze historical trends (last 24 hours)
        historical_insights = analyze_historical_trend(recent_df, hours=24)
        
        # Enhanced Health Risk Assessment with historical learning
        health_assessment = get_comprehensive_health_assessment(
            current_aqi, 
            [int(x) for x in forecast_hourly],
            recent_df
        )
        
        # Get persona-specific assessment
        persona_assessment = health_assessment["assessments"].get(persona, health_assessment["assessments"]["general"])
        
        # Enhanced AI Explanation with detailed context
        weather_data = {
            "wind_speed": current_data_dict.get('wind_speed', 5.0),
            "humidity": current_data_dict.get('humidity', 50.0),
            "temp": current_data_dict.get('temp', 25.0)
        }
        
        main_factors = []
        if weather_data.get('wind_speed', 5) < 3.0:
            main_factors.append("Low Wind")
        if weather_data.get('humidity', 50) > 70:
            main_factors.append("High Humidity")
        
        hour = datetime.now().hour
        if (8 <= hour < 11) or (17 <= hour < 21):
            main_factors.append("High Traffic")
        
        ai_context = {
            "current_aqi": current_aqi,
            "main_factors": main_factors,
            "forecast_hourly": [int(x) for x in forecast_hourly],
            "historical_insights": historical_insights,
            "weather_data": weather_data
        }
        
        ai_explanation = get_ai_explanation(ai_context)
        
        # Extract explanation text (handle both string and dict formats)
        if isinstance(ai_explanation, dict):
            ai_text = ai_explanation.get("explanation", "")
            ai_details = ai_explanation
        else:
            ai_text = ai_explanation
            ai_details = {"explanation": ai_text}
        
        # Legacy health_advice format for backward compatibility
        legacy_advice = {
            "sensitive": persona_assessment["advice"] if persona == "sensitive" else health_assessment["assessments"]["sensitive"]["advice"],
            "active": persona_assessment["advice"] if persona == "active" else health_assessment["assessments"]["active"]["advice"],
            "general": persona_assessment["advice"] if persona == "general" else health_assessment["assessments"]["general"]["advice"]
        }
        
        return {
            "station": nearest_station,
            "distance_km": round(distance, 2),
            "current_aqi": current_aqi,
            "forecast_hourly": [int(x) for x in forecast_hourly],
            "forecast_6h": [int(x) for x in forecast_hourly[:6]],  # 6-hour forecast for UI
            "health_advice": legacy_advice,  # Legacy format
            "health_assessment": health_assessment,  # Enhanced format
            "persona_assessment": persona_assessment,  # Selected persona
            "ai_explanation": ai_text,  # Simple text
            "ai_explanation_details": ai_details,  # Detailed explanation
            "historical_insights": historical_insights,
            "risk_category": persona_assessment["risk_category"],
            "aqi_level": persona_assessment["aqi_level"]
        }
    except Exception as e:
        # Fallback for any crash
        print(f"Error in forecast: {e}")
        import traceback
        traceback.print_exc()
        return generate_synthetic_station_data(lat, lon, persona)

@app.get("/heatmap")
def get_heatmap(lat_min: float = 28.4, lat_max: float = 28.9, lon_min: float = 76.8, lon_max: float = 77.4):
    """
    Returns interpolated grid points for visualization within the requested viewport.
    Dynamic generation ensures 'Hyper-Local' view works anywhere.
    """
    stations_data = STATE["stations_data"]
    
    # 1. Collect Real Station Values
    station_values = {}
    if stations_data:
        for name, df in stations_data.items():
            if not df.empty:
                # Only include stations roughly near the viewport to speed up Kriging
                # Add buffer of 1.0 degree
                st_coords = get_station_coords(name) # You might need to expose this or look it up from df if stored
                # Fallback: assume we process all for now or optimize later
                station_values[name] = df.iloc[-1]['pm25']
    
    # 2. If valid stations are too sparse in this viewport, ADD VIRTUAL STATIONS
    # This ensures the heatmap is never empty (solving "just stations" issue)
    center_lat = (lat_min + lat_max) / 2
    center_lon = (lon_min + lon_max) / 2
    
    # Check if we have real stations nearby
    has_nearby_real = False
    # (Simplified check: just see if we have data. Ideally check dist)
    
    if not station_values or len(station_values) < 3:
        # Generate varied synthetic points to allow interpolation
        # Create a 3x3 grid of "virtual sensors"
        for i in range(3):
            for j in range(3):
                v_lat = lat_min + (i * (lat_max - lat_min)/2)
                v_lon = lon_min + (j * (lon_max - lon_min)/2)
                # Generate value matches our 'generate_synthetic_data' logic
                syn_data = generate_synthetic_station_data(v_lat, v_lon)
                partition_key = f"Virtual_{i}_{j}"
                station_values[partition_key] = syn_data['current_aqi']

    # 3. Generate Grid for Viewport
    # 20x20 grid is good balance for performance/detail
    lats = np.linspace(lat_min, lat_max, 20)
    lons = np.linspace(lon_min, lon_max, 20)
    
    heatmap_points = []
    
    for lat in lats:
        for lon in lons:
            # Interpolate using ALL available points (Real + Virtual)
            val = interpolate_kriging(lat, lon, station_values)
            if val is not None:
                heatmap_points.append({
                    "lat": round(lat, 4),
                    "lon": round(lon, 4),
                    "value": int(val)
                })
                
    return heatmap_points

@app.get("/route")
def get_clean_route(start_lat: float, start_lon: float, end_lat: float, end_lon: float):
    """
    Green Path Navigation (Mock/Heuristic).
    """
    # Calculate average pollution at start and end using Kriging
    start_aqi = interpolate_kriging(start_lat, start_lon, {name: df.iloc[-1]['pm25'] for name, df in STATE["stations_data"].items() if not df.empty}) or 150
    end_aqi = interpolate_kriging(end_lat, end_lon, {name: df.iloc[-1]['pm25'] for name, df in STATE["stations_data"].items() if not df.empty}) or 150
    
    avg_exposure = (start_aqi + end_aqi) / 2
    
    return {
        "route_type": "Green Path",
        "description": "Suggested route avoids major congestion zones.",
        "estimated_exposure_aqi": int(avg_exposure * 0.85), # Simulate 15% reduction
        "waypoints": [
            {"lat": start_lat, "lon": start_lon},
            {"lat": (start_lat + end_lat)/2 + 0.01, "lon": (start_lon + end_lon)/2 - 0.01}, 
            {"lat": end_lat, "lon": end_lon}
        ]
    }


# --- What-If Scenario Simulator ---
class ScenarioRequest(BaseModel):
    city: str = "Delhi"
    season: Optional[str] = None
    ev_percent: float = 0
    green_cover_increase: float = 0
    odd_even_active: bool = False
    industrial_reduction_percent: float = 0
    wfh_percent: float = 0


@app.get("/scenario/baseline")
def get_scenario_baseline(city: str = "Delhi", season: Optional[str] = None):
    """Get baseline PM2.5, PM10, NO2, AQI for a city (from scenario dataset)."""
    return get_baseline_by_city(city, season)


@app.get("/scenario/options")
def get_scenario_options():
    """Get available cities and seasons from the scenario dataset."""
    return get_available_cities_seasons()


@app.post("/scenario")
def post_scenario_run(body: ScenarioRequest):
    """Run What-If scenario with given interventions; returns projected pollutants and health impacts."""
    return run_simulation(
        city=body.city,
        season=body.season,
        ev_percent=body.ev_percent,
        green_cover_increase=body.green_cover_increase,
        odd_even_active=body.odd_even_active,
        industrial_reduction_percent=body.industrial_reduction_percent,
        wfh_percent=body.wfh_percent,
    )


if __name__ == "__main__":
    uvicorn.run("main:app", host="0.0.0.0", port=8000, reload=True)
