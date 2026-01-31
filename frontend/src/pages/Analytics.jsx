import React, { useEffect, useState } from 'react';
import Layout from '../components/layout/Layout';
import GlassCard from '../components/ui/GlassCard';
import LeafletMap from '../components/ui/LeafletMap';
import { getHeatmap, getStations } from '../api';
import { Loader2, Flame } from 'lucide-react';

const Analytics = () => {
    const [heatmapData, setHeatmapData] = useState([]);
    const [stations, setStations] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const loadData = async () => {
            try {
                const [heat, st] = await Promise.all([getHeatmap(), getStations()]);
                setHeatmapData(heat);
                setStations(st);
            } catch (e) {
                console.error("Analytics load failed", e);
            } finally {
                setLoading(false);
            }
        };
        loadData();
    }, []);

    return (
        <Layout>
            <div className="flex flex-col h-full gap-6">
                 {/* Header Step */}
                 <div className="flex items-center justify-between">
                     <div>
                        <h1 className="font-space text-3xl font-bold">Pollution Heatmap</h1>
                        <p className="text-gray-400">Spatial analysis of PM2.5 distribution using Kriging Interpolation.</p>
                     </div>
                 </div>

                 {/* Map Container */}
                 <div className="flex-1 relative rounded-2xl overflow-hidden border border-white/10">
                    {loading && (
                        <div className="absolute inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
                            <Loader2 className="animate-spin text-aero-orange" size={48} />
                        </div>
                    )}
                    
                    <LeafletMap stations={stations} heatmapPoints={heatmapData} />
                    
                    {/* Legend */}
                    <div className="absolute bottom-6 right-6 z-[400] bg-black/80 backdrop-blur-md p-4 rounded-xl border border-white/10">
                        <h4 className="font-space font-bold text-xs uppercase mb-2 text-gray-400">Intensity (PM2.5)</h4>
                        <div className="flex items-center gap-2 text-xs">
                             <div className="w-3 h-3 rounded-full bg-aero-green"></div> 0-100
                        </div>
                        <div className="flex items-center gap-2 text-xs mt-1">
                             <div className="w-3 h-3 rounded-full bg-aero-orange"></div> 100-200
                        </div>
                        <div className="flex items-center gap-2 text-xs mt-1">
                             <div className="w-3 h-3 rounded-full bg-aero-red"></div> 200-300
                        </div>
                        <div className="flex items-center gap-2 text-xs mt-1">
                             <div className="w-3 h-3 rounded-full bg-[#800080]"></div> 300+
                        </div>
                    </div>
                 </div>
            </div>
        </Layout>
    );
};

export default Analytics;
