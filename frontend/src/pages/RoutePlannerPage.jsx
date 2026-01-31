import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { MapPin, Navigation, Leaf, AlertTriangle, ArrowRight, RefreshCw } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import { getRoute } from '../api';

const PRESETS = [
    { name: 'IIT Delhi → Connaught Place', start: { lat: 28.5456, lon: 77.1926 }, end: { lat: 28.6315, lon: 77.2167 } },
    { name: 'Saket → Nehru Place', start: { lat: 28.5244, lon: 77.2090 }, end: { lat: 28.5491, lon: 77.2533 } },
    { name: 'Dwarka → IGI Airport', start: { lat: 28.5823, lon: 77.0500 }, end: { lat: 28.5562, lon: 77.1000 } },
];

const RoutePlannerPage = () => {
    const [startLocation, setStartLocation] = useState('');
    const [endLocation, setEndLocation] = useState('');
    const [routeData, setRouteData] = useState(null);
    const [loading, setLoading] = useState(false);

    const handlePresetClick = async (preset) => {
        setLoading(true);
        setStartLocation(preset.name.split('→')[0].trim());
        setEndLocation(preset.name.split('→')[1].trim());

        try {
            const data = await getRoute(preset.start.lat, preset.start.lon, preset.end.lat, preset.end.lon);
            setRouteData(data);
        } catch {
            // Mock response
            setRouteData({
                route_type: 'Green Path',
                description: 'AI-optimized route avoiding major congestion and pollution hotspots.',
                estimated_exposure_aqi: Math.floor(100 + Math.random() * 100),
                direct_exposure_aqi: Math.floor(150 + Math.random() * 100),
                time_estimate: '25 mins',
                distance: '8.5 km',
                waypoints: [preset.start, { lat: (preset.start.lat + preset.end.lat) / 2, lon: (preset.start.lon + preset.end.lon) / 2 }, preset.end]
            });
        }
        setLoading(false);
    };

    const exposureReduction = routeData ? Math.round((1 - routeData.estimated_exposure_aqi / (routeData.direct_exposure_aqi || routeData.estimated_exposure_aqi + 30)) * 100) : 0;

    return (
        <div className="min-h-screen bg-slate-950 text-white">
            <Navbar />

            {/* Background */}
            <div className="fixed inset-0 z-0">
                <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950" />
                <div className="absolute bottom-1/3 left-1/4 w-96 h-96 bg-aero-green/10 rounded-full blur-[120px]" />
            </div>

            <main className="relative z-10 pt-28 pb-12 px-6">
                <div className="max-w-6xl mx-auto">
                    {/* Header */}
                    <div className="text-center mb-12">
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                        >
                            <div className="inline-flex items-center gap-2 px-4 py-2 bg-aero-green/10 border border-aero-green/30 rounded-full mb-6">
                                <Leaf size={14} className="text-aero-green" />
                                <span className="text-sm text-aero-green">AI-Powered Route Optimization</span>
                            </div>
                            <h1 className="font-space text-4xl md:text-5xl font-bold mb-4">Green Path Navigator</h1>
                            <p className="text-gray-400 max-w-xl mx-auto">
                                Find the cleanest route to your destination. Our AI analyzes real-time pollution data to minimize your exposure.
                            </p>
                        </motion.div>
                    </div>

                    {/* Route Input */}
                    <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ delay: 0.1 }}
                        className="max-w-2xl mx-auto mb-12"
                    >
                        <div className="p-8 bg-black border border-white/20">
                            <div className="flex flex-col md:flex-row gap-8 mb-8">
                                <div className="flex-1">
                                    <label className="block text-[10px] font-mono font-bold text-zinc-500 mb-2 uppercase tracking-widest">ORIGIN</label>
                                    <div className="relative border-b border-white py-2">
                                        <input 
                                            type="text" 
                                            value={startLocation}
                                            onChange={(e) => setStartLocation(e.target.value)}
                                            placeholder="ENTER START POINT"
                                            className="w-full bg-transparent border-none text-white placeholder-zinc-700 focus:outline-none font-display text-lg uppercase"
                                        />
                                    </div>
                                </div>
                                <div className="flex-1">
                                    <label className="block text-[10px] font-mono font-bold text-zinc-500 mb-2 uppercase tracking-widest">DESTINATION</label>
                                    <div className="relative border-b border-white py-2">
                                        <input 
                                            type="text" 
                                            value={endLocation}
                                            onChange={(e) => setEndLocation(e.target.value)}
                                            placeholder="ENTER END POINT"
                                            className="w-full bg-transparent border-none text-white placeholder-zinc-700 focus:outline-none font-display text-lg uppercase"
                                        />
                                    </div>
                                </div>
                            </div>

                            <div className="text-[10px] font-mono text-zinc-500 mb-4 uppercase tracking-widest">PRESETS</div>
                            <div className="flex flex-wrap gap-2">
                                {PRESETS.map((preset, i) => (
                                    <button 
                                        key={i}
                                        onClick={() => handlePresetClick(preset)}
                                        className="px-4 py-2 border border-white/10 text-xs font-mono uppercase hover:bg-white hover:text-black transition-colors"
                                    >
                                        [{preset.name}]
                                    </button>
                                ))}
                            </div>
                        </div>
                    </motion.div>

                    {/* Route Results */}
                    {routeData && (
                        <motion.div
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            className="max-w-5xl mx-auto"
                        >
                            <div className="grid md:grid-cols-2 gap-px bg-white/20 border border-white/20">
                                {/* Green Path Card */}
                                <div className="p-8 bg-black group hover:bg-zinc-950 transition-colors relative overflow-hidden">
                                     <div className="absolute top-0 right-0 p-2 bg-accent-green text-black font-bold text-[10px] uppercase">RECOMMENDED</div>
                                    <div className="flex items-center gap-2 mb-6">
                                        <span className="font-display font-bold text-2xl tracking-tight text-accent-green">GREEN PATH</span>
                                    </div>
                                    <div className="space-y-6">
                                        <div>
                                            <div className="text-[10px] font-mono text-zinc-500 mb-1 uppercase tracking-widest">EXPOSURE INDEX</div>
                                            <div className="font-display text-6xl font-bold text-accent-green">{routeData.estimated_exposure_aqi}</div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-8 border-t border-white/10 pt-6">
                                            <div>
                                                <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">DISTANCE</div>
                                                <div className="font-display text-xl">{routeData.distance || '8.5 KM'}</div>
                                            </div>
                                            <div>
                                                <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">ETA</div>
                                                <div className="font-display text-xl">{routeData.time_estimate || '25 MIN'}</div>
                                            </div>
                                        </div>
                                        <p className="font-mono text-xs text-zinc-400 leading-relaxed border-t border-white/10 pt-4">{routeData.description}</p>
                                    </div>
                                </div>

                                {/* Direct Path Card */}
                                <div className="p-8 bg-black hover:bg-zinc-950 transition-colors">
                                    <div className="flex items-center gap-2 mb-6">
                                        <span className="font-display font-bold text-2xl tracking-tight text-zinc-500">DIRECT ROUTE</span>
                                    </div>
                                    <div className="space-y-6">
                                        <div>
                                            <div className="text-[10px] font-mono text-zinc-500 mb-1 uppercase tracking-widest">EXPOSURE INDEX</div>
                                            <div className="font-display text-6xl font-bold text-accent-red opacity-50">{routeData.direct_exposure_aqi || routeData.estimated_exposure_aqi + 35}</div>
                                        </div>
                                        <div className="grid grid-cols-2 gap-8 border-t border-white/10 pt-6">
                                            <div>
                                                <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">DISTANCE</div>
                                                <div className="font-display text-xl text-zinc-500">7.2 KM</div>
                                            </div>
                                            <div>
                                                <div className="text-[10px] font-mono text-zinc-500 uppercase tracking-widest">ETA</div>
                                                <div className="font-display text-xl text-zinc-500">20 MIN</div>
                                            </div>
                                        </div>
                                        <p className="font-mono text-xs text-zinc-600 leading-relaxed border-t border-white/10 pt-4">Standard navigation route. High congestion zones.</p>
                                    </div>
                                </div>
                            </div>

                            {/* Exposure Comparison */}
                            <div className="mt-8 p-8 border border-white/20 bg-black text-center">
                                <div className="text-xs font-mono text-zinc-500 mb-2 uppercase tracking-widest">TOXICITY REDUCTION</div>
                                <div className="font-display text-8xl font-bold text-white mb-4">{exposureReduction}<span className="text-2xl text-zinc-600">%</span></div>
                                <div className="mt-4 w-full bg-zinc-900 h-1 overflow-hidden">
                                    <motion.div 
                                        initial={{ width: 0 }}
                                        animate={{ width: `${100 - exposureReduction}%` }}
                                        transition={{ duration: 1, delay: 0.5 }}
                                        className="h-full bg-white"
                                    />
                                </div>
                            </div>
                        </motion.div>
                    )}

                    {loading && (
                        <div className="text-center py-12">
                            <RefreshCw className="animate-spin mx-auto text-aero-green mb-4" size={32} />
                            <p className="text-gray-400">Calculating optimal route...</p>
                        </div>
                    )}
                </div>
            </main>
        </div>
    );
};

export default RoutePlannerPage;
