import React, { useEffect, useState } from 'react';
import { MapContainer, TileLayer, Marker, Popup, useMap, CircleMarker, Polyline } from 'react-leaflet';
import 'leaflet/dist/leaflet.css';
import { divIcon } from 'leaflet';
import { MapPin } from 'lucide-react';

// Reset Leaflet's default icon issues
import L from 'leaflet';
import icon from 'leaflet/dist/images/marker-icon.png';
import iconShadow from 'leaflet/dist/images/marker-shadow.png';

let DefaultIcon = L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41]
});
L.Marker.prototype.options.icon = DefaultIcon;

// Custom Pulse Marker
const createPulseIcon = (aqi) => {
    let colorClass = 'bg-aero-green';
    if (aqi > 100) colorClass = 'bg-aero-orange';
    if (aqi > 200) colorClass = 'bg-aero-red';

    return divIcon({
        className: 'custom-div-icon',
        html: `<div class="${colorClass} w-4 h-4 rounded-full shadow-[0_0_10px_currentColor] animate-pulse border-2 border-white"></div>`,
        iconSize: [16, 16],
        iconAnchor: [8, 8]
    });
};

const MapController = ({ center }) => {
    const map = useMap();
    useEffect(() => {
        if (center) map.flyTo(center, 12);
    }, [center, map]);
    return null;
};

const LeafletMap = ({ stations, onStationSelect, selectedLocation, heatmapPoints, routePoints }) => {
  return (
    <div className="h-full w-full rounded-2xl overflow-hidden border border-white/10 shadow-2xl relative z-0">
      <MapContainer 
        center={[28.61, 77.20]} 
        zoom={11} 
        style={{ height: '100%', width: '100%', background: '#0a0a0a' }}
        zoomControl={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors &copy; <a href="https://carto.com/attributions">CARTO</a>'
          url="https://{s}.basemaps.cartocdn.com/dark_all/{z}/{x}/{y}{r}.png"
        />
        
        {/* Heatmap Layer */}
        {heatmapPoints && heatmapPoints.map((pt, i) => {
            let color = '#00FFA3';
            if (pt.value > 100) color = '#FFBE0B';
            if (pt.value > 200) color = '#FF006E';
            if (pt.value > 300) color = '#800080';
            
            return (
                <CircleMarker 
                    key={`h-${i}`}
                    center={[pt.lat, pt.lon]}
                    radius={20}
                    pathOptions={{ 
                        color: color, 
                        fillColor: color, 
                        fillOpacity: 0.3, 
                        stroke: false 
                    }}
                />
            )
        })}

        {/* Route Layer */}
        {routePoints && routePoints.length > 0 && (
             <Polyline 
                positions={routePoints.map(p => [p.lat, p.lon])} 
                pathOptions={{ color: '#00FFA3', dashArray: '10, 10', weight: 4, opacity: 0.8 }} 
             />
        )}
        
        {/* Stations Layer */}
        {stations && stations.map((s, idx) => (
            <Marker 
                key={idx} 
                position={[s.lat, s.lon]}
                icon={createPulseIcon(150)} 
                eventHandlers={{
                    click: () => onStationSelect && onStationSelect(s)
                }}
            >
            </Marker>
        ))}

        {selectedLocation && (
             <CircleMarker center={[selectedLocation.lat, selectedLocation.lon]} pathOptions={{ color: '#00D1FF' }} radius={10} />
        )}
        
        <MapController center={selectedLocation ? [selectedLocation.lat, selectedLocation.lon] : null} />
      </MapContainer>
      
      {/* Overlay Gradient at edges for seamless blend */}
      <div className="absolute inset-0 pointer-events-none rounded-2xl shadow-[inset_0_0_50px_rgba(0,0,0,0.8)] z-[400]" />
    </div>
  );
};

export default LeafletMap;
