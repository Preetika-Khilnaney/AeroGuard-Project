
STATION_COORDS = {
    "Anand Vihar": {"lat": 28.6469, "lon": 77.3160},
    "Ashok Vihar": {"lat": 28.6953, "lon": 77.1813},
    "Aya Nagar": {"lat": 28.4701, "lon": 77.1275},
    "Bawana": {"lat": 28.7762, "lon": 77.0510},
    "Dwarka": {"lat": 28.5710, "lon": 77.0719},
    "IGI Airport": {"lat": 28.5627, "lon": 77.1180},
    "ITO": {"lat": 28.6286, "lon": 77.2410},
    "Jahangirpuri": {"lat": 28.7328, "lon": 77.1706},
    "Lodhi Road": {"lat": 28.5884, "lon": 77.2291},
    "Mundka": {"lat": 28.6846, "lon": 77.0766},
    "Najafgarh": {"lat": 28.6143, "lon": 76.9860},
    "Narela": {"lat": 28.8228, "lon": 77.1019},
    "Okhla Phase 2": {"lat": 28.5307, "lon": 77.2712},
    "Patparganj": {"lat": 28.6237, "lon": 77.2872},
    "Punjabi Bagh": {"lat": 28.6683, "lon": 77.1167},
    "Pusa": {"lat": 28.6396, "lon": 77.1462},
    "R K Puram": {"lat": 28.5632, "lon": 77.1869},
    "Rohini": {"lat": 28.7325, "lon": 77.1199},
    "Shadipur": {"lat": 28.6514, "lon": 77.1473},
    "Vivek Vihar": {"lat": 28.6723, "lon": 77.3152},
    "Wazirpur": {"lat": 28.6997, "lon": 77.1654}
}

CITY_CENTERS = {
    "Delhi": {"lat": 28.6139, "lon": 77.2090},
    "Mumbai": {"lat": 19.0760, "lon": 72.8777},
    "Chennai": {"lat": 13.0827, "lon": 80.2707},
    "Kolkata": {"lat": 22.5726, "lon": 88.3639},
    "Bangalore": {"lat": 12.9716, "lon": 77.5946},
    "Ahmedabad": {"lat": 23.0225, "lon": 72.5714},
    "Lucknow": {"lat": 26.8467, "lon": 80.9462},
    "Hyderabad": {"lat": 17.3850, "lon": 78.4867}
}

def get_approx_coords(station_name, city_name=None):
    """
    Returns coordinates for a station. 
    1. Look up explicit STATION_COORDS (High Precision).
    2. If missing, generate synthetic coords around the CITY center (Low Precision/Visual).
    """
    if station_name in STATION_COORDS:
        return STATION_COORDS[station_name]
    
    # Heuristic for new dataset names like "Station_M1" (Mumbai)
    # If we don't know the city, try to guess from prefix or similar
    
    target_city = city_name
    
    # Guess city from station ID if city not provided
    if not target_city:
        if "Station_M" in station_name: target_city = "Mumbai"
        elif "Station_C" in station_name: target_city = "Chennai"
        elif "Station_K" in station_name: target_city = "Kolkata"
        elif "Station_B" in station_name: target_city = "Bangalore"
        elif "Station_D" in station_name: target_city = "Delhi"
    
    if target_city and target_city in CITY_CENTERS:
        center = CITY_CENTERS[target_city]
        # Hash the name to get a consistent pseudo-random offset
        h = hash(station_name)
        lat_offset = (h % 100) / 2000.0  # +/- 0.05 degrees (~5km)
        lon_offset = ((h // 100) % 100) / 2000.0
        
        return {
            "lat": center["lat"] + lat_offset,
            "lon": center["lon"] + lon_offset
        }
    
    return None

