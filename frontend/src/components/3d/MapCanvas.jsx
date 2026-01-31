import React from 'react';
import Map, { NavigationControl } from 'react-map-gl';
import { DeckGL } from '@deck.gl/react';
import { HeatmapLayer } from '@deck.gl/aggregation-layers';
import { TextLayer, ScatterplotLayer } from '@deck.gl/layers';

const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN || "pk.eyJ1IjoidGVhbTcyIiwiYSI6ImNtNmtoOTE2ZTAyZHUya3B2Z3F0Znd2a2wifQ.z4H-w1tFqCg-rD5yQz4k6g";

const INITIAL_VIEW_STATE = {
    longitude: 77.2090,
    latitude: 28.6139,
    zoom: 10.5,
    pitch: 0, // Top-down view for cleaner look
    bearing: 0
};

// Minimalist Gradient: Transparent -> Slate -> Green -> Yellow -> Red
const COLOR_RANGE = [
    [0, 255, 0, 0],      // Transparent (Low)
    [34, 197, 94, 50],   // Subtle Green
    [234, 179, 8, 100],  // Yellow
    [249, 115, 22, 150], // Orange
    [239, 68, 68, 200],  // Red (High Intensity)
];

// Tooltip Handler
const getTooltip = ({object}) => {
    if (!object) return null;
    
    // Sensor Dot Tooltip
    if (object.station) {
        return {
            html: `
                <div style="font-family: 'Space Grotesk', sans-serif; padding: 8px; color: white; background: rgba(0,0,0,0.9); border: 1px solid rgba(255,255,255,0.2);">
                    <div style="font-weight: bold; margin-bottom: 4px; color: #4ade80;">${object.station}</div>
                    <div style="display: flex; justify-content: space-between; gap: 12px;">
                        <span>AQI</span>
                        <span style="font-weight: bold;">${object.value || object.aqi || '--'}</span>
                    </div>
                </div>
            `
        };
    }
    
    return null;
};

const MapCanvas = ({ heatmapData, sensorData, persona, onStationClick, viewState, onViewStateChange }) => {
    
    // Internal state fallback if no controlled viewState provided
    const [internalViewState, setInternalViewState] = React.useState({
        longitude: 77.2090,
        latitude: 28.6139,
        zoom: 10.5,
        pitch: 0,
        bearing: 0
    });

    const currentViewState = viewState || internalViewState;
    const handleViewStateChange = onViewStateChange ? onViewStateChange : ({viewState}) => setInternalViewState(viewState);

    // Safety check for data
    const safeHeatmapData = Array.isArray(heatmapData) ? heatmapData : [];
    const safeSensorData = Array.isArray(sensorData) ? sensorData : [];

    const layers = [
        // 1. Smooth Fog-like Heatmap
        new HeatmapLayer({
            id: 'heatmap-layer',
            data: safeHeatmapData,
            getPosition: d => [d.lon, d.lat],
            getWeight: d => d.value,
            radiusPixels: 40,
            intensity: 1.5,
            threshold: 0.1,
            colorRange: [
                [34, 197, 94],   // Green
                [234, 179, 8],   // Yellow
                [249, 115, 22],  // Orange
                [239, 68, 68],   // Red
                [185, 28, 28]    // Dark Red
            ],
            opacity: 0.4, // Subtle overlay
            pickable: false
        }),

        // 2. Crisp Sensor Dots
        new ScatterplotLayer({
            id: 'sensor-layer',
            data: safeSensorData,
            getPosition: d => [d.lon, d.lat],
            getRadius: 100, // Smaller, tighter dots
            radiusMinPixels: 4,
            getFillColor: [255, 255, 255],
            getLineColor: [0, 0, 0],
            getLineWidth: 10, // Thinner strokes
            lineWidthMinPixels: 1,
            filled: true,
            stroked: true,
            pickable: true,
            onClick: ({object}) => onStationClick && onStationClick(object),
            autoHighlight: true,
            highlightColor: [0, 255, 163, 255]
        }),

        // 3. Clean Labels (Only visible when zoomed in ideally, but keeping minimal)
        new TextLayer({
            id: 'text-layer',
            data: safeSensorData,
            getPosition: d => [d.lon, d.lat],
            getText: d => d.station || 'Station',
            getSize: 10,
            getColor: [255, 255, 255],
            pixelOffset: [0, -15],
            fontFamily: 'Space Grotesk, sans-serif',
            fontWeight: 600,
            background: true,
            backgroundColor: [0, 0, 0, 150], // Readability bg
            backgroundPadding: [2, 2]
        })
    ];

    const getTooltip = ({object}) => {
        if (!object) return null;
        
        // Handle Hexagon Aggregated Data OR Single Sensor Data
        let label = 'ZONE';
        let value = 0;
        let subtext = '';

        if (object.points) {
            // Hexagon
            label = 'INTERPOLATED AREA';
            value = Math.round(object.colorValue || object.elevationValue || 0);
            subtext = `${object.points.length} samples`;
        } else {
            // Sensor
            label = object.station || 'SENSOR';
            value = object.value;
            subtext = `LIVE FEED`;
        }

        return {
            html: `
                <div style="background: black; color: white; padding: 10px; border: 1px solid #333; font-family: monospace;">
                    <div style="font-weight: bold; margin-bottom: 5px; color: #888;">${label}</div>
                    <div style="font-size: 14px;">AQI: <span style="color: ${value > 200 ? '#ef4444' : '#22c55e'}; font-weight: bold;">${value}</span></div>
                    <div style="font-size: 10px; color: #666; margin-top: 5px;">${subtext}</div>
                </div>
            `
        };
    };

    return (
        <div className="absolute inset-0 z-0 bg-black w-full h-full">
            <DeckGL
                viewState={currentViewState}
                onViewStateChange={handleViewStateChange}
                controller={true}
                layers={layers}
                getTooltip={getTooltip}
                style={{ width: '100%', height: '100%' }}
            >
                <Map
                    reuseMaps
                    mapboxAccessToken={MAPBOX_TOKEN}
                    mapStyle="mapbox://styles/mapbox/dark-v11"
                    style={{ width: '100%', height: '100%' }}
                >
                    <NavigationControl position="top-right" showCompass={false} />
                </Map>
            </DeckGL>

            {/* Simple CSS Legend */}
            <div className="absolute bottom-6 right-6 p-4 bg-black/90 border border-white/20 pointer-events-none z-10">
                <div className="text-[10px] font-mono font-bold text-gray-500 mb-2">INTENSITY</div>
                <div className="space-y-1">
                    <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-red-500"></div><span className="text-[10px] font-mono text-gray-300">HAZARDOUS</span></div>
                    <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-orange-500"></div><span className="text-[10px] font-mono text-gray-300">UNHEALTHY</span></div>
                    <div className="flex items-center gap-2"><div className="w-2 h-2 rounded-full bg-green-500"></div><span className="text-[10px] font-mono text-gray-300">SAFE</span></div>
                </div>
            </div>
        </div>
    );
};

export default MapCanvas;
