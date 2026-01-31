from fastapi.testclient import TestClient
import sys
import os

# Add project root to sys.path to import backend modules
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from backend.main import app


# Don't instantiate client globally
# client = TestClient(app)

def test_endpoints():
    print("Testing AeroGuard Endpoints with TestClient (Fresh Load)...")
    
    with TestClient(app) as client:
        # 1. Test /stations
        try:
            print("\n1. Fetching Stations...")
            response = client.get("/stations")
            if response.status_code == 200:
                stations = response.json()
                print(f"✅ Success! Found {len(stations)} stations.")
                
                # Check for Mumbai stuff
                mumbai_stations = [s for s in stations if "Station_M" in s.get('name', '') or "Mumbai" in str(s)]
                if mumbai_stations:
                    print(f"✅ Verified Pan-India: Found {len(mumbai_stations)} Mumbai stations.")
                else:
                    print("⚠️ Warning: No Mumbai stations found in list.")
            else:
                print(f"❌ Failed: {response.status_code}")
        except Exception as e:
            print(f"❌ Error: {e}")

        # 2. Test /forecast (Delhi - Anand Vihar)
        try:
            print("\n2. Fetching Forecast (Delhi)...")
            lat, lon = 28.6469, 77.3160
            response = client.get(f"/forecast?lat={lat}&lon={lon}")
            if response.status_code == 200:
                data = response.json()
                print("✅ Success (Delhi)!")
                print(f"Station: {data['station']}")
                print(f"Current AQI: {data['current_aqi']}")
            else:
                print(f"❌ Failed: {response.text}")
        except Exception as e:
            print(f"❌ Error: {e}")

        # 3. Test /forecast (Mumbai)
        try:
            print("\n3. Fetching Forecast (Mumbai)...")
            # Mumbai City Center
            lat, lon = 19.0760, 72.8777
            response = client.get(f"/forecast?lat={lat}&lon={lon}")
            if response.status_code == 200:
                data = response.json()
                print("✅ Success (Mumbai)!")
                print(f"Station: {data['station']}")
                print(f"Current AQI: {data['current_aqi']}")
            else:
                print(f"❌ Failed: {response.text}")
        except Exception as e:
            print(f"❌ Error: {e}")

if __name__ == "__main__":
    test_endpoints()
