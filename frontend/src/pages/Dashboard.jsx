import React, { useEffect, useState } from 'react';
import Layout from '../components/layout/Layout';
import GlassCard from '../components/ui/GlassCard';
import LeafletMap from '../components/ui/LeafletMap';
import ForecastChart from '../components/ui/ForecastChart';
import { getStations, getForecast } from '../api';
import { Loader2, Wind, AlertTriangle, CheckCircle, BrainCircuit } from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';

const Dashboard = () => {
    const [stations, setStations] = useState([]);
    const [loadingMap, setLoadingMap] = useState(true);
    const [selectedStation, setSelectedStation] = useState(null);
    const [forecastData, setForecastData] = useState(null);
    const [loadingForecast, setLoadingForecast] = useState(false);

    useEffect(() => {
        const fetchStations = async () => {
             try {
                 const data = await getStations();
                 setStations(data);
             } catch (e) {
                 console.error("Failed to load stations", e);
             } finally {
                 setLoadingMap(false);
             }
        };
        fetchStations();
    }, []);

    const handleStationSelect = async (station) => {
        setSelectedStation(station);
        setLoadingForecast(true);
        setForecastData(null); // Reset
        try {
            const data = await getForecast(station.lat, station.lon);
            setForecastData(data);
        } catch (e) {
            console.error("Forecast failed", e);
        } finally {
            setLoadingForecast(false);
        }
    };

    const getAQIStatus = (aqi) => {
        if (aqi < 50) return { label: 'Good', color: 'text-aero-green' };
        if (aqi < 100) return { label: 'Moderate', color: 'text-yellow-400' };
        if (aqi < 150) return { label: 'Unhealthy for Sensitive', color: 'text-aero-orange' };
        return { label: 'Hazardous', color: 'text-aero-red' };
    };

    return (
        <Layout>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full pb-20">
                {/* Visual Map Column */}
                <div className="lg:col-span-2 h-[50vh] lg:h-[80vh] relative">
                    {loadingMap ? (
                        <div className="flex items-center justify-center h-full w-full bg-black/20 rounded-2xl animate-pulse">
                            <Loader2 className="animate-spin text-aero-blue" size={48} />
                        </div>
                    ) : (
                        <LeafletMap 
                            stations={stations} 
                            onStationSelect={handleStationSelect}
                            selectedLocation={selectedStation} 
                        />
                    )}
                    
                    {/* Floating Overlay Hint */}
                    {!selectedStation && (
                        <motion.div 
                            initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}
                            className="absolute bottom-6 left-6 z-[500] bg-black/60 backdrop-blur-md px-4 py-2 rounded-full border border-white/10"
                        >
                            <p className="text-sm text-gray-300">Select a station orb to view forecast</p>
                        </motion.div>
                    )}
                </div>

                {/* Data Column */}
                <div className="lg:col-span-1 flex flex-col gap-4 h-[80vh] overflow-y-auto custom-scrollbar">
                    <AnimatePresence mode="wait">
                        {!selectedStation ? (
                            <GlassCard className="h-full flex flex-col items-center justify-center text-center p-8 opacity-60">
                                <Wind size={64} className="text-white/20 mb-4" />
                                <h3 className="font-space text-2xl font-bold mb-2">AeroGuard Live</h3>
                                <p className="text-gray-400">Select a monitoring station on the map to analyze real-time air quality, health risks, and AI insights.</p>
                            </GlassCard>
                        ) : (
                            <motion.div 
                                initial={{ opacity: 0, x: 20 }} 
                                animate={{ opacity: 1, x: 0 }}
                                exit={{ opacity: 0, x: 20 }}
                                className="flex flex-col gap-4"
                            >
                                {/* Active Info */}
                                <GlassCard>
                                    <div className="flex items-center justify-between mb-4">
                                        <div>
                                            <h2 className="font-space text-xl font-bold">{selectedStation.name}</h2>
                                            <p className="text-xs text-gray-400 font-mono">LIVE SENSOR DATA</p>
                                        </div>
                                        {loadingForecast && <Loader2 className="animate-spin text-aero-blue" />}
                                    </div>

                                    {forecastData && (
                                        <>
                                            <div className="flex items-end gap-2 mb-6">
                                                <span className="font-space text-6xl font-bold text-white leading-none">
                                                    {forecastData.current_aqi}
                                                </span>
                                                <div className="flex flex-col pb-1">
                                                    <span className="text-sm text-gray-400">AQI</span>
                                                    <span className={`font-bold uppercase text-sm ${getAQIStatus(forecastData.current_aqi).color}`}>
                                                        {getAQIStatus(forecastData.current_aqi).label}
                                                    </span>
                                                </div>
                                            </div>

                                            {/* AI Insight */}
                                            <div className="bg-white/5 rounded-lg p-4 border border-white/5 mb-4">
                                                <div className="flex items-center gap-2 mb-2">
                                                    <BrainCircuit size={16} className="text-aero-blue" />
                                                    <span className="text-xs font-bold text-aero-blue uppercase tracking-wider">Gemini Analysis</span>
                                                </div>
                                                <p className="text-sm text-gray-200 leading-relaxed">
                                                    {forecastData.ai_explanation}
                                                </p>
                                            </div>
                                        </>
                                    )}
                                </GlassCard>

                                {/* Forecast & Health */}
                                {forecastData && (
                                    <>
                                         <GlassCard delay={0.1}>
                                            <h4 className="font-space font-bold text-gray-400 text-xs mb-4 uppercase">12-Hour Forecast</h4>
                                            <ForecastChart data={forecastData.forecast_hourly} />
                                         </GlassCard>

                                         <GlassCard delay={0.2} className="bg-aero-red/5 border-aero-red/20">
                                             <div className="flex items-center gap-2 mb-3">
                                                 <AlertTriangle size={18} className="text-aero-red" />
                                                 <h4 className="font-bold text-aero-red text-sm uppercase">Health Impact</h4>
                                             </div>
                                             <div className="space-y-3">
                                                 <div>
                                                     <p className="text-[10px] text-gray-400 uppercase font-bold">Sensitive Groups</p>
                                                     <p className="text-sm">{forecastData.health_advice.sensitive}</p>
                                                 </div>
                                                 <div>
                                                     <p className="text-[10px] text-gray-400 uppercase font-bold">General Public</p>
                                                     <p className="text-sm">{forecastData.health_advice.general}</p>
                                                 </div>
                                             </div>
                                         </GlassCard>
                                    </>
                                )}
                            </motion.div>
                        )}
                    </AnimatePresence>
                </div>
            </div>
        </Layout>
    );
};

export default Dashboard;
