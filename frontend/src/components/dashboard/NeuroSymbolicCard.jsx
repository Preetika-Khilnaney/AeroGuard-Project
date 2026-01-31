import React from 'react';
import { motion } from 'framer-motion';

const NeuroSymbolicCard = ({ aiExplanation, loading }) => {
    if (!aiExplanation && !loading) return null;

    return (
        <motion.div 
            initial={{ y: -20, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            className="absolute top-24 right-8 w-72 z-20"
        >
            <div className="bg-black border border-white/20 p-4">
                <div className="flex items-center justify-between mb-4 border-b border-white/10 pb-2">
                    <span className="text-[10px] font-mono uppercase tracking-widest text-zinc-500">AI // ANALYSIS</span>
                    {loading && <div className="w-1.5 h-1.5 bg-accent-green animate-blink"></div>}
                </div>

                <div className="font-mono text-xs leading-relaxed text-zinc-300">
                    {loading ? "PROCESSING..." : aiExplanation}
                </div>
            </div>
        </motion.div>
    );
};

export default NeuroSymbolicCard;
