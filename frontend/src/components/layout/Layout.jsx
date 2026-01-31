import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Wind, Map, BarChart3, Navigation } from 'lucide-react';

const NavItem = ({ to, icon: Icon, label, active }) => (
  <Link
    to={to}
    className={`flex items-center gap-2 px-4 py-2 rounded-full transition-all duration-300 ${
      active 
        ? 'bg-aero-green/20 text-aero-green shadow-[0_0_15px_rgba(0,255,163,0.3)]' 
        : 'text-gray-400 hover:text-white hover:bg-white/5'
    }`}
  >
    <Icon size={18} />
    <span className="font-space font-medium text-sm">{label}</span>
  </Link>
);

const Layout = ({ children }) => {
  const location = useLocation();

  return (
    <div className="min-h-screen relative bg-dark-base text-white overflow-hidden">
      {/* Dynamic Background Mesh (Simplistic version) */}
      <div className="fixed inset-0 z-0">
         <div className="absolute top-0 left-1/4 w-96 h-96 bg-purple-500/10 rounded-full blur-[100px] animate-pulse" />
         <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-aero-blue/10 rounded-full blur-[100px]" />
      </div>

      {/* Navbar (Floating) */}
      <div className="fixed top-6 left-1/2 -translate-x-1/2 z-50">
        <nav className="flex items-center gap-1 px-2 py-2 rounded-full border border-white/10 bg-black/50 backdrop-blur-xl shadow-2xl">
           <div className="flex items-center gap-2 px-4 border-r border-white/10 mr-2">
             <Wind className="text-aero-green animate-pulse" size={20} />
             <span className="font-space font-bold text-lg tracking-wide">AeroGuard</span>
           </div>
           
           <NavItem to="/" icon={Map} label="Live Map" active={location.pathname === '/'} />
           <NavItem to="/analytics" icon={BarChart3} label="Analytics" active={location.pathname === '/analytics'} />
           <NavItem to="/routes" icon={Navigation} label="Green Path" active={location.pathname === '/routes'} />
        </nav>
      </div>

      {/* Main Content */}
      <main className="relative z-10 pt-24 px-6 pb-6 container mx-auto h-screen">
        {children}
      </main>
    </div>
  );
};

export default Layout;
