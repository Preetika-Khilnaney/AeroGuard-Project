import React from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid } from 'recharts';
import { motion } from 'framer-motion';
import { Wind, Droplets, Gauge } from 'lucide-react';

// Helper functions
const getRiskCategory = (aqi) => {
    if (aqi <= 50) return 'Low';
    if (aqi <= 150) return 'Moderate';
    if (aqi <= 300) return 'High';
    return 'Hazardous';
};

const getRiskColor = (category) => {
    switch(category) {
        case 'Low': return '#00FFA3'; // Green
        case 'Moderate': return '#FFBE0B'; // Orange
        case 'High': return '#FF8C00'; // Dark Orange
        case 'Hazardous': return '#FF006E'; // Red
        default: return '#00FFA3';
    }
};

const PERSONA_LABELS = {
    general: { short: 'GEN', full: 'General Public' },
    active: { short: 'ATH', full: 'Athletes/Workers' },
    sensitive: { short: 'SEN', full: 'Children/Elderly' },
};

const ForecastPanel = ({ data, loading, persona = 'general' }) => {
    if (!data && !loading) return null;

    // Get 6-hour forecast for risk assessment
    const forecast6h = data?.forecast_6h || data?.forecast_hourly?.slice(0, 6) || [];
    const forecast12h = data?.forecast_hourly || [];
    
    // Transform simple array to object for chart
    const chartData6h = forecast6h.map((val, i) => ({
        time: `+${i + 1}h`,
        aqi: val,
        risk: getRiskCategory(val)
    })) || [];
    
    const chartData12h = forecast12h.map((val, i) => ({
        time: `+${i + 1}h`,
        aqi: val
    })) || [];

    const currentAQI = data?.current_aqi || 0;
    const riskCategory = data?.risk_category || data?.persona_assessment?.risk_category || getRiskCategory(currentAQI);
    const personaAssessment = data?.persona_assessment || {};
    const personaAdvice = personaAssessment?.advice ?? data?.health_advice?.[persona] ?? null;
    const personaLabel = PERSONA_LABELS[persona] || PERSONA_LABELS.general;

    const accentColor = getRiskColor(riskCategory);

    return (
        <motion.div 
            initial={{ y: 20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="absolute bottom-6 left-8 right-8 lg:left-96 lg:right-8 min-h-[280px] z-20"
        >
             <div className="min-h-[280px] bg-black border border-white/20 flex overflow-hidden">
                 
                 {/* Metrics Column - scrollable so advice is never cropped */}
                 <div className="w-1/3 min-w-[200px] border-r border-white/20 p-6 flex flex-col min-h-0 bg-zinc-950">
                     <div className="flex-1 overflow-y-auto pr-1">
                         <h3 className="text-zinc-500 text-[10px] font-mono font-bold uppercase tracking-widest mb-1">CURRENT STATUS</h3>
                         <div className="flex items-center gap-2 mb-1 flex-wrap">
                             <span className="text-[9px] font-mono uppercase tracking-wider text-zinc-500">
                                 Persona:
                             </span>
                             <span className="font-mono text-xs font-bold text-white" style={{ color: accentColor }}>
                                 {personaLabel.short}
                             </span>
                             <span className="text-[9px] font-mono text-zinc-600">· {personaLabel.full}</span>
                         </div>
                         <div className="flex items-baseline gap-2 mb-2">
                             <span className="font-display text-5xl font-bold text-white leading-none">
                                 {loading ? "..." : currentAQI}
                             </span>
                             <span className="text-xs font-mono font-bold" style={{ color: accentColor }}>AQI</span>
                         </div>
                         {/* Risk Category Badge */}
                         <div className="mb-2">
                             <span 
                                 className="inline-block px-3 py-1 text-[10px] font-mono font-bold uppercase tracking-wider border"
                                 style={{ 
                                     color: accentColor, 
                                     borderColor: accentColor,
                                     backgroundColor: `${accentColor}15`
                                 }}
                             >
                                 {riskCategory}
                             </span>
                         </div>
                         {/* Persona-specific advice (ATH / SEN) - ensure full text visible */}
                         {personaAdvice && (
                             <div className="mb-3 p-2 bg-white/5 border border-white/10 rounded min-h-[3.5rem]">
                                 <p className="text-[10px] font-mono text-zinc-400 leading-relaxed break-words">
                                     {personaAdvice}
                                 </p>
                             </div>
                         )}
                         {/* 6-Hour Risk Forecast */}
                         {forecast6h.length > 0 && (
                             <div className="mb-3">
                                 <h4 className="text-[9px] font-mono font-bold uppercase tracking-widest text-zinc-600 mb-2">6H RISK FORECAST</h4>
                                 <div className="flex gap-1">
                                     {forecast6h.map((aqi, i) => {
                                         const risk = getRiskCategory(aqi);
                                         const color = getRiskColor(risk);
                                         return (
                                             <div 
                                                 key={i}
                                                 className="flex-1 h-8 flex flex-col items-center justify-center border"
                                                 style={{ 
                                                     borderColor: `${color}40`,
                                                     backgroundColor: `${color}10`
                                                 }}
                                                 title={`Hour ${i+1}: AQI ${aqi} (${risk})`}
                                             >
                                                 <span className="text-[8px] font-mono" style={{ color }}>{aqi}</span>
                                                 <div 
                                                     className="w-full h-1 mt-1"
                                                     style={{ backgroundColor: color }}
                                                 />
                                             </div>
                                         );
                                     })}
                                 </div>
                             </div>
                         )}
                     </div>

                     <div className="grid grid-cols-2 gap-4 flex-shrink-0 mt-2 pt-2 border-t border-white/10">
                         <div className="flex flex-col">
                             <div className="flex items-center gap-1 text-zinc-500 mb-1">
                                 <Wind size={12} />
                                 <span className="text-[10px] font-mono uppercase">WIND</span>
                             </div>
                             <span className="font-mono text-sm">{data?.station_data?.wind_speed || 12} <span className="text-[10px] text-zinc-600">KM/H</span></span>
                         </div>
                         <div className="flex flex-col">
                             <div className="flex items-center gap-1 text-zinc-500 mb-1">
                                 <Droplets size={12} />
                                 <span className="text-[10px] font-mono uppercase">HUM</span>
                             </div>
                             <span className="font-mono text-sm">{data?.station_data?.humidity || 45} <span className="text-[10px] text-zinc-600">%</span></span>
                         </div>
                     </div>
                 </div>

                 {/* Chart Column */}
                 <div className="flex-1 min-h-[200px] p-4 relative bg-black">
                     <h4 className="absolute top-4 left-4 text-[10px] font-mono font-bold uppercase text-zinc-500 z-10">12H TRAJECTORY</h4>
                     <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData12h} margin={{ top: 20, right: 0, left: 0, bottom: 0 }}>
                            <defs>
                                <linearGradient id="chartGradient" x1="0" y1="0" x2="0" y2="1">
                                    <stop offset="5%" stopColor={accentColor} stopOpacity={0.1}/>
                                    <stop offset="95%" stopColor={accentColor} stopOpacity={0}/>
                                </linearGradient>
                            </defs>
                            <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="rgba(255,255,255,0.05)" />
                            <Tooltip 
                                contentStyle={{ backgroundColor: '#000', border: '1px solid #333', borderRadius: '0px', fontFamily: 'monospace', fontSize: '10px' }}
                                itemStyle={{ color: '#fff' }}
                                cursor={{ stroke: 'rgba(255,255,255,0.2)', strokeWidth: 1 }}
                            />
                            <Area 
                                type="step" 
                                dataKey="aqi" 
                                stroke={accentColor} 
                                strokeWidth={2}
                                fill="url(#chartGradient)" 
                            />
                        </AreaChart>
                     </ResponsiveContainer>
                 </div>
             </div>
        </motion.div>
    );
};

export default ForecastPanel;
