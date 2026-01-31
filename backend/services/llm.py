import os
import google.generativeai as genai
from dotenv import load_dotenv

# Load environment variables from .env file
load_dotenv()

API_KEY = os.getenv("GEMINI_API_KEY")

if API_KEY:
    genai.configure(api_key=API_KEY)
    MODEL = genai.GenerativeModel('gemini-1.5-flash')
else:
    print("Warning: GEMINI_API_KEY not found in .env. Using fallback mode.")
    MODEL = None

def get_ai_explanation(forecast_data):
    """
    Generates a comprehensive natural language explanation for the air quality forecast.
    Answers: Why AQI is high, which factors contributed most, and whether trend is temporary/persistent.
    """
    current_aqi = forecast_data.get('current_aqi', 0)
    factors = forecast_data.get('main_factors', [])
    forecast_hourly = forecast_data.get('forecast_hourly', [])
    historical_insights = forecast_data.get('historical_insights', {})
    weather_data = forecast_data.get('weather_data', {})
    
    # Analyze trend persistence
    is_temporary = _analyze_trend_persistence(forecast_hourly, historical_insights)
    
    # Identify primary contributing factors
    primary_factors = _identify_primary_factors(current_aqi, factors, weather_data, forecast_hourly)
    
    # Fallback if no API key
    if not MODEL:
        return _fallback_explanation(current_aqi, factors, forecast_hourly, primary_factors, is_temporary)

    # Enhanced Prompt Engineering
    trend_desc = _describe_trend(forecast_hourly)
    persistence_desc = "temporary spike" if is_temporary else "sustained elevated levels"
    
    prompt = f"""
    You are an expert Environmental Health Scientist analyzing air quality in Delhi.
    Provide a clear, human-readable explanation (3-4 sentences) that answers:
    
    1. WHY is the AQI at {current_aqi}? (Root causes - be specific about contributing factors)
    2. Which factors are contributing MOST to the pollution? (Prioritize: {', '.join(primary_factors[:3]) if primary_factors else 'atmospheric conditions'})
    3. Is this a temporary spike or persistent problem? ({persistence_desc})
    4. What should people expect over the next 6-12 hours? (Trend: {trend_desc})
    
    Context:
    - Current AQI (PM2.5): {current_aqi}
    - Key Contributors: {', '.join(factors) if factors else 'General Atmospheric Conditions'}
    - Weather: Wind Speed: {weather_data.get('wind_speed', 'N/A')} m/s, Humidity: {weather_data.get('humidity', 'N/A')}%
    - Historical Trend: {historical_insights.get('trend', 'stable')}
    - 12-Hour Forecast: {forecast_hourly}
    
    Tone: Professional, clear, actionable. Use simple language. Be specific about causes.
    """
    
    try:
        response = MODEL.generate_content(prompt)
        explanation = response.text.replace("\n", " ").strip()
        
        # Enhance with structured information
        enhanced = {
            "explanation": explanation,
            "primary_factors": primary_factors,
            "trend_persistence": "temporary" if is_temporary else "persistent",
            "trend_direction": trend_desc,
            "why_high": _explain_why_high(current_aqi, primary_factors, weather_data),
            "contributing_factors": _rank_factors(primary_factors, current_aqi, weather_data)
        }
        return enhanced
    except Exception as e:
        print(f"Gemini API Error: {e}")
        return _fallback_explanation(current_aqi, factors, forecast_hourly, primary_factors, is_temporary)

def _analyze_trend_persistence(forecast_hourly, historical_insights):
    """Determine if pollution spike is temporary or persistent"""
    if not forecast_hourly or len(forecast_hourly) < 6:
        return True  # Assume temporary if insufficient data
    
    # Check if forecast shows improvement
    first_half = forecast_hourly[:6]
    second_half = forecast_hourly[6:] if len(forecast_hourly) > 6 else forecast_hourly[3:]
    
    avg_first = sum(first_half) / len(first_half)
    avg_second = sum(second_half) / len(second_half) if second_half else avg_first
    
    # If second half is significantly lower, it's temporary
    if avg_second < avg_first * 0.85:
        return True
    
    # Check historical volatility
    if historical_insights.get("volatility") == "high":
        return True  # High volatility suggests temporary spikes
    
    return False  # Persistent

def _identify_primary_factors(current_aqi, factors, weather_data, forecast_hourly):
    """Identify which factors are contributing most to pollution"""
    primary = []
    
    # Wind speed is critical
    wind_speed = weather_data.get('wind_speed', 5)
    if wind_speed < 3.0:
        primary.append("Low Wind Speed (stagnant air trapping pollutants)")
    elif wind_speed < 5.0:
        primary.append("Moderate Wind (limited dispersion)")
    
    # Traffic/Time-based factors
    from datetime import datetime
    hour = datetime.now().hour
    if (8 <= hour <= 11) or (17 <= hour <= 21):
        primary.append("Rush Hour Traffic (increased vehicular emissions)")
    
    # Historical trend
    if current_aqi > 200:
        primary.append("Sustained High Emissions (accumulated pollutants)")
    
    # Humidity (high humidity can trap particles)
    humidity = weather_data.get('humidity', 50)
    if humidity > 70:
        primary.append("High Humidity (particle retention)")
    
    # Temperature inversion (cold weather)
    temp = weather_data.get('temp', 25)
    if temp < 15:
        primary.append("Temperature Inversion (pollution layer trapped)")
    
    # Add explicit factors from input
    for factor in factors:
        if factor not in [p.split('(')[0].strip() for p in primary]:
            primary.append(factor)
    
    return primary[:4]  # Top 4 factors

def _describe_trend(forecast_hourly):
    """Describe the forecast trend"""
    if not forecast_hourly or len(forecast_hourly) < 3:
        return "stable"
    
    first_third = forecast_hourly[:4]
    last_third = forecast_hourly[-4:] if len(forecast_hourly) >= 8 else forecast_hourly[-3:]
    
    avg_start = sum(first_third) / len(first_third)
    avg_end = sum(last_third) / len(last_third)
    
    change_pct = ((avg_end - avg_start) / avg_start) * 100 if avg_start > 0 else 0
    
    if change_pct > 15:
        return "increasing significantly"
    elif change_pct > 5:
        return "increasing gradually"
    elif change_pct < -15:
        return "decreasing significantly"
    elif change_pct < -5:
        return "decreasing gradually"
    else:
        return "relatively stable"

def _explain_why_high(current_aqi, primary_factors, weather_data):
    """Explain why AQI is high"""
    if current_aqi < 100:
        return "Air quality is within acceptable range."
    
    reasons = []
    if current_aqi > 200:
        reasons.append(f"AQI is critically high ({int(current_aqi)}) due to multiple contributing factors.")
    elif current_aqi > 150:
        reasons.append(f"AQI is elevated ({int(current_aqi)}) above healthy levels.")
    else:
        reasons.append(f"AQI is moderately high ({int(current_aqi)}).")
    
    if primary_factors:
        top_factor = primary_factors[0]
        reasons.append(f"Primary cause: {top_factor}.")
    
    return " ".join(reasons)

def _rank_factors(primary_factors, current_aqi, weather_data):
    """Rank contributing factors by importance"""
    ranked = []
    
    # Wind is usually most critical
    wind_speed = weather_data.get('wind_speed', 5)
    if wind_speed < 3.0:
        ranked.append({"factor": "Low Wind Speed", "impact": "high", "description": "Stagnant air prevents pollutant dispersion"})
    
    # Traffic during peak hours
    from datetime import datetime
    hour = datetime.now().hour
    if (8 <= hour <= 11) or (17 <= hour <= 21):
        ranked.append({"factor": "Rush Hour Traffic", "impact": "high", "description": "Increased vehicular emissions"})
    
    # High AQI itself indicates accumulation
    if current_aqi > 200:
        ranked.append({"factor": "Accumulated Pollutants", "impact": "high", "description": "Sustained emissions over time"})
    
    # Add other factors
    for factor in primary_factors[1:]:
        if factor not in [r["factor"] for r in ranked]:
            ranked.append({"factor": factor, "impact": "moderate", "description": "Contributing to pollution levels"})
    
    return ranked[:5]  # Top 5

def _fallback_explanation(current_aqi, factors, forecast_hourly=None, primary_factors=None, is_temporary=None):
    """Enhanced fallback rule-based logic"""
    if isinstance(current_aqi, dict):
        # Already enhanced format
        return current_aqi
    
    explanation_parts = []
    
    # Why high
    if current_aqi > 300:
        explanation_parts.append(f"AQI is critically high at {int(current_aqi)} (Hazardous level).")
    elif current_aqi > 200:
        explanation_parts.append(f"AQI is very high at {int(current_aqi)} (Very Unhealthy).")
    elif current_aqi > 150:
        explanation_parts.append(f"AQI is elevated at {int(current_aqi)} (Unhealthy).")
    elif current_aqi > 100:
        explanation_parts.append(f"AQI is moderate at {int(current_aqi)} (Unhealthy for Sensitive Groups).")
    else:
        explanation_parts.append(f"AQI is {int(current_aqi)} (Good to Moderate).")
    
    # Primary factors
    if primary_factors:
        explanation_parts.append(f"Main contributing factors: {', '.join(primary_factors[:2])}.")
    elif factors:
        explanation_parts.append(f"Contributing factors: {', '.join(factors)}.")
    
    # Trend persistence
    if forecast_hourly and len(forecast_hourly) >= 6:
        if is_temporary:
            explanation_parts.append("This appears to be a temporary spike; conditions should improve.")
        else:
            explanation_parts.append("Elevated levels are expected to persist; take precautions.")
    
    explanation = " ".join(explanation_parts) if explanation_parts else "Air quality monitoring in progress."
    
    # Return enhanced format
    return {
        "explanation": explanation,
        "primary_factors": primary_factors or factors or [],
        "trend_persistence": "temporary" if is_temporary else "persistent" if current_aqi > 150 else "stable",
        "trend_direction": _describe_trend(forecast_hourly) if forecast_hourly else "stable",
        "why_high": _explain_why_high(current_aqi, primary_factors or factors, {}),
        "contributing_factors": _rank_factors(primary_factors or factors, current_aqi, {})
    }

if __name__ == "__main__":
    dummy_data = {
        "current_aqi": 350,
        "main_factors": ["Low Wind", "High Traffic"],
        "forecast_hourly": [350, 355, 360, 365, 370, 360, 350, 340, 330, 320, 310, 300]
    }
    print(get_ai_explanation(dummy_data))
