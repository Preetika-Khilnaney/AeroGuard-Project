import os
import joblib
import pandas as pd
import numpy as np
import xgboost as xgb
from datetime import timedelta
import sys

# Try importing Prophet
try:
    from prophet import Prophet
    HAS_PROPHET = True
except ImportError:
    HAS_PROPHET = False
    print("Warning: Prophet not found. Falling back to pure XGBoost.")

sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
try:
    from services.data_loader import load_all_data, calculate_traffic_index
except ImportError:
    pass

MODEL_DIR = os.path.join(os.path.dirname(os.path.dirname(os.path.abspath(__file__))), "models")
os.makedirs(MODEL_DIR, exist_ok=True)

FEATURES = [
    'hour', 'day_of_week', 'month', 'traffic_index',
    'pm25_lag1', 'wind_speed_lag1', 
    'temp', 'humidity', 'wind_speed', 'no2', 'pm10'
]
TARGET = 'pm25'

def train_prophet_xgboost(df, station_name):
    """
    Trains a Hybrid Model:
    1. Prophet models the trend & seasonality.
    2. XGBoost models the residuals (errors) using exogenous features.
    """
    # 1. Prepare Prophet Data
    prophet_df = df.reset_index()[['timestamp', TARGET]].rename(columns={'timestamp': 'ds', TARGET: 'y'})
    
    # Train Prophet
    m = Prophet(daily_seasonality=True, yearly_seasonality=False, weekly_seasonality=True)
    m.add_country_holidays(country_name='IN')
    m.fit(prophet_df)
    
    # Get Prophet Predictions (Trend)
    forecast = m.predict(prophet_df)
    df['trend'] = forecast['yhat'].values
    
    # Calculate Residuals
    df['residuals'] = df[TARGET] - df['trend']
    
    # 2. Train XGBoost on Residuals
    X = df[FEATURES]
    y = df['residuals']
    
    xgb_model = xgb.XGBRegressor(
        objective='reg:squarederror',
        n_estimators=100,
        learning_rate=0.1,
        max_depth=5,
        n_jobs=-1
    )
    xgb_model.fit(X, y)
    
    # Save both models
    safe_name = station_name.replace(" ", "_").lower()
    
    # Save Prophet model (Prophet serialization is tricky, using joblib often works but json is safer officially. stick to joblib for hackathon speed)
    joblib.dump(m, os.path.join(MODEL_DIR, f"prophet_{safe_name}.pkl"))
    joblib.dump(xgb_model, os.path.join(MODEL_DIR, f"xgb_resid_{safe_name}.pkl"))
    
    print(f"Saved Hybrid models for {station_name}")
    return True

def train_models(data_dir):
    """
    Trains models for each station.
    """
    print("Loading data...")
    stations_data = load_all_data(data_dir)
    trained_stations = []

    for station_name, df in stations_data.items():
        print(f"Training model for {station_name}...")
        
        # Pre-checks
        if TARGET not in df.columns: continue
        model_df = df.dropna(subset=FEATURES + [TARGET])
        if model_df.empty: continue

        # Hybrid Training if Prophet available
        if HAS_PROPHET and len(model_df) > 100: # Prophet needs some history
            try:
                train_prophet_xgboost(model_df.copy(), station_name)
                trained_stations.append(station_name)
                continue
            except Exception as e:
                print(f"Prophet training failed for {station_name}: {e}. Fallback to XGBoost.")

        # Fallback / Standard XGBoost
        X = model_df[FEATURES]
        y = model_df[TARGET]

        model = xgb.XGBRegressor(objective='reg:squarederror', n_estimators=100)
        model.fit(X, y)

        safe_name = station_name.replace(" ", "_").lower()
        joblib.dump(model, os.path.join(MODEL_DIR, f"model_{safe_name}.pkl"))
        print(f"Saved XGBoost model to {safe_name}")
        trained_stations.append(station_name)

    print(f"Training complete. Processed {len(trained_stations)} stations.")
    return trained_stations

def load_model(station_name):
    """
    Loads a specific station's model (Standard XGBoost).
    """
    safe_name = station_name.replace(" ", "_").lower()
    model_path = os.path.join(MODEL_DIR, f"model_{safe_name}.pkl")
    
    if not os.path.exists(model_path):
        return None
    
    return joblib.load(model_path)

def predict_next_12_hours(station_name, current_data):
    """
    Predicts next 12 hours. Handles both Hybrid and Pure XGBoost models.
    """
    safe_name = station_name.replace(" ", "_").lower()
    
    # Check for Hybrid Model first
    prophet_path = os.path.join(MODEL_DIR, f"prophet_{safe_name}.pkl")
    xgb_resid_path = os.path.join(MODEL_DIR, f"xgb_resid_{safe_name}.pkl")
    pure_xgb_path = os.path.join(MODEL_DIR, f"model_{safe_name}.pkl")
    
    forecast_hourly = []
    start_time = pd.Timestamp.now()
    
    # --- Hybrid Prediction Logic ---
    if HAS_PROPHET and os.path.exists(prophet_path) and os.path.exists(xgb_resid_path):
        try:
            m = joblib.load(prophet_path)
            xgb_model = joblib.load(xgb_resid_path)
            
            # 1. Prophet Future DataFrame
            future = m.make_future_dataframe(periods=12, freq='H', include_history=False)
            # Propagate start date? m.make_future_dataframe starts from end of training data usually. 
            # For hackathon realtime inference, we must manually construct 'ds'
            future['ds'] = [start_time + timedelta(hours=i+1) for i in range(12)]
            
            # Predict Trend
            fcst = m.predict(future)
            trends = fcst['yhat'].values
            
            # 2. XGBoost Residuals Loop
            current_lag_pm25 = current_data.get('pm25', 0)
            # ... (Exogenous setup same as pure XGB)
            
            for i in range(12):
                trend_val = trends[i]
                
                # ... Prepare input for XGB ...
                # (Simplified input construction for brevity - same logic as before)
                future_time = start_time + timedelta(hours=i+1)
                input_data = {
                    'hour': future_time.hour,
                    'day_of_week': future_time.dayofweek,
                    'month': future_time.month,
                    'traffic_index': calculate_traffic_index(future_time.hour),
                    'pm25_lag1': current_lag_pm25,
                    'wind_speed_lag1': current_data.get('wind_speed', 0),
                    'temp': current_data.get('temp', 25),
                    'humidity': current_data.get('humidity', 50),
                    'wind_speed': current_data.get('wind_speed', 0),
                    'no2': current_data.get('no2', 40),
                    'pm10': current_data.get('pm10', 100)
                }
                input_df = pd.DataFrame([input_data], columns=FEATURES)
                
                residual_pred = xgb_model.predict(input_df)[0]
                final_pred = max(0, trend_val + residual_pred)
                
                forecast_hourly.append(float(final_pred))
                current_lag_pm25 = final_pred
                
            return forecast_hourly
            
        except Exception as e:
            print(f"Hybrid prediction error: {e}. Falling back...")

    # --- Pure XGBoost Logic (Fallback) ---
    if os.path.exists(pure_xgb_path):
        model = joblib.load(pure_xgb_path)
        current_lag_pm25 = current_data.get('pm25', 0)
        
        for i in range(1, 13):
            future_time = start_time + timedelta(hours=i)
            input_data = {
                'hour': future_time.hour,
                'day_of_week': future_time.dayofweek,
                'month': future_time.month,
                'traffic_index': calculate_traffic_index(future_time.hour),
                'pm25_lag1': current_lag_pm25,
                'wind_speed_lag1': current_data.get('wind_speed', 0),
                'temp': current_data.get('temp', 25),
                'humidity': current_data.get('humidity', 50),
                'wind_speed': current_data.get('wind_speed', 0),
                'no2': current_data.get('no2', 40),
                'pm10': current_data.get('pm10', 100)
            }
            input_df = pd.DataFrame([input_data], columns=FEATURES)
            prediction = float(max(0, model.predict(input_df)[0]))
            forecast_hourly.append(prediction)
            current_lag_pm25 = prediction
            
        return forecast_hourly
        
    raise ValueError(f"No model found for {station_name}")

if __name__ == "__main__":
    data_dir = os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(__file__))), 'data')
    train_models(data_dir)
