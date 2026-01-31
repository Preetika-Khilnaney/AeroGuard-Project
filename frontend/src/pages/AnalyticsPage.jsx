import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { AreaChart, Area, BarChart, Bar, XAxis, YAxis, Tooltip, ResponsiveContainer, CartesianGrid, PieChart, Pie, Cell } from 'recharts';
import { TrendingUp, TrendingDown, AlertTriangle, CheckCircle, Download, RefreshCw } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import { getStations, getForecast } from '../api';

const COLORS = ['#00FFA3', '#00D1FF', '#FFBE0B', '#FF006E', '#8B5CF6'];

const MOCK_HISTORICAL = [
    { month: 'Jan', aqi: 280 },
    { month: 'Feb', aqi: 250 },
    { month: 'Mar', aqi: 200 },
    { month: 'Apr', aqi: 150 },
    { month: 'May', aqi: 120 },
    { month: 'Jun', aqi: 90 },
    { month: 'Jul', aqi: 85 },
    { month: 'Aug', aqi: 100 },
    { month: 'Sep', aqi: 130 },
    { month: 'Oct', aqi: 180 },
    { month: 'Nov', aqi: 260 },
    { month: 'Dec', aqi: 300 }
];

const POLLUTANT_BREAKDOWN = [
    { name: 'PM2.5', value: 45 },
    { name: 'PM10', value: 25 },
    { name: 'NO2', value: 15 },
    { name: 'SO2', value: 10 },
    { name: 'O3', value: 5 }
];

const CITY_COMPARISON = [
    { city: 'Delhi', aqi: 245 },
    { city: 'Mumbai', aqi: 120 },
    { city: 'Bangalore', aqi: 85 },
    { city: 'Chennai', aqi: 95 },
    { city: 'Kolkata', aqi: 180 }
];

const AnalyticsPage = () => {
    const [stations, setStations] = useState([]);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        const load = async () => {
            try {
                const data = await getStations();
                setStations(data || []);
            } catch {
                setStations([]);
            }
            setLoading(false);
        };
        load();
    }, []);

    return (
        <div className="min-h-screen bg-slate-950 text-white">
            <Navbar />

            {/* Background */}
            <div className="fixed inset-0 z-0">
                <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950" />
                <div className="absolute top-1/3 right-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-[120px]" />
            </div>

            <main className="relative z-10 pt-28 pb-12 px-6">
                <div className="max-w-7xl mx-auto">
                    {/* Header */}
                    <div className="flex items-center justify-between mb-12">
                        <div>
                            <h1 className="font-display text-5xl font-bold tracking-tight">DATA INTELLIGENCE</h1>
                            <p className="text-zinc-500 mt-2 font-mono text-sm uppercase tracking-wider">Atmospheric Analysis & Trends</p>
                        </div>
                        <button className="flex items-center gap-2 px-6 py-3 bg-white text-black font-bold text-xs uppercase tracking-widest hover:bg-zinc-200 transition">
                            <Download size={16} />
                            Download CSV
                        </button>
                    </div>

                    {/* Stats Cards */}
                    <div className="grid grid-cols-1 md:grid-cols-4 gap-px bg-white/10 border border-white/10 mb-12">
                        <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            className="p-8 bg-black hover:bg-zinc-950 transition-colors"
                        >
                            <div className="flex items-center justify-between mb-4">
                                <span className="text-zinc-500 text-[10px] font-mono uppercase tracking-widest">Current AQI</span>
                                <TrendingUp className="text-accent-red" size={16} />
                            </div>
                            <div className="font-display text-5xl font-bold text-white">187</div>
                        </motion.div>

                        <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.1 }}
                            className="p-8 bg-black hover:bg-zinc-950 transition-colors"
                        >
                            <div className="flex items-center justify-between mb-4">
                                <span className="text-zinc-500 text-[10px] font-mono uppercase tracking-widest">Active Nodes</span>
                                <CheckCircle className="text-accent-green" size={16} />
                            </div>
                            <div className="font-display text-5xl font-bold text-white">{stations.length || 24}</div>
                        </motion.div>

                        <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.2 }}
                            className="p-8 bg-black hover:bg-zinc-950 transition-colors"
                        >
                            <div className="flex items-center justify-between mb-4">
                                <span className="text-zinc-500 text-[10px] font-mono uppercase tracking-widest">Critical Alerts</span>
                                <AlertTriangle className="text-accent-red" size={16} />
                            </div>
                            <div className="font-display text-5xl font-bold text-white">3</div>
                        </motion.div>

                         <motion.div 
                            initial={{ opacity: 0 }}
                            animate={{ opacity: 1 }}
                            transition={{ delay: 0.3 }}
                            className="p-8 bg-black hover:bg-zinc-950 transition-colors"
                        >
                            <div className="flex items-center justify-between mb-4">
                                <span className="text-zinc-500 text-[10px] font-mono uppercase tracking-widest">Trend</span>
                                <TrendingDown className="text-accent-green" size={16} />
                            </div>
                            <div className="font-display text-5xl font-bold text-white">-8%</div>
                        </motion.div>
                    </div>

                    {/* Charts Row */}
                    <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-12">
                        {/* Historical Trend */}
                        <div className="lg:col-span-2 border border-white/10 p-8 bg-black">
                            <h3 className="font-mono text-xs font-bold uppercase tracking-widest text-zinc-500 mb-8">12-Month Trajectory</h3>
                            <ResponsiveContainer width="100%" height={300}>
                                <AreaChart data={MOCK_HISTORICAL}>
                                    <defs>
                                        <linearGradient id="aqiGradient" x1="0" y1="0" x2="0" y2="1">
                                            <stop offset="5%" stopColor="#E11D48" stopOpacity={0.1}/>
                                            <stop offset="95%" stopColor="#E11D48" stopOpacity={0}/>
                                        </linearGradient>
                                    </defs>
                                    <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" vertical={false} />
                                    <XAxis dataKey="month" stroke="#333" fontSize={10} tickLine={false} axisLine={false} fontFamily="monospace" />
                                    <YAxis stroke="#333" fontSize={10} tickLine={false} axisLine={false} fontFamily="monospace" />
                                    <Tooltip 
                                        contentStyle={{ backgroundColor: '#000', border: '1px solid #333', borderRadius: '0px', fontFamily: 'monospace' }}
                                    />
                                    <Area type="step" dataKey="aqi" stroke="#E11D48" strokeWidth={2} fill="url(#aqiGradient)" />
                                </AreaChart>
                            </ResponsiveContainer>
                        </div>

                        {/* Pollutant Breakdown */}
                        <div className="border border-white/10 p-8 bg-black">
                            <h3 className="font-mono text-xs font-bold uppercase tracking-widest text-zinc-500 mb-8">Composition Analysis</h3>
                            <ResponsiveContainer width="100%" height={250}>
                                <PieChart>
                                    <Pie
                                        data={POLLUTANT_BREAKDOWN}
                                        cx="50%"
                                        cy="50%"
                                        innerRadius={60}
                                        outerRadius={80}
                                        paddingAngle={2}
                                        dataKey="value"
                                        stroke="none"
                                    >
                                        {POLLUTANT_BREAKDOWN.map((entry, index) => (
                                            <Cell key={`cell-${index}`} fill={['#fff', '#ccc', '#999', '#666', '#333'][index % 5]} />
                                        ))}
                                    </Pie>
                                    <Tooltip contentStyle={{ backgroundColor: '#000', border: '1px solid #333', fontFamily: 'monospace' }} />
                                </PieChart>
                            </ResponsiveContainer>
                            <div className="flex flex-wrap gap-4 mt-4 justify-center">
                                {POLLUTANT_BREAKDOWN.map((p, i) => (
                                    <div key={i} className="flex items-center gap-2 text-[10px] font-mono uppercase tracking-wider">
                                        <div className="w-2 h-2" style={{ backgroundColor: ['#fff', '#ccc', '#999', '#666', '#333'][i % 5] }} />
                                        <span className="text-zinc-500">{p.name}</span>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>

                    {/* City Comparison */}
                    <motion.div 
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        className="p-6 bg-white/5 backdrop-blur-sm border border-white/10 rounded-2xl"
                    >
                        <h3 className="font-space font-bold text-lg mb-4">City Comparison</h3>
                        <ResponsiveContainer width="100%" height={250}>
                            <BarChart data={CITY_COMPARISON}>
                                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.05)" />
                                <XAxis dataKey="city" stroke="#666" fontSize={12} />
                                <YAxis stroke="#666" fontSize={12} />
                                <Tooltip 
                                    contentStyle={{ backgroundColor: '#1e293b', border: '1px solid #334155', borderRadius: '8px' }}
                                />
                                <Bar dataKey="aqi" radius={[8, 8, 0, 0]}>
                                    {CITY_COMPARISON.map((entry, index) => (
                                        <Cell 
                                            key={`cell-${index}`} 
                                            fill={entry.aqi > 200 ? '#FF006E' : entry.aqi > 100 ? '#FFBE0B' : '#00FFA3'} 
                                        />
                                    ))}
                                </Bar>
                            </BarChart>
                        </ResponsiveContainer>
                    </motion.div>
                </div>
            </main>
        </div>
    );
};

export default AnalyticsPage;
