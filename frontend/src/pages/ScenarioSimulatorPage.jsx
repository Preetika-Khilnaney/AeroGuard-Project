import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Leaf, Zap, TreePine, Car, Factory, Home, AlertCircle, TrendingDown, Heart } from 'lucide-react';
import Navbar from '../components/layout/Navbar';
import { getScenarioOptions, runScenario } from '../api';

const DEFAULT_OPTIONS = { cities: ['Delhi'], seasons: ['winter', 'summer', 'monsoon', 'post-monsoon'] };

const ScenarioSimulatorPage = () => {
    const [options, setOptions] = useState(DEFAULT_OPTIONS);
    const [city, setCity] = useState('Delhi');
    const [season, setSeason] = useState('winter');
    const [evPercent, setEvPercent] = useState(0);
    const [greenCover, setGreenCover] = useState(0);
    const [oddEven, setOddEven] = useState(false);
    const [industrialReduction, setIndustrialReduction] = useState(0);
    const [wfhPercent, setWfhPercent] = useState(0);
    const [result, setResult] = useState(null);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    useEffect(() => {
        getScenarioOptions().then(setOptions).catch(() => setOptions(DEFAULT_OPTIONS));
    }, []);

    const handleRun = async () => {
        setLoading(true);
        setError(null);
        setResult(null);
        try {
            const data = await runScenario({
                city,
                season: season || null,
                ev_percent: evPercent,
                green_cover_increase: greenCover,
                odd_even_active: oddEven,
                industrial_reduction_percent: industrialReduction,
                wfh_percent: wfhPercent,
            });
            setResult(data);
        } catch (e) {
            setError(e?.response?.data?.detail || e?.message || 'Failed to run scenario');
            setResult({
                baseline: { pm25: 155, pm10: 275, no2: 68, aqi: 325 },
                projected: { pm25: 155 * 0.85, pm10: 275 * 0.88, no2: 68 * 0.82, aqi: 280 },
                improvement: { aqi_points: 45, aqi_percent: 13.8, pm25_percent: 15 },
                health_impacts: {
                    asthma_exacerbations_prevented_annual: 1200,
                    life_years_gained_annual: 450,
                    respiratory_risk_reduction: {
                        children_elderly_percent: 16,
                        outdoor_workers_athletes_percent: 14,
                        general_public_percent: 13.8,
                    },
                },
                assumptions: ['Demo data: API unavailable. Connect backend for dataset-driven results.'],
            });
        }
        setLoading(false);
    };

    return (
        <div className="min-h-screen bg-slate-950 text-white">
            <Navbar />

            <div className="fixed inset-0 z-0">
                <div className="absolute inset-0 bg-gradient-to-br from-slate-950 via-slate-900 to-slate-950" />
                <div className="absolute top-1/4 right-1/4 w-96 h-96 bg-aero-green/10 rounded-full blur-[120px]" />
            </div>

            <main className="relative z-10 pt-28 pb-16 px-6">
                <div className="max-w-6xl mx-auto">
                    {/* Header */}
                    <div className="text-center mb-12">
                        <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }}>
                            <div className="inline-flex items-center gap-2 px-4 py-2 bg-aero-green/10 border border-aero-green/30 rounded-full mb-6">
                                <Zap size={14} className="text-aero-green" />
                                <span className="text-sm text-aero-green">WHO / CPCB / SAFAR Aligned</span>
                            </div>
                            <h1 className="font-display text-4xl md:text-5xl font-bold mb-4">What-If Scenario Simulator</h1>
                            <p className="text-gray-400 max-w-2xl mx-auto text-sm">
                                Visualize the impact of interventions on local air quality. Input hypothetical changes and see projected PM2.5, PM10, NO₂, AQI, and health benefits.
                            </p>
                        </motion.div>
                    </div>

                    <div className="grid lg:grid-cols-2 gap-8">
                        {/* Controls */}
                        <motion.div
                            initial={{ opacity: 0, x: -20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.1 }}
                            className="p-6 bg-black/80 border border-white/20"
                        >
                            <h2 className="text-[10px] font-mono font-bold text-zinc-500 uppercase tracking-widest mb-6">Interventions</h2>

                            <div className="space-y-6">
                                <div>
                                    <label className="block text-[10px] font-mono text-zinc-500 mb-1 uppercase">City</label>
                                    <select
                                        value={city}
                                        onChange={(e) => setCity(e.target.value)}
                                        className="w-full bg-zinc-900 border border-white/20 text-white px-3 py-2 font-mono text-sm focus:outline-none focus:border-aero-green"
                                    >
                                        {(options.cities || []).map((c) => (
                                            <option key={c} value={c}>{c}</option>
                                        ))}
                                    </select>
                                </div>
                                <div>
                                    <label className="block text-[10px] font-mono text-zinc-500 mb-1 uppercase">Season</label>
                                    <select
                                        value={season}
                                        onChange={(e) => setSeason(e.target.value)}
                                        className="w-full bg-zinc-900 border border-white/20 text-white px-3 py-2 font-mono text-sm focus:outline-none focus:border-aero-green"
                                    >
                                        {(options.seasons || []).map((s) => (
                                            <option key={s} value={s}>{s}</option>
                                        ))}
                                    </select>
                                </div>

                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <Car size={14} className="text-zinc-500" />
                                        <label className="text-[10px] font-mono text-zinc-500 uppercase">EV conversion (petrol/diesel → electric) %</label>
                                    </div>
                                    <input
                                        type="range"
                                        min="0"
                                        max="100"
                                        value={evPercent}
                                        onChange={(e) => setEvPercent(Number(e.target.value))}
                                        className="w-full h-2 bg-zinc-800 rounded accent-aero-green"
                                    />
                                    <span className="text-xs font-mono text-zinc-400">{evPercent}%</span>
                                </div>

                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <TreePine size={14} className="text-zinc-500" />
                                        <label className="text-[10px] font-mono text-zinc-500 uppercase">Increase green cover (e.g. park) %</label>
                                    </div>
                                    <input
                                        type="range"
                                        min="0"
                                        max="100"
                                        value={greenCover}
                                        onChange={(e) => setGreenCover(Number(e.target.value))}
                                        className="w-full h-2 bg-zinc-800 rounded accent-aero-green"
                                    />
                                    <span className="text-xs font-mono text-zinc-400">{greenCover}%</span>
                                </div>

                                <div className="flex items-center justify-between py-2 border-b border-white/10">
                                    <label className="text-[10px] font-mono text-zinc-500 uppercase">Odd-even traffic restriction</label>
                                    <button
                                        type="button"
                                        onClick={() => setOddEven((v) => !v)}
                                        className={`px-4 py-1.5 font-mono text-xs border ${oddEven ? 'bg-aero-green text-black border-aero-green' : 'border-white/30 text-zinc-400'}`}
                                    >
                                        {oddEven ? 'ON' : 'OFF'}
                                    </button>
                                </div>

                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <Factory size={14} className="text-zinc-500" />
                                        <label className="text-[10px] font-mono text-zinc-500 uppercase">Reduce industrial activity %</label>
                                    </div>
                                    <input
                                        type="range"
                                        min="0"
                                        max="100"
                                        value={industrialReduction}
                                        onChange={(e) => setIndustrialReduction(Number(e.target.value))}
                                        className="w-full h-2 bg-zinc-800 rounded accent-aero-green"
                                    />
                                    <span className="text-xs font-mono text-zinc-400">{industrialReduction}%</span>
                                </div>

                                <div>
                                    <div className="flex items-center gap-2 mb-1">
                                        <Home size={14} className="text-zinc-500" />
                                        <label className="text-[10px] font-mono text-zinc-500 uppercase">Work-from-home / reduced commute %</label>
                                    </div>
                                    <input
                                        type="range"
                                        min="0"
                                        max="100"
                                        value={wfhPercent}
                                        onChange={(e) => setWfhPercent(Number(e.target.value))}
                                        className="w-full h-2 bg-zinc-800 rounded accent-aero-green"
                                    />
                                    <span className="text-xs font-mono text-zinc-400">{wfhPercent}%</span>
                                </div>
                            </div>

                            <button
                                onClick={handleRun}
                                disabled={loading}
                                className="mt-8 w-full py-4 bg-aero-green text-black font-display font-bold text-lg uppercase tracking-wider hover:bg-aero-green/90 disabled:opacity-50 transition-colors flex items-center justify-center gap-2"
                            >
                                {loading ? 'Running...' : 'Run scenario'}
                                {loading && <span className="animate-spin">⟳</span>}
                            </button>
                            {error && (
                                <p className="mt-2 text-xs text-amber-400 font-mono flex items-center gap-1">
                                    <AlertCircle size={12} /> {error}
                                </p>
                            )}
                        </motion.div>

                        {/* Results */}
                        <motion.div
                            initial={{ opacity: 0, x: 20 }}
                            animate={{ opacity: 1, x: 0 }}
                            transition={{ delay: 0.2 }}
                            className="space-y-6"
                        >
                            {result && (
                                <>
                                    <div className="p-6 bg-black/80 border border-white/20">
                                        <h2 className="text-[10px] font-mono font-bold text-zinc-500 uppercase tracking-widest mb-4">Pollutant & AQI</h2>
                                        <div className="grid grid-cols-2 gap-4 mb-4">
                                            {['pm25', 'pm10', 'no2', 'aqi'].map((k) => (
                                                <div key={k} className="border border-white/10 p-3">
                                                    <div className="text-[9px] font-mono text-zinc-500 uppercase">{k.toUpperCase()}</div>
                                                    <div className="flex items-baseline gap-2">
                                                        <span className="text-zinc-500 line-through">{result.baseline[k]}</span>
                                                        <span className="text-aero-green font-mono font-bold">{result.projected[k]}</span>
                                                    </div>
                                                </div>
                                            ))}
                                        </div>
                                        <div className="flex items-center gap-2 text-aero-green font-mono text-sm">
                                            <TrendingDown size={16} />
                                            AQI improvement: {result.improvement.aqi_points} points ({result.improvement.aqi_percent}%); PM2.5: {result.improvement.pm25_percent}% reduction
                                        </div>
                                    </div>

                                    <div className="p-6 bg-black/80 border border-white/20">
                                        <h2 className="text-[10px] font-mono font-bold text-zinc-500 uppercase tracking-widest mb-4 flex items-center gap-2">
                                            <Heart size={12} /> Health impacts (annual, indicative)
                                        </h2>
                                        <ul className="space-y-2 text-sm font-mono">
                                            <li className="text-zinc-300">
                                                Asthma exacerbations prevented: <span className="text-aero-green font-bold">{result.health_impacts?.asthma_exacerbations_prevented_annual ?? 0}</span>
                                            </li>
                                            <li className="text-zinc-300">
                                                Life-years gained: <span className="text-aero-green font-bold">{result.health_impacts?.life_years_gained_annual ?? 0}</span>
                                            </li>
                                            {result.health_impacts?.respiratory_risk_reduction && (
                                                <li className="pt-2 border-t border-white/10 text-zinc-400 text-xs">
                                                    Respiratory risk reduction: Children/Elderly {result.health_impacts.respiratory_risk_reduction.children_elderly_percent}%; 
                                                    Outdoor workers {result.health_impacts.respiratory_risk_reduction.outdoor_workers_athletes_percent}%; 
                                                    General {result.health_impacts.respiratory_risk_reduction.general_public_percent}%
                                                </li>
                                            )}
                                        </ul>
                                    </div>

                                    {result.assumptions && result.assumptions.length > 0 && (
                                        <div className="p-6 bg-black/80 border border-white/10">
                                            <h2 className="text-[10px] font-mono font-bold text-zinc-500 uppercase tracking-widest mb-3 flex items-center gap-2">
                                                <AlertCircle size={12} /> Assumptions & limitations
                                            </h2>
                                            <ul className="text-xs font-mono text-zinc-500 space-y-1 list-disc list-inside">
                                                {result.assumptions.map((a, i) => (
                                                    <li key={i}>{a}</li>
                                                ))}
                                            </ul>
                                        </div>
                                    )}
                                </>
                            )}
                            {!result && !loading && (
                                <div className="p-8 bg-black/60 border border-white/10 border-dashed text-center text-zinc-500 font-mono text-sm">
                                    Set interventions and click &quot;Run scenario&quot; to see projected air quality and health benefits.
                                </div>
                            )}
                        </motion.div>
                    </div>
                </div>
            </main>
        </div>
    );
};

export default ScenarioSimulatorPage;
