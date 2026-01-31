import axios from 'axios';

const API_BASE_URL = 'http://localhost:8000';

export const api = axios.create({
  baseURL: API_BASE_URL,
});

export const getStations = async () => {
  const { data } = await api.get('/stations');
  return data;
};

export const getForecast = async (lat, lon, persona = 'general') => {
  const { data } = await api.get(`/forecast`, { params: { lat, lon, persona } });
  return data;
};

export const getGreenRoute = async (start, end) => {
  const { data } = await api.get('/route', { 
    params: { 
      start_lat: start.lat, 
      start_lon: start.lon,
      end_lat: end.lat,
      end_lon: end.lon 
    } 
  });
  return data;
};

export const getHeatmap = async (bounds) => {
    // bounds: { lat_min, lat_max, lon_min, lon_max }
    const params = bounds ? bounds : {}; 
    const { data } = await api.get('/heatmap', { params });
    return data;
};

export const getRoute = async (startLat, startLon, endLat, endLon) => {
    const { data } = await api.get('/route', { 
        params: { 
            start_lat: startLat, 
            start_lon: startLon,
            end_lat: endLat,
            end_lon: endLon 
        } 
    });
    return data;
};

// What-If Scenario Simulator
export const getScenarioBaseline = async (city = 'Delhi', season = null) => {
    const params = { city };
    if (season) params.season = season;
    const { data } = await api.get('/scenario/baseline', { params });
    return data;
};

export const getScenarioOptions = async () => {
    const { data } = await api.get('/scenario/options');
    return data;
};

export const runScenario = async (body) => {
    const { data } = await api.post('/scenario', body);
    return data;
};
