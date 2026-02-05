import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { PageDataCacheProvider } from './context/PageDataCache';
import { AuthProvider } from './context/AuthContext';
import Navbar from './components/NavbarNew';
import { ProtectedRoute, PendingApprovalPage } from './components/ProtectedRoute';
import { TubesBackground } from './components/ui/TubesBackground';
import Home from './pages/Home';
import LoginPage from './pages/LoginPage';
import Data from './pages/Data';
import Analytics from './pages/Analytics';
import Insights from './pages/Insights';
import CityMap from './pages/CityMap';
import Simulation from './pages/Simulation';
import Simulation3D from './pages/Simulation3D';
import ModelComparison from './pages/ModelComparison';
import Reports from './pages/Reports';
import AdvancedViz from './pages/AdvancedViz';
import AdvancedAnalytics from './pages/AdvancedAnalytics';
import AIRecommendations from './pages/AIRecommendations';
import Guide from './pages/Guide';
import IncidentReports from './pages/IncidentReports';
import AdminQueries from './pages/AdminQueries';
import AdminData from './pages/AdminData';
import AdminUsers from './pages/AdminUsers';
import Cost from './pages/Cost';
import LiveStream from './pages/LiveStream';
import ScenarioConsole from './pages/ScenarioConsole';
import ScenarioBank from './pages/ScenarioBank';
function AppLayout() {
  useEffect(() => {
    console.log('%c Urban Grid Management System — latest build (Auth + DotFlow loader + Neon Tubes background + page cache)', 'color: #00ff88; font-weight: bold;');
  }, []);
  return (
    <ProtectedRoute>
      <div className="app" data-build="auth-dotflow-neon-tubes-cache">
        <TubesBackground asBackground={true} enableClickInteraction={true} />
        <Navbar />
        <main className="main-content">
          <Routes>
            <Route path="/" element={<Home />} />
            <Route path="/select-city" element={<Navigate to="/" replace />} />
            <Route path="/citymap" element={<CityMap />} />
            <Route path="/simulation" element={<Simulation />} />
            <Route path="/simulation3d" element={<Simulation3D />} />
            <Route path="/data" element={<Data />} />
            <Route path="/analytics" element={<Analytics />} />
            <Route path="/tft" element={<Navigate to="/comparison" replace />} />
            <Route path="/lstm" element={<Navigate to="/comparison" replace />} />
            <Route path="/autoencoder" element={<Navigate to="/comparison" replace />} />
            <Route path="/gnn" element={<Navigate to="/comparison" replace />} />
            <Route path="/comparison" element={<ModelComparison />} />
            <Route path="/insights" element={<Insights />} />
            <Route path="/reports" element={<Reports />} />
            <Route path="/visualizations" element={<AdvancedViz />} />
            <Route path="/advanced-analytics" element={<AdvancedAnalytics />} />
            <Route path="/ai-recommendations" element={<AIRecommendations />} />
            <Route path="/guide" element={<Guide />} />
            <Route path="/incidents" element={<IncidentReports />} />
            <Route path="/cost" element={<Cost />} />
            <Route path="/live-stream" element={<LiveStream />} />
            <Route path="/scenario-console" element={<ScenarioConsole />} />
            <Route path="/scenario-bank" element={<ScenarioBank />} />
            <Route path="/admin/queries" element={<AdminQueries />} />
            <Route path="/admin/data" element={<AdminData />} />
            <Route path="/admin/users" element={<AdminUsers />} />
          </Routes>
        </main>
      </div>
    </ProtectedRoute>
  );
}

function App() {
  return (
    <Router>
      <AuthProvider>
        <PageDataCacheProvider>
          <Routes>
            {/* Public routes - no authentication required */}
            <Route path="/login" element={<LoginPage />} />
            <Route path="/pending-approval" element={<PendingApprovalPage />} />
            
            {/* Protected routes - authentication required */}
            <Route path="/select-city" element={<AppLayout />} />
            <Route path="/*" element={<AppLayout />} />
          </Routes>
        </PageDataCacheProvider>
      </AuthProvider>
    </Router>
  );
}

export default App;
