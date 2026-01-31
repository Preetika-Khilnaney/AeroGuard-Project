import pandas as pd
import numpy as np

def clean_and_prep_data(filepath):
    """
    Cleans the raw AQI dataset for ML training.
    """
    # 1. Load Data
    print("Loading data...")
    df = pd.read_csv(filepath)

    # 2. Rename Columns (Raw names are messy with symbols)
    # Map based on the sample you showed
    column_map = {
        'Timestamp': 'timestamp',
        'Station Name': 'station',
        'PM2.5 (Âµg/mÂ³)': 'pm25',
        'PM10 (Âµg/mÂ³)': 'pm10',
        'NO2 (Âµg/mÂ³)': 'no2',
        'AT (Â°C)': 'temp',       # Ambient Temperature
        'RH (%)': 'humidity',    # Relative Humidity
        'WS (m/s)': 'wind_speed',
        'WD (deg)': 'wind_dir',
        'CO (mg/mÂ³)': 'co'
    }
    
    # Only rename columns that exist
    df = df.rename(columns={k: v for k, v in column_map.items() if k in df.columns})
    
    # 3. Handle Timestamp
    df['timestamp'] = pd.to_datetime(df['timestamp'], errors='coerce')
    df = df.sort_values('timestamp')
    
    # 4. Filter for a specific station (Start with Anand Vihar as it's usually polluted)
    # Hackathon tip: Focus on 1-2 stations first for the demo.
    target_station = "Anand Vihar, Delhi - DPCC"
    if target_station in df['station'].unique():
        df = df[df['station'] == target_station].copy()
    
    # 5. Handle Missing Values (Interpolation is better for time-series than mean)
    numeric_cols = ['pm25', 'pm10', 'no2', 'temp', 'humidity', 'wind_speed', 'co']
    for col in numeric_cols:
        if col in df.columns:
            # Clean non-numeric garbage if any
            df[col] = pd.to_numeric(df[col], errors='coerce')
            # Interpolate missing values (Linear fills gaps smoothly)
            df[col] = df[col].interpolate(method='linear', limit_direction='both')

    # 6. Feature Engineering (The "Crazy" Part)
    
    # Extract Time features
    df['hour'] = df['timestamp'].dt.hour
    df['day_of_week'] = df['timestamp'].dt.dayofweek
    df['month'] = df['timestamp'].dt.month
    
    # Synthetic Traffic Feature (Since we don't have real traffic sensor)
    # Logic: Peak hours (8-11 AM & 5-9 PM) have high traffic (score 1.0), others lower.
    def get_traffic_score(h):
        if 8 <= h <= 11 or 17 <= h <= 21:
            return 1.0  # High Peak
        elif 7 <= h < 22:
            return 0.6  # Moderate Day
        else:
            return 0.2  # Low Night
            
    df['traffic_index'] = df['hour'].apply(get_traffic_score)
    
    # Lag Features (Past 1 hour values help predict next hour)
    df['pm25_lag1'] = df['pm25'].shift(1)
    df['wind_speed_lag1'] = df['wind_speed'].shift(1)
    
    # Drop rows with NaNs created by shifting
    df = df.dropna()
    
    print(f"Data cleaned! Rows: {len(df)}")
    return df

if __name__ == "__main__":
    # Test run
    # Replace 'data.csv' with your actual filename
    try:
        df = clean_and_prep_data("data.csv") 
        print(df.head())
        df.to_csv("cleaned_data.csv", index=False)
        print("Saved to cleaned_data.csv")
    except Exception as e:
        print(f"Error: {e}")