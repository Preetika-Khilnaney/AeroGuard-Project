import React from 'react';
import { AreaChart, Area, XAxis, YAxis, Tooltip, ResponsiveContainer } from 'recharts';

const CustomTooltip = ({ active, payload, label }) => {
  if (active && payload && payload.length) {
    return (
      <div className="bg-black/80 backdrop-blur-md border border-white/10 p-3 rounded-lg shadow-xl">
        <p className="font-space text-aero-blue text-sm mb-1">{`Hour: +${label}h`}</p>
        <p className="font-inter text-2xl font-bold text-white">
            {payload[0].value} <span className="text-xs font-normal text-gray-400">AQI</span>
        </p>
      </div>
    );
  }
  return null;
};

const ForecastChart = ({ data }) => {
  // Data format: array of { hour: 1, aqi: 150 }
  const chartData = data.map((aqi, idx) => ({ name: idx + 1, aqi }));

  return (
    <div className="w-full h-48">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData}>
          <defs>
            <linearGradient id="colorAqi" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#00D1FF" stopOpacity={0.4}/>
              <stop offset="95%" stopColor="#00D1FF" stopOpacity={0}/>
            </linearGradient>
          </defs>
          <XAxis 
            dataKey="name" 
            stroke="#555" 
            tick={{fontSize: 12}} 
            tickLine={false}
            axisLine={false}
          />
          <YAxis hide />
          <Tooltip content={<CustomTooltip />} />
          <Area 
            type="monotone" 
            dataKey="aqi" 
            stroke="#00D1FF" 
            strokeWidth={3}
            fillOpacity={1} 
            fill="url(#colorAqi)" 
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
};

export default ForecastChart;
