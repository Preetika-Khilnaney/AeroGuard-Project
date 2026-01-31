import React from 'react';
import { BrowserRouter as Router, Routes, Route } from 'react-router-dom';
import Landing from './pages/Landing';
import DashboardPage from './pages/DashboardPage';
import AnalyticsPage from './pages/AnalyticsPage';
import RoutePlannerPage from './pages/RoutePlannerPage';
import ScenarioSimulatorPage from './pages/ScenarioSimulatorPage';

function App() {
  return (
    <Router>
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/dashboard" element={<DashboardPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
        <Route path="/routes" element={<RoutePlannerPage />} />
        <Route path="/scenario" element={<ScenarioSimulatorPage />} />
      </Routes>
    </Router>
  );
}

export default App;
