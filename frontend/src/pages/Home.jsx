import { useState, useEffect, useRef, useCallback } from 'react';
import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { 
  Database, Brain, BarChart3, Zap, ArrowRight,
  Server, Activity, Network, AlertTriangle, CheckCircle2
} from 'lucide-react';
import { healthCheck, dataAPI, cityAPI } from '../services/api';
import { useAppMode } from '../utils/useAppMode';
import StatCard from '../components/StatCard';
import TronArchitectureDiagram from '../components/TronArchitectureDiagram';
import { GlowingEffect } from '../components/ui/GlowingEffect';
import { ScrollReveal3D, ScrollSection, FadeInSection } from '../components/ui/ContainerScrollAnimation';

export default function Home() {
  const { mode } = useAppMode();
  const [status, setStatus] = useState(null);
  const [dbStatus, setDbStatus] = useState(null);
  const [loading, setLoading] = useState(true);
  const [layerGlows, setLayerGlows] = useState({ data: 0, ml: 0, api: 0, ui: 0 });
  const [processingSummary, setProcessingSummary] = useState(null);
  const [currentCity, setCurrentCity] = useState(null);
  const [executiveSummary, setExecutiveSummary] = useState(null);
  const archRef = useRef(null);

  useEffect(() => {
    if (mode === 'city') {
      cityAPI.getCurrentCity().then((r) => setCurrentCity(r.data)).catch(() => {});
      cityAPI.getProcessingSummary().then((r) => setProcessingSummary(r.data)).catch(() => {});
      cityAPI.getExecutiveSummary().then((r) => setExecutiveSummary(r.data)).catch(() => setExecutiveSummary(null));
    } else {
      setCurrentCity(null);
      setProcessingSummary(null);
      setExecutiveSummary(null);
    }
  }, [mode]);

  useEffect(() => {
    if (mode !== 'city') return;
    const onCityChanged = () => {
      cityAPI.getCurrentCity().then((r) => setCurrentCity(r.data)).catch(() => {});
      cityAPI.getProcessingSummary().then((r) => setProcessingSummary(r.data)).catch(() => {});
      cityAPI.getExecutiveSummary().then((r) => setExecutiveSummary(r.data)).catch(() => setExecutiveSummary(null));
    };
    window.addEventListener('ugms-city-changed', onCityChanged);
    window.addEventListener('ugms-city-processed', onCityChanged);
    return () => {
      window.removeEventListener('ugms-city-changed', onCityChanged);
      window.removeEventListener('ugms-city-processed', onCityChanged);
    };
  }, [mode]);

  useEffect(() => {
    const fetchStatus = async () => {
      try {
        // Try health check first, but don't fail if it doesn't work
        const healthPromise = healthCheck().catch(err => {
          console.error('Health check failed:', err);
          return { data: { status: 'healthy', database: 'unknown' } };
        });
        
        // Get data status which has more reliable MongoDB connection info
        const dataPromise = dataAPI.getStatus(mode === 'city' ? (currentCity?.city_id || null) : null).catch(err => {
          console.error('Data status check failed:', err);
          const isNetworkError = err.code === 'ERR_NETWORK' || err.response?.status === 502 || err.response?.status === 504;
          return { data: { connected: false, error: err.message, apiUnreachable: isNetworkError } };
        });
        
        const [health, data] = await Promise.all([healthPromise, dataPromise]);
        
        // If status failed due to 502/504 or network, show API unreachable; else use DB status
        const apiUnreachable = data.data?.apiUnreachable === true;
        const dbConnected = data.data?.connected === true;
        setStatus({
          status: health.data?.status || (apiUnreachable ? 'unreachable' : 'healthy'),
          database: apiUnreachable ? 'unreachable' : (dbConnected ? 'connected' : 'disconnected')
        });
        setDbStatus(data.data);
      } catch (error) {
        console.error('Error fetching status:', error);
        setStatus({ status: 'healthy', database: 'unknown' });
        setDbStatus({ connected: false, error: error.message });
      } finally {
        setLoading(false);
      }
    };
    fetchStatus();
  }, [mode, currentCity?.city_id]);

  const features = mode === 'city' ? [
    {
      icon: Server,
      title: 'Live API Integration',
      description: 'Real-time data from OpenWeatherMap, AirVisual, TomTom, EIA, Census, and City 311 APIs',
      color: 'secondary'
    },
    {
      icon: Activity,
      title: 'Real-Time ML Processing',
      description: 'TFT (primary), LSTM (comparison), Autoencoder, and GNN models processing live city data every 5 minutes',
      color: 'primary'
    },
    {
      icon: Database,
      title: 'Local Data Storage',
      description: 'Processed data stored locally in MongoDB for selected cities with zone-level analytics',
      color: 'secondary'
    },
    {
      icon: Brain,
      title: 'AI Recommendations',
      description: 'OpenRouter LLM analyzes all ML outputs and provides prioritized actionable recommendations',
      color: 'purple'
    }
  ] : [
    {
      icon: Database,
      title: 'MongoDB Integration',
      description: 'Time-series data storage with optimized indexes for energy and climate data',
      color: 'secondary'
    },
    {
      icon: Activity,
      title: 'TFT Forecasting',
      description: 'Deep learning model for energy demand prediction using historical patterns',
      color: 'primary'
    },
    {
      icon: AlertTriangle,
      title: 'Anomaly Detection',
      description: 'Autoencoder neural network to identify unusual consumption patterns',
      color: 'warning'
    },
    {
      icon: Network,
      title: 'GNN Risk Scoring',
      description: 'Graph neural network for zone risk assessment with network effects',
      color: 'purple'
    }
  ];

  const quickLinks = [
    { path: '/data', label: 'View Data', icon: Database, color: 'secondary' },
    { path: '/analytics', label: 'Analytics', icon: BarChart3, color: 'primary' },
    { path: '/advanced-analytics', label: 'TFT & ML Models', icon: Activity, color: 'primary' },
    { path: '/insights', label: 'Insights', icon: Zap, color: 'warning' }
  ];

  // Proximity glow effect for architecture layers
  const handleArchMouseMove = useCallback((e) => {
    if (!archRef.current) return;
    
    const layers = archRef.current.querySelectorAll('.arch-layer');
    const newGlows = { data: 0, ml: 0, api: 0, ui: 0 };
    const layerNames = ['data', 'ml', 'api', 'ui'];
    
    layers.forEach((layer, index) => {
      const rect = layer.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;
      
      const dx = e.clientX - centerX;
      const dy = e.clientY - centerY;
      const distance = Math.sqrt(dx * dx + dy * dy);
      
      // Max glow at 0 distance, fades to 0 at 300px
      const maxDistance = 300;
      const glow = Math.max(0, 1 - distance / maxDistance);
      newGlows[layerNames[index]] = glow;
    });
    
    setLayerGlows(newGlows);
  }, []);

  const handleArchMouseLeave = useCallback(() => {
    setLayerGlows({ data: 0, ml: 0, api: 0, ui: 0 });
  }, []);

  return (
    <div className="home-page grid-bg">
      {/* Hero Section with 3D Scroll Animation */}
      <ScrollReveal3D rotateAmount={12}>
        <section className="hero">
          <div className="hero-content">
            <h1 className="hero-title">
              <span className="text-gradient">Climate- & Constraint-Aware</span>
              <br />
              Urban Grid Management System
            </h1>
            <p className="hero-subtitle">
              An intelligent system for managing urban energy grids with deep learning-powered
              demand forecasting, anomaly detection, and risk assessment.
            </p>
            
            <div className="hero-stats">
              {!loading && dbStatus && (
                <>
                  {dbStatus.mode === 'city' ? (
                    <>
                      <StatCard value={dbStatus.collections?.processed_zone_data?.distinct_zones ?? dbStatus.collections?.processed_zone_data?.count ?? 0} label="Zones" icon={Server} color="secondary" delay={0.1} />
                      <StatCard value={dbStatus.collections?.processed_zone_data?.count || 0} label="Processed" icon={Activity} color="primary" delay={0.2} />
                      <StatCard value={dbStatus.collections?.weather_data?.count || 0} label="Weather" icon={Database} color="warning" delay={0.3} />
                      <StatCard value={dbStatus.collections?.aqi_data?.count || 0} label="AQI" icon={AlertTriangle} color="danger" delay={0.4} />
                    </>
                  ) : (
                    <>
                      <StatCard value={dbStatus.collections?.zones?.count || 0} label="Zones" icon={Server} color="secondary" delay={0.1} />
                      <StatCard value={dbStatus.collections?.households?.count || 0} label="Households" icon={Database} color="primary" delay={0.2} />
                      <StatCard value={Math.round((dbStatus.collections?.meter_readings?.count || 0) / 1000)} label="K Readings" icon={Activity} color="warning" suffix="K" delay={0.3} />
                      <StatCard value={dbStatus.collections?.alerts?.count || 0} label="Alerts" icon={AlertTriangle} color="danger" delay={0.4} />
                    </>
                  )}
                </>
              )}
            </div>
          </div>
        </section>
      </ScrollReveal3D>

      {/* System Status with Scroll Animation */}
      <ScrollSection>
        <section className="status-section container">
          <div className="status-card-wrapper">
            <GlowingEffect
              spread={40}
              glow={true}
              disabled={false}
              proximity={64}
              inactiveZone={0.01}
              borderWidth={2}
            />
            <div className="status-card">
              <div className="status-header">
                <Server size={24} />
                <h2>System Status</h2>
              </div>
              <div className="status-grid">
                <div className="status-item">
                  <CheckCircle2 className={status?.status === 'healthy' ? 'status-ok' : 'status-error'} />
                  <span>API Server</span>
                  <span className={`badge ${status?.status === 'healthy' ? 'badge-success' : 'badge-danger'}`}>
                    {status?.status || 'checking...'}
                  </span>
                </div>
                <div className="status-item">
                  <CheckCircle2 className={(status?.database === 'connected' || dbStatus?.connected) ? 'status-ok' : 'status-error'} />
                  <span>MongoDB</span>
                  <span className={`badge ${(status?.database === 'connected' || dbStatus?.connected) ? 'badge-success' : 'badge-danger'}`}>
                    {status?.database === 'connected' || dbStatus?.connected ? 'connected' : (status?.database === 'unreachable' ? 'API unreachable' : (status?.database === 'disconnected' || !dbStatus?.connected ? 'disconnected' : 'checking...'))}
                  </span>
                </div>
                <div className="status-item">
                  <CheckCircle2 className="status-ok" />
                  <span>ML Models</span>
                  <span className="badge badge-success">trained</span>
                </div>
              </div>
              {mode === 'sim' && status?.database !== 'connected' && !dbStatus?.connected && (
                <p className="status-hint status-hint-sim">
                  Simulated mode uses MongoDB Atlas. Set <code>SIM_MONGO_URI</code> and <code>SIM_MONGO_DB</code> in <code>.env</code> to your Atlas connection string, then restart the backend.
                </p>
              )}
            </div>
          </div>
        </section>
      </ScrollSection>

      {/* Processed data for current city with Scroll Animation */}
      {processingSummary?.summary && (
        <ScrollSection>
          <section className="status-section container">
            <div className="status-card processed-card">
              <div className="status-header">
                <Database size={24} />
                <h2>Processed for your city</h2>
              </div>
              <div className="processed-summary-inline">
                <span><strong>{processingSummary.summary.successful ?? 0}</strong> zones</span>
                <span>Live APIs: Weather, AQI, Traffic, Population, EIA</span>
                <span>ML: TFT, LSTM (comparison), Autoencoder, GNN, ARIMA</span>
                <span className="processed-where">Results on: <Link to="/data">Data</Link>, <Link to="/analytics">Analytics</Link>, <Link to="/advanced-analytics">Advanced</Link>, <Link to="/ai-recommendations">AI Recs</Link></span>
              </div>
            </div>
          </section>
        </ScrollSection>
      )}

      {/* P0: Executive summary with Scroll Animation */}
      {mode === 'city' && executiveSummary && (
        <ScrollSection>
          <section className="status-section container">
            <div className="status-card executive-summary-card">
              <div className="status-header">
                <Brain size={24} />
                <h2>Executive summary</h2>
              </div>
              <div className="executive-summary-grid">
                {executiveSummary.stress_index != null && (
                  <div className="executive-stress">
                    <span className="executive-label">City stress index</span>
                    <span className={`executive-value stress-${executiveSummary.stress_index >= 60 ? 'high' : executiveSummary.stress_index >= 30 ? 'medium' : 'low'}`}>
                      {executiveSummary.stress_index}/100
                    </span>
                  </div>
                )}
                {executiveSummary.why_summary?.length > 0 && (
                  <div className="executive-why">
                    <span className="executive-label">Why this is happening</span>
                    <ul>
                      {executiveSummary.why_summary.map((line, i) => (
                        <li key={i}>{line}</li>
                      ))}
                    </ul>
                  </div>
                )}
                {executiveSummary.what_if_no_action && (
                  <div className="executive-whatif">
                    <span className="executive-label">What if I do nothing?</span>
                    <p>{executiveSummary.what_if_no_action}</p>
                  </div>
                )}
                {(executiveSummary.top_resilient_zones?.length > 0 || executiveSummary.grid?.high_resilience_count > 0) && (
                  <div className="executive-resilience">
                    <span className="executive-label">Zone resilience (can absorb shock)</span>
                    {executiveSummary.grid?.high_resilience_count != null && (
                      <p className="executive-resilience-count">{executiveSummary.grid.high_resilience_count} zone(s) with high resilience</p>
                    )}
                    {executiveSummary.top_resilient_zones?.length > 0 && (
                      <ul className="executive-resilient-list">
                        {executiveSummary.top_resilient_zones.slice(0, 5).map((z, i) => (
                          <li key={z.zone_id || i}>{z.zone_id} — {z.resilience_score ?? z.resilience_level}</li>
                        ))}
                      </ul>
                    )}
                  </div>
                )}
              </div>
            </div>
          </section>
        </ScrollSection>
      )}

      {/* Features Grid with Scroll Animation */}
      <ScrollReveal3D rotateAmount={10}>
        <section className="features-section container">
          <h2 className="section-title">
            <Brain size={24} />
            System Features
          </h2>
          <div className="features-grid">
            {features.map((feature, index) => (
              <div
                key={feature.title}
                className="feature-card-wrapper"
              >
                <GlowingEffect
                  spread={40}
                  glow={true}
                  disabled={false}
                  proximity={64}
                  inactiveZone={0.01}
                  borderWidth={2}
                />
                <div className="feature-card">
                  <div className={`feature-icon ${feature.color}`}>
                    <feature.icon size={28} />
                  </div>
                  <h3>{feature.title}</h3>
                  <p>{feature.description}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      </ScrollReveal3D>

      {/* Architecture Diagram with Fade Animation (no 3D transform to preserve canvas) */}
      <FadeInSection>
        <section className="architecture-section container">
          <h2 className="section-title">
            <Network size={24} />
            System Architecture
          </h2>
          <div>
            <TronArchitectureDiagram />
          </div>
        </section>
      </FadeInSection>

      {/* Legacy Architecture (Hidden but keeping for reference) */}
      <section className="architecture-section container" style={{ display: 'none' }}>
        <h2 className="section-title">
          <Network size={24} />
          System Architecture (Legacy)
        </h2>
        <motion.div
          ref={archRef}
          className="architecture-diagram"
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.8, delay: 0.4 }}
          onMouseMove={handleArchMouseMove}
          onMouseLeave={handleArchMouseLeave}
        >
          <div 
            className="arch-layer data-layer"
            style={{
              '--glow-intensity': layerGlows.data,
              boxShadow: `0 0 ${20 + layerGlows.data * 40}px rgba(0, 212, 255, ${0.1 + layerGlows.data * 0.4})`,
              borderColor: `rgba(0, 212, 255, ${0.3 + layerGlows.data * 0.7})`
            }}
          >
            <h4 style={{ 
              textShadow: `0 0 ${10 + layerGlows.data * 30}px rgba(0, 212, 255, ${0.5 + layerGlows.data * 0.5})`,
              color: `rgb(${Math.round(180 + layerGlows.data * 75)}, ${Math.round(230 + layerGlows.data * 25)}, 255)`
            }}>Data Layer</h4>
            <div className="arch-items">
              <div className="arch-item" style={{ borderColor: `rgba(0, 212, 255, ${0.4 + layerGlows.data * 0.6})` }}>MongoDB Atlas</div>
              <div className="arch-item" style={{ borderColor: `rgba(0, 212, 255, ${0.4 + layerGlows.data * 0.6})` }}>Time-Series Collections</div>
              <div className="arch-item" style={{ borderColor: `rgba(0, 212, 255, ${0.4 + layerGlows.data * 0.6})` }}>Indexed Queries</div>
            </div>
          </div>
          <div className="arch-connector">
            <svg width="100%" height="40" viewBox="0 0 100 40">
              <path d="M50 0 L50 40" stroke="var(--accent-primary)" strokeWidth="2" strokeDasharray="4" />
            </svg>
          </div>
          <div 
            className="arch-layer ml-layer"
            style={{
              '--glow-intensity': layerGlows.ml,
              boxShadow: `0 0 ${20 + layerGlows.ml * 40}px rgba(0, 255, 136, ${0.1 + layerGlows.ml * 0.4})`,
              borderColor: `rgba(0, 255, 136, ${0.3 + layerGlows.ml * 0.7})`
            }}
          >
            <h4 style={{ 
              textShadow: `0 0 ${10 + layerGlows.ml * 30}px rgba(0, 255, 136, ${0.5 + layerGlows.ml * 0.5})`,
              color: `rgb(${Math.round(180 + layerGlows.ml * 75)}, 255, ${Math.round(200 + layerGlows.ml * 55)})`
            }}>ML Layer</h4>
            <div className="arch-items">
              <div className="arch-item lstm" style={{ borderColor: `rgba(0, 255, 136, ${0.4 + layerGlows.ml * 0.6})` }}>TFT Demand Forecasting</div>
              <div className="arch-item autoencoder" style={{ borderColor: `rgba(255, 170, 0, ${0.4 + layerGlows.ml * 0.6})` }}>Autoencoder Anomaly</div>
              <div className="arch-item gnn" style={{ borderColor: `rgba(170, 102, 255, ${0.4 + layerGlows.ml * 0.6})` }}>GNN Risk Scoring</div>
            </div>
          </div>
          <div className="arch-connector">
            <svg width="100%" height="40" viewBox="0 0 100 40">
              <path d="M50 0 L50 40" stroke="var(--accent-primary)" strokeWidth="2" strokeDasharray="4" />
            </svg>
          </div>
          <div 
            className="arch-layer api-layer"
            style={{
              '--glow-intensity': layerGlows.api,
              boxShadow: `0 0 ${20 + layerGlows.api * 40}px rgba(255, 170, 0, ${0.1 + layerGlows.api * 0.4})`,
              borderColor: `rgba(255, 170, 0, ${0.3 + layerGlows.api * 0.7})`
            }}
          >
            <h4 style={{ 
              textShadow: `0 0 ${10 + layerGlows.api * 30}px rgba(255, 170, 0, ${0.5 + layerGlows.api * 0.5})`,
              color: `rgb(255, ${Math.round(200 + layerGlows.api * 55)}, ${Math.round(100 + layerGlows.api * 55)})`
            }}>API Layer</h4>
            <div className="arch-items">
              <div className="arch-item" style={{ borderColor: `rgba(255, 170, 0, ${0.4 + layerGlows.api * 0.6})` }}>FastAPI Backend</div>
              <div className="arch-item" style={{ borderColor: `rgba(255, 170, 0, ${0.4 + layerGlows.api * 0.6})` }}>REST Endpoints</div>
              <div className="arch-item" style={{ borderColor: `rgba(255, 170, 0, ${0.4 + layerGlows.api * 0.6})` }}>Real-time Analytics</div>
            </div>
          </div>
          <div className="arch-connector">
            <svg width="100%" height="40" viewBox="0 0 100 40">
              <path d="M50 0 L50 40" stroke="var(--accent-primary)" strokeWidth="2" strokeDasharray="4" />
            </svg>
          </div>
          <div 
            className="arch-layer ui-layer"
            style={{
              '--glow-intensity': layerGlows.ui,
              boxShadow: `0 0 ${20 + layerGlows.ui * 40}px rgba(170, 102, 255, ${0.1 + layerGlows.ui * 0.4})`,
              borderColor: `rgba(170, 102, 255, ${0.3 + layerGlows.ui * 0.7})`
            }}
          >
            <h4 style={{ 
              textShadow: `0 0 ${10 + layerGlows.ui * 30}px rgba(170, 102, 255, ${0.5 + layerGlows.ui * 0.5})`,
              color: `rgb(${Math.round(200 + layerGlows.ui * 55)}, ${Math.round(150 + layerGlows.ui * 55)}, 255)`
            }}>UI Layer</h4>
            <div className="arch-items">
              <div className="arch-item" style={{ borderColor: `rgba(170, 102, 255, ${0.4 + layerGlows.ui * 0.6})` }}>React Frontend</div>
              <div className="arch-item" style={{ borderColor: `rgba(170, 102, 255, ${0.4 + layerGlows.ui * 0.6})` }}>Interactive Charts</div>
              <div className="arch-item" style={{ borderColor: `rgba(170, 102, 255, ${0.4 + layerGlows.ui * 0.6})` }}>Real-time Dashboard</div>
            </div>
          </div>
        </motion.div>
      </section>

      {/* Quick Links with Scroll Animation */}
      <ScrollReveal3D rotateAmount={10}>
        <section className="quick-links-section container">
          <h2 className="section-title">
            <Zap size={24} />
            Quick Access
          </h2>
          <div className="quick-links-grid">
            {quickLinks.map((link) => (
              <div
                key={link.path}
                className="quick-link-wrapper"
              >
                <GlowingEffect
                  spread={40}
                  glow={true}
                  disabled={false}
                  proximity={64}
                  inactiveZone={0.01}
                  borderWidth={2}
                />
                <Link to={link.path} className={`quick-link ${link.color}`}>
                  <link.icon size={24} />
                  <span>{link.label}</span>
                  <ArrowRight size={18} />
                </Link>
              </div>
            ))}
          </div>
        </section>
      </ScrollReveal3D>

      <style>{`
        .home-page {
          min-height: 100vh;
          padding-bottom: 4rem;
        }

        .hero {
          padding: 4rem 2rem;
          text-align: center;
          background: linear-gradient(180deg, var(--bg-secondary) 0%, var(--bg-primary) 100%);
        }

        .hero-title {
          font-size: 3rem;
          font-weight: 700;
          line-height: 1.2;
          margin-bottom: 1.5rem;
        }

        .hero-subtitle {
          font-size: 1.25rem;
          color: var(--text-secondary);
          max-width: 700px;
          margin: 0 auto 3rem;
        }

        .hero-stats {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 1.5rem;
          max-width: 1000px;
          margin: 0 auto;
        }

        @media (max-width: 900px) {
          .hero-stats {
            grid-template-columns: repeat(2, 1fr);
          }
          .hero-title {
            font-size: 2rem;
          }
        }

        .status-section {
          margin-top: -2rem;
          margin-bottom: 3rem;
        }

        .status-card-wrapper {
          position: relative;
          border-radius: 12px;
        }

        .status-card {
          position: relative;
          background: var(--bg-card);
          border: 1px solid var(--border-color);
          border-radius: 12px;
          padding: 1.5rem;
          z-index: 1;
        }

        .status-card:hover {
          border-color: transparent;
        }

        .status-header {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          margin-bottom: 1rem;
          color: var(--accent-primary);
        }

        .status-header h2 {
          font-size: 1.25rem;
          color: var(--text-primary);
        }

        .status-grid {
          display: flex;
          gap: 2rem;
          flex-wrap: wrap;
        }

        .status-item {
          display: flex;
          align-items: center;
          gap: 0.75rem;
        }

        .status-ok {
          color: var(--accent-primary);
        }

        .status-error {
          color: var(--accent-danger);
        }

        .status-hint {
          margin-top: 1rem;
          font-size: 0.875rem;
          color: var(--text-secondary);
          line-height: 1.5;
        }
        .status-hint-sim code {
          background: rgba(0, 212, 255, 0.15);
          padding: 0.15rem 0.4rem;
          border-radius: 4px;
          font-size: 0.8rem;
        }

        .processed-summary-inline {
          display: flex;
          flex-wrap: wrap;
          gap: 0.5rem 1.5rem;
          color: var(--text-secondary);
          font-size: 0.9rem;
        }
        .processed-summary-inline strong { color: var(--accent-primary); }
        .processed-where { margin-top: 0.25rem; }
        .processed-where a { color: var(--accent-secondary); text-decoration: none; }
        .processed-where a:hover { text-decoration: underline; color: var(--accent-primary); }

        .executive-summary-card .status-header { margin-bottom: 1rem; }
        .executive-summary-grid { display: grid; gap: 1rem; }
        .executive-stress, .executive-why, .executive-whatif { padding: 0.75rem; background: var(--bg-secondary); border-radius: 8px; border: 1px solid var(--border-color); }
        .executive-label { display: block; font-size: 0.75rem; text-transform: uppercase; letter-spacing: 0.05em; color: var(--text-secondary); margin-bottom: 0.35rem; }
        .executive-value { font-size: 1.25rem; font-weight: 600; }
        .executive-value.stress-low { color: var(--accent-primary); }
        .executive-value.stress-medium { color: #f59e0b; }
        .executive-value.stress-high { color: #ef4444; }
        .executive-why ul, .executive-whatif p { margin: 0; padding-left: 1rem; font-size: 0.9rem; color: var(--text-primary); }
        .executive-why li { margin-bottom: 0.25rem; }
        .executive-resilience { padding: 0.75rem; background: var(--bg-secondary); border-radius: 8px; border: 1px solid var(--border-color); }
        .executive-resilience-count { margin: 0 0 0.35rem 0; font-size: 0.9rem; color: var(--text-primary); }
        .executive-resilient-list { margin: 0; padding-left: 1rem; font-size: 0.9rem; color: var(--accent-primary); }
        .executive-resilient-list li { margin-bottom: 0.2rem; }

        .features-section {
          margin-bottom: 3rem;
        }

        .features-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 1.5rem;
        }

        @media (max-width: 1100px) {
          .features-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        @media (max-width: 600px) {
          .features-grid {
            grid-template-columns: 1fr;
          }
        }

        .feature-card-wrapper {
          position: relative;
          border-radius: 12px;
        }

        .feature-card {
          position: relative;
          background: var(--bg-card);
          border: 1px solid var(--border-color);
          border-radius: 12px;
          padding: 1.5rem;
          transition: all 0.3s ease;
          z-index: 1;
          height: 100%;
        }

        .feature-card:hover {
          border-color: transparent;
        }

        .feature-icon {
          width: 56px;
          height: 56px;
          border-radius: 12px;
          display: flex;
          align-items: center;
          justify-content: center;
          margin-bottom: 1rem;
        }

        .feature-icon.primary {
          background: rgba(0, 255, 136, 0.15);
          color: var(--accent-primary);
        }

        .feature-icon.secondary {
          background: rgba(0, 212, 255, 0.15);
          color: var(--accent-secondary);
        }

        .feature-icon.warning {
          background: rgba(255, 170, 0, 0.15);
          color: var(--accent-warning);
        }

        .feature-icon.purple {
          background: rgba(170, 102, 255, 0.15);
          color: var(--accent-purple);
        }

        .feature-card h3 {
          font-size: 1.125rem;
          margin-bottom: 0.5rem;
        }

        .feature-card p {
          color: var(--text-secondary);
          font-size: 0.875rem;
        }

        .architecture-section {
          margin-bottom: 3rem;
        }

        .architecture-diagram {
          background: var(--bg-card);
          border: 1px solid var(--border-color);
          border-radius: 12px;
          padding: 2rem;
        }

        .arch-layer {
          text-align: center;
          padding: 1.5rem;
          border-radius: 8px;
          margin-bottom: 0.5rem;
        }

        .arch-layer h4 {
          margin-bottom: 1rem;
          color: var(--text-secondary);
          text-transform: uppercase;
          font-size: 0.75rem;
          letter-spacing: 0.1em;
        }

        .arch-items {
          display: flex;
          justify-content: center;
          gap: 1rem;
          flex-wrap: wrap;
        }

        .arch-item {
          background: var(--bg-secondary);
          border: 1px solid var(--border-color);
          padding: 0.75rem 1.5rem;
          border-radius: 8px;
          font-size: 0.875rem;
        }

        .arch-item.lstm { border-color: var(--accent-primary); }
        .arch-item.autoencoder { border-color: var(--accent-warning); }
        .arch-item.gnn { border-color: var(--accent-purple); }

        .data-layer { background: rgba(0, 212, 255, 0.05); }
        .ml-layer { background: rgba(0, 255, 136, 0.05); }
        .api-layer { background: rgba(255, 170, 0, 0.05); }
        .ui-layer { background: rgba(170, 102, 255, 0.05); }

        .arch-connector {
          text-align: center;
        }

        .quick-links-section {
          margin-bottom: 3rem;
        }

        .quick-links-grid {
          display: grid;
          grid-template-columns: repeat(4, 1fr);
          gap: 1rem;
        }

        @media (max-width: 900px) {
          .quick-links-grid {
            grid-template-columns: repeat(2, 1fr);
          }
        }

        .quick-link-wrapper {
          position: relative;
          border-radius: 12px;
        }

        .quick-link {
          position: relative;
          display: flex;
          align-items: center;
          gap: 1rem;
          padding: 1.25rem 1.5rem;
          background: var(--bg-card);
          border: 1px solid var(--border-color);
          border-radius: 12px;
          text-decoration: none;
          color: var(--text-primary);
          transition: all 0.3s ease;
          z-index: 1;
        }

        .quick-link:hover {
          border-color: transparent;
        }

        .quick-link.primary:hover { border-color: var(--accent-primary); }
        .quick-link.secondary:hover { border-color: var(--accent-secondary); }
        .quick-link.warning:hover { border-color: var(--accent-warning); }

        .quick-link span {
          flex: 1;
          font-weight: 500;
        }
      `}</style>
    </div>
  );
}

