import os
import pandas as pd
import numpy as np
from glob import glob
from datetime import datetime, timedelta
import sys

# Add parent directory to path to allow importing config
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
from config import STATION_COORDS, get_approx_coords

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))), 'data')

def calculate_traffic_index(hour):
    """Simulate Traffic Index (0-100) based on hour of day"""
    if 8 <= hour <= 11 or 17 <= hour <= 21:
        return np.random.randint(70, 100)
    elif 12 <= hour <= 16:
        return np.random.randint(40, 70)
    else:
        return np.random.randint(10, 40)

def load_standard_delhi_files(data_dir):
    """Loads the original detailed Delhi CSV files."""
    cleaned_stations = {}
    csv_files = glob(os.path.join(data_dir, "*.csv"))
    
    print(f"Found {len(csv_files)} detailed Delhi CSV files.")
    
    for file_path in csv_files:
        filename = os.path.basename(file_path).lower()
        if "india-data" in file_path: continue # Skip the folder itself if glob picks it up oddly
        
        # Infer Station Name
        station_name = "Unknown"
        for key in STATION_COORDS.keys():
            if key.lower().replace(" ", "") in filename.replace("-", "").replace("_", ""):
                station_name = key
                break
        
        if station_name == "Unknown":
            # Fallback extraction
            parts = filename.split('-')
            if len(parts) > 2:
                station_name = parts[1].capitalize()

        try:
            df = pd.read_csv(file_path)
            
            # Normalize Columns more roughly first
            clean_cols = []
            seen_cols = set()
            for c in df.columns:
                c_lower = c.strip().lower().replace(" ", "").replace(".", "")
                final_name = c_lower
                
                if "pm25" in c_lower: final_name = "pm25"
                elif "pm10" in c_lower: final_name = "pm10"
                elif "no2" in c_lower: final_name = "no2"
                elif "ws" in c_lower and "vws" not in c_lower: final_name = "wind_speed"
                elif "rh" in c_lower: final_name = "humidity"
                elif "at" in c_lower and "lat" not in c_lower: final_name = "temp"
                elif "date" in c_lower or "timestamp" in c_lower: final_name = "timestamp"
                
                # Check for duplicates
                if final_name in seen_cols:
                    final_name = f"{final_name}_{len(seen_cols)}" # Make unique
                
                seen_cols.add(final_name)
                clean_cols.append(final_name)
            
            df.columns = clean_cols
            
            # If duplicates created e.g. pm25 and pm25_1, we likely want the first one or we drop the others.
            # Ideally we just keep the 'primary' ones.
            # Let's filter df to only keep the CLEAN names we care about first
            
            # Reload known cols only (filter duplicates by name)
            df = df.loc[:, ~df.columns.duplicated()]


            
            if 'timestamp' not in df.columns:
                continue

            # Robust Datetime Parsing
            df['timestamp'] = pd.to_datetime(df['timestamp'], format='mixed', errors='coerce')
            
            # Enforce Numeric PM2.5 (handle 'None', '-', etc)
            df['pm25'] = pd.to_numeric(df['pm25'], errors='coerce')
            
            df.dropna(subset=['timestamp', 'pm25'], inplace=True)
            df.set_index('timestamp', inplace=True)
            
            if len(df) == 0:
                print(f"Warning: Dataframe empty after cleaning for {filename}")
                print(f"Sample columns found: {clean_cols[:5]}")
                continue
            
            # Feature Engineering
            df['hour'] = df.index.hour
            df['day_of_week'] = df.index.dayofweek
            df['month'] = df.index.month
            df['traffic_index'] = df['hour'].apply(calculate_traffic_index)
            
            # Lag Features
            df['pm25_lag1'] = df['pm25'].shift(1)
            df['wind_speed_lag1'] = df.get('wind_speed', 0).shift(1)
            
            # Keep only used columns to avoid dropna killing data due to unused empty cols
            used_cols = ['pm25', 'pm25_lag1', 'hour', 'day_of_week', 'month', 'traffic_index', 'wind_speed_lag1']
            # Optional weather cols
            for col in ['temp', 'humidity', 'wind_speed', 'no2', 'pm10']:
                if col in df.columns: used_cols.append(col)
                
            df = df[used_cols].copy()
            
            # Ensure all feature columns are numeric
            for col in df.columns:
                if col != 'timestamp':
                    df[col] = pd.to_numeric(df[col], errors='coerce')
            
            # Smart Fill for missing weather/features
            defaults = {
                'temp': 25.0,
                'humidity': 50.0,
                'wind_speed': 5.0,
                'no2': 40.0,
                'pm10': 100.0,
                'wind_speed_lag1': 5.0
            }
            df.fillna(value=defaults, inplace=True)
            df.fillna(method='ffill', inplace=True) # Fill remaining holes
            
            # Check before drop (Debug) - Keep this for sanity
            if len(df.dropna()) == 0 and len(df) > 0:
                print(f"DEBUG: {filename} has {len(df)} rows but 0 after dropna.")
                print("NaN counts:\n", df.isna().sum())
            
            df.dropna(inplace=True)
            
            print(f"Loaded {len(df)} rows for DETAILED station: {station_name}")
            cleaned_stations[station_name] = df
            
        except Exception as e:
            print(f"Error processing {filename}: {e}")
            
    return cleaned_stations

def load_pan_india_data(data_dir):
    """Loads the new aggregated 'station_hour.csv'."""
    india_file = os.path.join(data_dir, "india-data", "station_hour.csv")
    cleaned_stations = {}
    
    if not os.path.exists(india_file):
        print("India data file not found.")
        return {}
        
    print(f"Loading Pan-India data from {india_file}...")
    try:
        # Load big CSV
        all_df = pd.read_csv(india_file) # Cols: City,Datetime,Station,PM2.5,...
        
        # Standardize main columns
        all_df.rename(columns={
            'Datetime': 'timestamp',
            'PM2.5': 'pm25',
            'PM10': 'pm10',
            'NO2': 'no2',
            'AQI': 'aqi' # Use as calc base or feature
        }, inplace=True)
        
        all_df['timestamp'] = pd.to_datetime(all_df['timestamp'], errors='coerce')
        all_df.dropna(subset=['timestamp', 'pm25'], inplace=True)
        
        # Group by Station
        for station_id, df_group in all_df.groupby('Station'):
            # Only keep if enough data
            if len(df_group) < 50: continue
            
            city = df_group.iloc[0]['City'] if 'City' in df_group.columns else "Unknown"
            
            # Sort
            df_group = df_group.sort_values('timestamp').set_index('timestamp')
            
            # Add synthetic features missing in this dataset
            df_group['hour'] = df_group.index.hour
            df_group['day_of_week'] = df_group.index.dayofweek
            df_group['month'] = df_group.index.month
            df_group['traffic_index'] = df_group['hour'].apply(calculate_traffic_index)
            
            # Defaults for missing weather (since this dataset is pollution-focused)
            if 'wind_speed' not in df_group.columns: df_group['wind_speed'] = np.random.uniform(0.5, 5.0, len(df_group))
            if 'temp' not in df_group.columns: df_group['temp'] = np.random.uniform(20, 35, len(df_group))
            if 'humidity' not in df_group.columns: df_group['humidity'] = 50.0
            
            # Lag
            df_group['pm25_lag1'] = df_group['pm25'].shift(1)
            df_group['wind_speed_lag1'] = df_group['wind_speed'].shift(1)
            
            df_group.fillna(method='ffill', inplace=True)
            df_group.dropna(inplace=True)
            
            # Register generic ID -> approximate coords?
            # We don't write to config here, but it will be looked up dynamically via get_approx_coords in main.py
            
            print(f"Loaded {len(df_group)} rows for PAN-INDIA station: {station_id} ({city})")
            cleaned_stations[station_id] = df_group
            
    except Exception as e:
        print(f"Error loading India data: {e}")
        
    return cleaned_stations

def load_all_data(data_dir):
    """Merges Detailed Delhi Data + Pan-India Data"""
    # 1. Load Standard Delhi
    stations = load_standard_delhi_files(data_dir)
    
    # 2. Load Pan-India
    india_stations = load_pan_india_data(data_dir)
    
    # 3. Merge (Prefer Detailed Delhi if duplicate naming exists, though names usually differ)
    for name, df in india_stations.items():
        if name not in stations:
            stations[name] = df
        else:
            print(f"Skipping {name} from India data in favor of detailed CSV.")
            
    print(f"Total Unique Stations Loaded: {len(stations)}")
    return stations

def get_station_coords(station_name):
    return get_approx_coords(station_name)
    
if __name__ == "__main__":
    data = load_all_data(DATA_DIR)
