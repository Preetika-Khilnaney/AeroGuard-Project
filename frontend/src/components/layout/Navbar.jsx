import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { motion } from 'framer-motion';

const NAV_ITEMS = [
    { path: '/', label: 'HOME' },
    { path: '/dashboard', label: 'LIVE MAP' },
    { path: '/analytics', label: 'DATA' },
    { path: '/routes', label: 'NAVIGATOR' },
    { path: '/scenario', label: 'WHAT-IF' },
];

const Navbar = () => {
    const location = useLocation();

    return (
        <nav className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-8 py-6 mix-blend-difference text-white">
            {/* Logo */}
            <Link to="/" className="font-display font-bold text-2xl tracking-tighter hover:opacity-80 transition-opacity">
                AEROGUARD<span className="text-accent-green">.AI</span>
            </Link>

            {/* Links */}
            <div className="flex items-center gap-8">
                {NAV_ITEMS.map((item) => {
                    const isActive = location.pathname === item.path;
                    return (
                        <Link
                            key={item.path}
                            to={item.path}
                            className={`relative text-xs font-medium tracking-widest transition-opacity ${
                                isActive ? 'opacity-100' : 'opacity-50 hover:opacity-100'
                            }`}
                        >
                            {item.label}
                            {isActive && (
                                <motion.div 
                                    layoutId="nav-underline"
                                    className="absolute -bottom-1 left-0 right-0 h-[1px] bg-white" 
                                />
                            )}
                        </Link>
                    );
                })}
            </div>

            {/* Status Indicator */}
            <div className="hidden md:flex items-center gap-2">
                <div className="w-1.5 h-1.5 bg-accent-green rounded-full animate-blink"></div>
                <span className="text-[10px] uppercase font-mono tracking-widest opacity-60">System Online</span>
            </div>
        </nav>
    );
};

export default Navbar;
