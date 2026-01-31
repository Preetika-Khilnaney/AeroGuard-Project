import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import Navbar from '../components/layout/Navbar';
import MapCanvas from '../components/3d/MapCanvas';
import ControlDeck from '../components/dashboard/ControlDeck';
import NeuroSymbolicCard from '../components/dashboard/NeuroSymbolicCard';
import ForecastPanel from '../components/dashboard/ForecastPanel';
import { getHeatmap, getForecast, getStations } from '../api';

// Mock Data Fallback
const MOCK_HEATMAP = Array.from({ length: 80 }, () => ({
    lat: 28.6139 + (Math.random() - 0.5) * 0.15,
    lon: 77.2090 + (Math.random() - 0.5) * 0.15,
    value: Math.floor(50 + Math.random() * 350)
}));

// Persona-specific mock advice so ATH/SEN work even when API is unavailable
const MOCK_PERSONA_ADVICE = {
    general: "Air quality is acceptable. Reduce prolonged exertion if AQI rises.",
    active: "Reduce intensity of outdoor activities. Avoid prolonged or heavy exertion; take more breaks.",
    sensitive: "Limit outdoor activity. Wear a mask if stepping out. Sensitive individuals should avoid prolonged exertion."
};

const getMockForecast = (persona = 'general') => ({
    current_aqi: 187,
    station: "Anand Vihar",
    forecast_hourly: [190, 195, 210, 225, 240, 235, 220, 200, 185, 170, 160, 155],
    forecast_6h: [190, 195, 210, 225, 240, 235],
    station_data: { wind_speed: 8.5, humidity: 62 },
    ai_explanation: "ANALYSIS: Elevated PM2.5 levels detected in the region due to vehicular emissions and reduced wind dispersion. ADVISORY: Check persona-specific advice below.",
    risk_category: "High",
    persona_assessment: {
        risk_category: "High",
        advice: MOCK_PERSONA_ADVICE[persona] || MOCK_PERSONA_ADVICE.general
    },
    health_advice: {
        general: MOCK_PERSONA_ADVICE.general,
        active: MOCK_PERSONA_ADVICE.active,
        sensitive: MOCK_PERSONA_ADVICE.sensitive
    }
});

const DashboardPage = () => {
    const [heatmapData, setHeatmapData] = useState([]);
    const [sensorData, setSensorData] = useState([]); // [NEW] Station Data
    const [forecastData, setForecastData] = useState(null);
    const [loading, setLoading] = useState(true);
    const [persona, setPersona] = useState('general');
    const [viewState, setViewState] = useState({
        longitude: 77.2090,
        latitude: 28.6139,
        zoom: 10.5,
        pitch: 0,
        bearing: 0
    });

    useEffect(() => {
        const loadData = async () => {
            try {
                // Fetch Heatmap (Grid) AND Stations (Points)
                const [heat, stations, forecast] = await Promise.all([
                    getHeatmap().catch(() => MOCK_HEATMAP),
                    getStations().catch(() => []), // Define separate call if needed, or use mock
                    getForecast(28.6139, 77.2090, persona).catch(() => getMockForecast(persona))
                ]);
                
                setHeatmapData(heat?.length ? heat : MOCK_HEATMAP);
                // If stations API fails, generate mock sensor points consistent with Delhi
                setSensorData(stations?.length ? stations : [
                    { station: "Anand Vihar", lat: 28.6469, lon: 77.3160, value: 320 },
                    { station: "Punjabi Bagh", lat: 28.6616, lon: 77.1268, value: 210 },
                    { station: "Mandir Marg", lat: 28.6365, lon: 77.1994, value: 180 },
                    { station: "R.K. Puram", lat: 28.5639, lon: 77.1818, value: 195 },
                    { station: "Dwarka", lat: 28.5823, lon: 77.0500, value: 150 },
                    { station: "IGI Airport", lat: 28.5562, lon: 77.1000, value: 160 }
                ]); 
                setForecastData(forecast || getMockForecast(persona));
            } catch {
                setHeatmapData(MOCK_HEATMAP);
                setSensorData([
                    { station: "Anand Vihar", lat: 28.6469, lon: 77.3160, value: 320 },
                    { station: "Mandir Marg", lat: 28.6365, lon: 77.1994, value: 180 }
                ]);
                setForecastData(getMockForecast(persona));
            } finally {
                setLoading(false);
            }
        };
        loadData();
    }, [persona]); // Refresh when persona changes

    const handleSearch = async (query) => {
        setLoading(true);
        // Simulate search delay
        setTimeout(() => setLoading(false), 1000);
    };

    const handleStationClick = async (stationInfo) => {
        // When clicking a sensor, update the dashboard forecast
        setLoading(true);
        try {
            const data = await getForecast(stationInfo.lat, stationInfo.lon, persona);
            setForecastData({
                ...data, 
                station: stationInfo.station // Ensure name updates
            });
        } catch {
             setForecastData({
                ...getMockForecast(persona),
                station: stationInfo.station,
                current_aqi: stationInfo.value
            });
        }
        setLoading(false);
    };

    const handleCityJump = async (city) => {
        setLoading(true);
        
        // 1. Fetch Forecast for City Center
        try {
            const forecast = await getForecast(city.lat, city.lon, persona);
            setForecastData({
                ...forecast,
                station: city.name 
            });

            // 2. Fetch Heatmap for this City's Region
            // Define a rough viewbox around the city (+/- 0.3 degrees)
            const bounds = {
                lat_min: city.lat - 0.2,
                lat_max: city.lat + 0.2,
                lon_min: city.lon - 0.2,
                lon_max: city.lon + 0.2
            };
            const heat = await getHeatmap(bounds);
            setHeatmapData(heat?.length ? heat : generateMockForCity(city));

            // 3. Update Map ViewState (We pass this down to MapCanvas to force flyTo)
            // Implementation: We'll add a 'viewState' prop to MapCanvas or expose a method.
            // For now, simpler: Trigger a prop change that MapCanvas reacts to.
            setViewState({
               longitude: city.lon,
               latitude: city.lat,
               zoom: 11,
               pitch: 0,
               bearing: 0,
               transitionDuration: 2000 
            });

        } catch (e) {
            console.error("Failed to fetch city data", e);
        }
        setLoading(false);
    };

    // Helper for mocks if API fails (redundancy)
    const generateMockForCity = (city) => {
        return Array.from({ length: 50 }, () => ({
            lat: city.lat + (Math.random() - 0.5) * 0.4,
            lon: city.lon + (Math.random() - 0.5) * 0.4,
            value: Math.floor(50 + Math.random() * 200)
        }));
    };

    const CITIES = [
        { name: "DELHI", lat: 28.6139, lon: 77.2090 },
        { name: "MUMBAI", lat: 19.0760, lon: 72.8777 },
        { name: "BLR", lat: 12.9716, lon: 77.5946 },
        { name: "CHENNAI", lat: 13.0827, lon: 80.2707 },
        { name: "KOLKATA", lat: 22.5726, lon: 88.3639 }
    ];

    return (
        <div className="relative w-screen h-screen overflow-hidden bg-slate-950">
            <Navbar />

            {/* City Quick Nav */}
            <div className="absolute top-20 left-1/2 -translate-x-1/2 z-20 flex gap-2">
                {CITIES.map(c => (
                    <button 
                        key={c.name}
                        onClick={() => handleCityJump(c)}
                        className="px-4 py-1 bg-black/80 border border-white/20 text-xs font-mono text-zinc-400 hover:text-white hover:border-white transition-all uppercase tracking-wider backdrop-blur-md"
                    >
                        {c.name}
                    </button>
                ))}
            </div>

            {/* 3D Map Background */}
            <MapCanvas 
                heatmapData={heatmapData} 
                sensorData={sensorData} 
                persona={persona} 
                onStationClick={handleStationClick}
                viewState={viewState}
                onViewStateChange={({viewState}) => setViewState(viewState)}
            />

            {/* Control Deck - Left */}
            <ControlDeck 
                persona={persona}
                onPersonaChange={setPersona} 
                onSearch={handleSearch}
            />

            {/* AI Insight - Top Right */}
            <NeuroSymbolicCard 
                aiExplanation={forecastData?.ai_explanation}
                loading={loading}
            />

            {/* Forecast Panel - Bottom */}
            <ForecastPanel 
                data={forecastData}
                loading={loading}
                persona={persona}
            />

            {/* Loading Overlay */}
            {loading && (
                <div className="absolute inset-0 z-50 bg-black/80 flex items-center justify-center">
                    <motion.div 
                        initial={{ scale: 0.8, opacity: 0 }}
                        animate={{ scale: 1, opacity: 1 }}
                        className="text-center"
                    >
                        <div className="w-16 h-16 border-4 border-aero-green/30 border-t-aero-green rounded-full animate-spin mx-auto mb-4" />
                        <p className="font-space text-aero-green">Initializing Sensors...</p>
                    </motion.div>
                </div>
            )}
        </div>
    );
};

export default DashboardPage;
