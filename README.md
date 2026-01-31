# AeroGuard: Hyper-Local Air Quality & Health Risk Forecaster

## Hackathon Project (Team 72 - Runtime Terrors)

AeroGuard is an intelligent backend system that provides hyper-local air quality forecasts, personalized health advice, and "Green Path" routing. It uses a Hybrid ML engine (Prophet + XGBoost), Spatial Intelligence (Kriging), and Generative AI (Google Gemini) to explain pollution patterns.

### Features

1.  **Hybrid Prediction Engine**: 12-hour AQI forecasts specific to the station.
2.  **Hyper-Local Intelligence**: Estimates air quality for any lat/lon in Delhi using Kriging.
3.  **Persona Shield**: Health mandates for Children, Athletes, and the General Public.
4.  **"Why" Engine**: AI-generated explanations for pollution levels.
5.  **Green Path**: Route suggestions prioritizing lower pollution exposure.
6.  **What-If Scenario Simulator**: Input hypothetical interventions (EV conversion, green cover, odd-even, industrial reduction, WFH) and see projected PM2.5, PM10, NO₂, AQI and health impacts (asthma prevented, life-years gained). Baseline calibrated from `data/indian_air_quality_scenario_simulator.csv`; aligned with WHO/CPCB/SAFAR.

### Setup

1.  **Install Dependencies**

    ```bash
    pip install pandas numpy fastapi uvicorn xgboost scikit-learn prophet pykrige google-generativeai python-dotenv joblib requests scipy
    ```

    _(Note: If Prophet installation fails on Windows, the system will automatically fallback to a pure XGBoost model)._

2.  **Configuration**
    Ensure you have a `.env` file in the root directory:

    ```
    GEMINI_API_KEY="your_google_gemini_api_key_here"
    ```

3.  **Train Models**
    Before running the server, train the machine learning models:
    ```bash
    python backend/ml/engine.py
    ```

### Running the Application

1.  **Start the Backend Server**

    ```bash
    python backend/main.py
    ```

    The server will start at `http://0.0.0.0:8000`.

2.  **Verify Endpoints**
    You can use the provided test script to verify all features:

    ```bash
    python backend/test_api.py
    ```

3.  **API Documentation**
    Visit `http://localhost:8000/docs` for the interactive Swagger UI.

### Folder Structure

- `backend/`
  - `main.py`: FastAPI application and endpoints.
  - `config.py`: Configuration and coordinates.
  - `services/`: Data loader and LLM service.
  - `ml/`: Machine learning engine (training/inference) and spatial intelligence.
  - `models/`: Saved `.pkl` model files.
- `data/`: CSV datasets (includes `indian_air_quality_scenario_simulator.csv` for the What-If simulator).
- `backend/services/scenario_simulator.py`: Scenario baseline loading and intervention impact logic.
