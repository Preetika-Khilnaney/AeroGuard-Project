import React, { useState } from 'react';
import { motion } from 'framer-motion';

const PERSONAS = [
    { id: 'general', label: 'GEN', fullName: 'General Public' },
    { id: 'active', label: 'ATH', fullName: 'Athletes/Workers' },
    { id: 'sensitive', label: 'SEN', fullName: 'Children/Elderly' },
];

const ControlDeck = ({ persona = 'general', onPersonaChange, onSearch }) => {
    const [query, setQuery] = useState('');

    const handlePersonaClick = (id) => {
        onPersonaChange(id);
    };

    const handleSearch = (e) => {
        e.preventDefault();
        onSearch(query);
    };

    return (
        <motion.div 
            initial={{ x: -20, opacity: 0 }}
            animate={{ x: 0, opacity: 1 }}
            className="absolute top-24 left-8 z-20 flex flex-col gap-2"
        >
            {/* Search - Sharp Input */}
            <div className="bg-black border border-white/20 p-1 w-64">
                <form onSubmit={handleSearch}>
                    <input 
                        type="text" 
                        placeholder="SEARCH SECTOR..." 
                        value={query}
                        onChange={(e) => setQuery(e.target.value)}
                        className="w-full bg-transparent border-none text-xs font-mono text-white placeholder-zinc-600 focus:outline-none px-2 py-2 uppercase tracking-wide"
                    />
                </form>
            </div>

            {/* Persona Toggle - Vertical Stack */}
            <div className="bg-black border border-white/20 w-12 flex flex-col">
                {PERSONAS.map((p) => {
                    const isActive = persona === p.id;
                    return (
                        <button
                            key={p.id}
                            onClick={() => handlePersonaClick(p.id)}
                            className={`h-12 flex items-center justify-center border-b border-white/10 last:border-b-0 hover:bg-white/10 transition-colors ${
                                isActive ? 'bg-white text-black font-bold' : 'text-zinc-500'
                            }`}
                            title={p.fullName}
                        >
                            <span className="text-[10px] font-mono tracking-tighter">{p.label}</span>
                        </button>
                    );
                })}
            </div>
        </motion.div>
    );
};

export default ControlDeck;
