import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowRight } from 'lucide-react';
import Navbar from '../components/layout/Navbar';

const Landing = () => {
    return (
        <div className="min-h-screen bg-contour text-white relative flex flex-col justify-center overflow-hidden">
            <Navbar />

            {/* Background Decor - Topographic Lines */}
            <svg className="absolute inset-0 w-full h-full opacity-10 pointer-events-none" xmlns="http://www.w3.org/2000/svg">
                <path d="M0,500 Q200,400 400,500 T800,500" fill="none" stroke="white" strokeWidth="1" />
                <path d="M0,600 Q200,500 400,600 T800,600" fill="none" stroke="white" strokeWidth="1" />
                <path d="M0,700 Q200,600 400,700 T800,700" fill="none" stroke="white" strokeWidth="1" />
            </svg>

            {/* Main Content */}
            <div className="max-w-screen-2xl mx-auto px-8 w-full z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                
                {/* Left - Big Type */}
                <div className="lg:col-span-8">
                    <motion.h1 
                        initial={{ opacity: 0, y: 50 }}
                        animate={{ opacity: 1, y: 0 }}
                        transition={{ duration: 0.8, ease: "circOut" }}
                        className="font-display font-bold text-[12vw] leading-[0.85] tracking-tighter"
                    >
                        BREATHE<br />
                        SMARTER
                    </motion.h1>
                    
                    <motion.div 
                        initial={{ opacity: 0 }}
                        animate={{ opacity: 1 }}
                        transition={{ delay: 0.4 }}
                        className="mt-8 flex items-start gap-12 max-w-2xl"
                    >
                        <p className="font-sans text-sm md:text-base opacity-60 leading-relaxed max-w-sm">
                            Real-time atmospheric intelligence for the modern metropolis. 
                            Hyper-local data, minimal friction.
                        </p>

                        <Link 
                            to="/dashboard"
                            className="group flex items-center gap-4 text-sm font-bold tracking-widest uppercase hover:text-accent-green transition-colors"
                        >
                            Launch Interface
                            <ArrowRight size={18} className="group-hover:translate-x-2 transition-transform" />
                        </Link>
                    </motion.div>
                </div>

                {/* Right - Minimal Stats Grid */}
                <div className="lg:col-span-4 self-end pb-12">
                     <div className="grid grid-cols-1 gap-px bg-white/10 border border-white/10">
                         {[
                             { label: "SENSORS ONLINE", value: "24" },
                             { label: "PREDICTION WINDOW", value: "12HR" },
                             { label: "DATA LATENCY", value: "<10MS" }
                         ].map((stat, i) => (
                             <motion.div 
                                key={i}
                                initial={{ opacity: 0, x: 20 }}
                                animate={{ opacity: 1, x: 0 }}
                                transition={{ delay: 0.6 + i * 0.1 }}
                                className="bg-black/80 hover:bg-black p-6 flex items-baseline justify-between group transition-colors"
                             >
                                 <span className="text-[10px] font-mono opacity-40">{stat.label}</span>
                                 <span className="font-display text-2xl font-bold group-hover:text-accent-green transition-colors">{stat.value}</span>
                             </motion.div>
                         ))}
                     </div>
                </div>
            </div>

            {/* Vertical Label */}
            <div className="absolute bottom-8 left-8 hidden md:block">
                 <span className="text-[10px] font-mono writing-vertical opacity-30 tracking-widest transform -rotate-180">
                     V1.0 — SYSTEM STABLE
                 </span>
            </div>
        </div>
    );
};

export default Landing;
