import numpy as np
from scipy.spatial.distance import cdist
import sys
import os

# Try importing PyKrige
try:
    from pykrige.ok import OrdinaryKriging
    HAS_PYKRIGE = True
except ImportError:
    HAS_PYKRIGE = False
    print("Warning: PyKrige not found. Falling back to IDW.")

# Add parent directory to path
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

# Import the dynamic coordinate lookup
from config import get_approx_coords, STATION_COORDS

def get_station_locations(station_names_list=None):
    """
    Returns a list of station names and a numpy array of their coordinates.
    If station_names_list is provided, looks up coords for those specific stations.
    Otherwise, defaults to the static STATION_COORDS list.
    """
    if station_names_list is None:
        station_names_list = list(STATION_COORDS.keys())
        
    final_names = []
    coords = []
    
    for name in station_names_list:
        # Use the dynamic lookup which handles both static and synthetic coords
        loc = get_approx_coords(name)
        if loc and loc['lat'] is not None and loc['lon'] is not None:
            final_names.append(name)
            coords.append([loc['lat'], loc['lon']])
            
    if not coords:
        return [], np.array([])
        
    return final_names, np.array(coords)

def find_nearest_station(lat, lon, candidate_stations=None):
    """
    Finds the nearest station to the given latitude and longitude.
    Args:
        lat (float): Latitude
        lon (float): Longitude
        candidate_stations (list): Optional list of station names to search against. 
                                   If None, uses static list from config.
    Returns: (station_name, distance_km)
    """
    station_names, coords = get_station_locations(candidate_stations)
    
    if not station_names or len(coords) == 0:
        return None, float('inf')
    
    # User location
    user_loc = np.array([[lat, lon]])
    
    # Calculate Euclidean distance
    distances = cdist(user_loc, coords, metric='euclidean')[0]
    
    # Convert degrees to km roughly (1 deg ~ 111km)
    distances_km = distances * 111
    
    min_idx = np.argmin(distances_km)
    return station_names[min_idx], distances_km[min_idx]

def interpolate_idw(lat, lon, station_values, power=2):
    """
    IDW Interpolation (Fallback)
    """
    # station_values keys are the candidate stations
    candidate_stations = list(station_values.keys())
    station_names, coords = get_station_locations(candidate_stations)
    
    if not station_names: return None

    vals = []
    active_coords = []
    
    # Map back values to the coordinates
    # station_names from get_station_locations matches coords indices
    for i, name in enumerate(station_names):
        if name in station_values and station_values[name] is not None:
            vals.append(station_values[name])
            active_coords.append(coords[i])
            
    if not vals: return None
        
    active_coords = np.array(active_coords)
    vals = np.array(vals)
    
    # Start IDW
    dist = cdist(np.array([[lat, lon]]), active_coords, metric='euclidean')[0]
    if np.min(dist) < 1e-6: return vals[np.argmin(dist)]
    
    weights = 1.0 / (dist ** power)
    return np.sum(weights * vals) / np.sum(weights)

def interpolate_kriging(lat, lon, station_values):
    """
    Ordinary Kriging Interpolation.
    """
    if not HAS_PYKRIGE:
        return interpolate_idw(lat, lon, station_values)
        
    # Prepare data
    candidate_stations = list(station_values.keys())
    station_names, coords = get_station_locations(candidate_stations)
    
    vals = []
    active_coords = []
    
    for i, name in enumerate(station_names):
        # Ensure we have a value and coordinate
        if name in station_values and station_values[name] is not None:
             vals.append(float(station_values[name]))
             active_coords.append(coords[i])
            
    if len(vals) < 5:
        # Kriging is unstable with very few points, fallback to IDW
        return interpolate_idw(lat, lon, station_values)
        
    active_coords = np.array(active_coords)
    vals = np.array(vals)
    
    try:
        # Create Ordinary Kriging Model
        ok = OrdinaryKriging(
            active_coords[:, 0], # Latitudes (Y)
            active_coords[:, 1], # Longitudes (X) 
            vals,
            variogram_model='linear',
            verbose=False,
            enable_plotting=False
        )
        
        # Execute Kriging
        z, ss = ok.execute('points', [lat], [lon])
        return float(z[0])
    except Exception as e:
        print(f"Kriging failed: {e}. Fallback to IDW.")
        return interpolate_idw(lat, lon, station_values)

if __name__ == "__main__":
    # Test
    print("Testing Spatial Module...")
    # Test with a mock dynamic station
    try:
        val = interpolate_kriging(28.6304, 77.2177, {"Station_M1": 50, "Station_D1": 100})
        print(f"Interpolated Value (Dynamic): {val}")
    except Exception as e:
        print(f"Test failed: {e}")
