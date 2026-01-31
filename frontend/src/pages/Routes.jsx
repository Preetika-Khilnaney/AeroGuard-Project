import React, { useState } from 'react';
import Layout from '../components/layout/Layout';
import GlassCard from '../components/ui/GlassCard';
import LeafletMap from '../components/ui/LeafletMap';
import { getGreenRoute } from '../api';
import { Navigation, ArrowRight, ShieldCheck, Leaf } from 'lucide-react';

const PRESETS = [
    { name: "Anand Vihar to ITO", start: { lat: 28.6469, lon: 77.3160 }, end: { lat: 28.6286, lon: 77.2410 } },
    { name: "Airport to Connaught Place", start: { lat: 28.5562, lon: 77.1000 }, end: { lat: 28.6315, lon: 77.2167 } },
    { name: "Dwarka to Rohini", start: { lat: 28.5921, lon: 77.0460 }, end: { lat: 28.7325, lon: 77.1199 } },
];

const Routes = () => {
    const [activeRoute, setActiveRoute] = useState(null);
    const [routeData, setRouteData] = useState(null);
    const [loading, setLoading] = useState(false);

    const handleCalculate = async (preset) => {
        setActiveRoute(preset);
        setLoading(true);
        try {
            const data = await getGreenRoute(preset.start, preset.end);
            setRouteData(data);
        } catch (e) {
            console.error("Route calc failed", e);
        } finally {
            setLoading(false);
        }
    };

    return (
        <Layout>
             <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 h-full pb-20">
                {/* Control Panel */}
                <div className="col-span-1 flex flex-col gap-4">
                    <GlassCard>
                        <div className="flex items-center gap-3 mb-6">
                            <Navigation className="text-aero-green" size={24} />
                            <h2 className="font-space text-2xl font-bold">Green Path</h2>
                        </div>
                        <p className="text-gray-400 text-sm mb-6">
                            AI-powered routing that minimizes your exposure to PM2.5 and traffic pollutants.
                        </p>

                        <div className="flex flex-col gap-3">
                            <label className="text-xs font-bold uppercase text-gray-500">Select Trip</label>
                            {PRESETS.map((p, i) => (
                                <button 
                                    key={i}
                                    onClick={() => handleCalculate(p)}
                                    className={`flex items-center justify-between p-4 rounded-xl border transition-all ${
                                        activeRoute?.name === p.name 
                                        ? 'bg-aero-green/10 border-aero-green text-white'
                                        : 'bg-white/5 border-white/10 text-gray-400 hover:bg-white/10'
                                    }`}
                                >
                                    <span className="font-medium text-sm">{p.name}</span>
                                    <ArrowRight size={16} />
                                </button>
                            ))}
                        </div>
                    </GlassCard>

                    {routeData && (
                        <GlassCard className="bg-aero-green/5 border-aero-green/20">
                            <div className="flex items-center gap-2 mb-4">
                                <ShieldCheck className="text-aero-green" size={20} />
                                <h3 className="font-space font-bold text-lg">Route Analysis</h3>
                            </div>
                            
                            <div className="flex items-center justify-between mb-2">
                                <span className="text-sm text-gray-400">Est. Exposure (AQI)</span>
                                <span className="font-bold text-xl text-white">{routeData.estimated_exposure_aqi}</span>
                            </div>
                            <div className="h-2 w-full bg-white/10 rounded-full overflow-hidden mb-4">
                                <div className="h-full bg-aero-green w-[70%]" />
                            </div>
                            
                            <div className="flex items-start gap-2 bg-black/20 p-3 rounded-lg">
                                <Leaf size={16} className="text-aero-green mt-1 shrink-0" />
                                <p className="text-xs text-gray-300 leading-relaxed">
                                    {routeData.description} This path reduces your pollution intake by approx 15%.
                                </p>
                            </div>
                        </GlassCard>
                    )}
                </div>

                {/* Map Display */}
                <div className="lg:col-span-2 h-[50vh] lg:h-full relative">
                    <LeafletMap 
                        stations={[]} // Clean map, focus on route
                        routePoints={routeData?.waypoints}
                        heatmapPoints={null}
                    />
                </div>
             </div>
        </Layout>
    );
};

export default Routes;
