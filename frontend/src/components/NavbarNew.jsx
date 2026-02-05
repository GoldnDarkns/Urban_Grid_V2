import { useState } from 'react';
import { useLocation } from 'react-router-dom';
import { 
  Home, Database, BarChart3, Brain, Users,
  Activity, Zap, Box, FileText, Eye, GitCompare, Map, BookOpen, ClipboardList,
  DollarSign, Radio, MessageSquare, ListChecks, Settings, Network
} from 'lucide-react';
import { Menu, MenuItem, MenuLink, MenuSection, MenuDivider, DirectLink } from './ui/NavbarMenu';
import CitySelector from './CitySelector';
import ModeSwitcher from './ModeSwitcher';
import { useAppMode } from '../utils/useAppMode';

export default function NavbarNew() {
  const { mode } = useAppMode();
  const location = useLocation();
  const [active, setActive] = useState(null);

  const isActivePath = (path) => location.pathname === path;
  const isActiveGroup = (paths) => paths.some(p => location.pathname === p);

  return (
    <nav className="navbar-new">
      {/* Brand */}
      <div className="navbar-brand">
        <div className="brand-icon-wrap">
          <Brain className="brand-icon" />
          <div className="brand-glow"></div>
        </div>
        <span className="brand-text">
          <span className="text-gradient brand-title">URBAN GRID</span>
          <span className="brand-subtitle">MANAGEMENT SYSTEM</span>
        </span>
      </div>

      {/* Mode Switcher */}
      <div className="navbar-mode">
        <ModeSwitcher />
      </div>

      {/* Main Navigation Menu */}
      <Menu setActive={setActive} className="navbar-menu">
        {/* Home - Direct Link */}
        <DirectLink 
          to="/" 
          icon={Home} 
          label="Home" 
          isActive={isActivePath('/')}
        />

        {/* Data & Overview Dropdown */}
        <MenuItem 
          setActive={setActive} 
          active={active} 
          item="Overview"
          icon={BookOpen}
        >
          <MenuSection title="Getting Started">
            <MenuLink 
              to="/guide" 
              icon={BookOpen} 
              isActive={isActivePath('/guide')}
              description="System documentation & guide"
            >
              Guide
            </MenuLink>
            <MenuLink 
              to="/data" 
              icon={Database} 
              isActive={isActivePath('/data')}
              description="MongoDB collections explorer"
            >
              Data Explorer
            </MenuLink>
          </MenuSection>
        </MenuItem>

        {/* Analytics Dropdown */}
        <MenuItem 
          setActive={setActive} 
          active={active} 
          item="Analytics"
          icon={BarChart3}
        >
          <div className="analytics-grid">
            <MenuSection title="Analysis">
              <MenuLink 
                to="/analytics" 
                icon={BarChart3} 
                isActive={isActivePath('/analytics')}
                description="Demand, AQI, correlations"
              >
                Analytics
              </MenuLink>
              <MenuLink 
                to="/insights" 
                icon={Zap} 
                isActive={isActivePath('/insights')}
                description="Forecasts & anomalies"
              >
                Insights
              </MenuLink>
            </MenuSection>
            <MenuSection title="AI & Streaming">
              <MenuLink 
                to="/ai-recommendations" 
                icon={Brain} 
                isActive={isActivePath('/ai-recommendations')}
                description="AI-powered recommendations"
              >
                AI Recommendations
              </MenuLink>
              {mode === 'city' && (
                <>
                  <MenuLink 
                    to="/cost" 
                    icon={DollarSign} 
                    isActive={isActivePath('/cost')}
                    description="Energy & CO₂ estimates"
                  >
                    Cost Analysis
                  </MenuLink>
                  <MenuLink 
                    to="/live-stream" 
                    icon={Radio} 
                    isActive={isActivePath('/live-stream')}
                    description="Kafka → MongoDB live"
                  >
                    Live Stream
                  </MenuLink>
                </>
              )}
            </MenuSection>
          </div>

          <style>{`
            .analytics-grid {
              display: grid;
              grid-template-columns: repeat(2, 1fr);
              gap: 1rem;
              min-width: 380px;
            }
          `}</style>
        </MenuItem>

        {/* Models Dropdown */}
        <MenuItem 
          setActive={setActive} 
          active={active} 
          item="Models"
          icon={GitCompare}
        >
          <MenuSection title="ML Models & Comparison">
            <MenuLink 
              to="/advanced-analytics" 
              icon={Brain} 
              isActive={isActivePath('/advanced-analytics')}
              description="ML models, KG & queries"
            >
              Advanced Analytics
            </MenuLink>
            <MenuLink 
              to="/comparison" 
              icon={GitCompare} 
              isActive={isActivePath('/comparison')}
              description="TFT vs LSTM vs ARIMA"
            >
              Compare Models
            </MenuLink>
          </MenuSection>
          <MenuDivider />
          <div className="model-info">
            <span className="model-info-label">Active Models</span>
            <div className="model-tags">
              <span className="model-tag tft">TFT</span>
              <span className="model-tag lstm">LSTM</span>
              <span className="model-tag ae">Autoencoder</span>
              <span className="model-tag gnn">GNN</span>
              <span className="model-tag arima">ARIMA</span>
            </div>
          </div>

          <style>{`
            .model-info {
              padding: 0.75rem 1rem;
            }
            .model-info-label {
              font-size: 0.6rem;
              color: var(--text-muted, #64748b);
              text-transform: uppercase;
              letter-spacing: 0.1em;
              display: block;
              margin-bottom: 0.5rem;
            }
            .model-tags {
              display: flex;
              flex-wrap: wrap;
              gap: 0.35rem;
            }
            .model-tag {
              font-size: 0.6rem;
              padding: 0.25rem 0.5rem;
              border-radius: 4px;
              font-weight: 600;
              letter-spacing: 0.05em;
            }
            .model-tag.tft { background: rgba(0, 255, 136, 0.2); color: #00ff88; }
            .model-tag.lstm { background: rgba(0, 212, 255, 0.2); color: #00d4ff; }
            .model-tag.ae { background: rgba(255, 170, 0, 0.2); color: #ffaa00; }
            .model-tag.gnn { background: rgba(170, 102, 255, 0.2); color: #aa66ff; }
            .model-tag.arima { background: rgba(255, 100, 150, 0.2); color: #ff6496; }
          `}</style>
        </MenuItem>

        {/* Visualizations Dropdown */}
        <MenuItem 
          setActive={setActive} 
          active={active} 
          item="Visualizations"
          icon={Eye}
        >
          <MenuSection title="Maps & Charts">
            <MenuLink 
              to="/citymap" 
              icon={Map} 
              isActive={isActivePath('/citymap')}
              description="2D zone grid map"
            >
              {mode === 'city' ? 'City Map' : '2D Grid'}
            </MenuLink>
            {mode === 'sim' && (
              <MenuLink 
                to="/simulation3d" 
                icon={Box} 
                isActive={isActivePath('/simulation3d')}
                description="3D simulation view"
              >
                3D Simulation
              </MenuLink>
            )}
            <MenuLink 
              to="/visualizations" 
              icon={Eye} 
              isActive={isActivePath('/visualizations')}
              description="Heatmaps & comparisons"
            >
              Heatmaps
            </MenuLink>
          </MenuSection>
        </MenuItem>

        {/* Operations Dropdown */}
        <MenuItem 
          setActive={setActive} 
          active={active} 
          item="Operations"
          icon={Settings}
        >
          <div className="operations-grid">
            <MenuSection title="Scenarios & Incidents">
              {mode === 'city' && (
                <>
                  <MenuLink 
                    to="/scenario-console" 
                    icon={MessageSquare} 
                    isActive={isActivePath('/scenario-console')}
                    description="AI scenario simulation"
                  >
                    Scenario Console
                  </MenuLink>
                  <MenuLink 
                    to="/scenario-bank" 
                    icon={ListChecks} 
                    isActive={isActivePath('/scenario-bank')}
                    description="Curated scenarios"
                  >
                    Scenario Bank
                  </MenuLink>
                </>
              )}
              <MenuLink 
                to="/incidents" 
                icon={ClipboardList} 
                isActive={isActivePath('/incidents')}
                description={mode === 'city' ? 'City 311 requests' : 'Simulated incidents'}
              >
                Incidents
              </MenuLink>
            </MenuSection>
            <MenuSection title="Reports & Admin">
              <MenuLink 
                to="/reports" 
                icon={FileText} 
                isActive={isActivePath('/reports')}
                description="Generate & export"
              >
                Reports
              </MenuLink>
              {mode === 'sim' && (
                <>
                  <MenuLink 
                    to="/admin/data" 
                    icon={Database} 
                    isActive={isActivePath('/admin/data')}
                    description="MongoDB data editor"
                  >
                    Data Editor
                  </MenuLink>
                  <MenuLink 
                    to="/admin/queries" 
                    icon={FileText} 
                    isActive={isActivePath('/admin/queries')}
                    description="Manage saved queries"
                  >
                    Manage Queries
                  </MenuLink>
                  <MenuLink 
                    to="/admin/users" 
                    icon={Users} 
                    isActive={isActivePath('/admin/users')}
                    description="Manage user accounts"
                  >
                    User Management
                  </MenuLink>
                </>
              )}
            </MenuSection>
          </div>

          <style>{`
            .operations-grid {
              display: grid;
              grid-template-columns: repeat(2, minmax(180px, 1fr));
              gap: 1rem;
              width: max-content;
              max-width: calc(100vw - 60px);
            }
            
            @media (max-width: 768px) {
              .operations-grid {
                grid-template-columns: 1fr;
              }
            }
          `}</style>
        </MenuItem>
      </Menu>

      {/* Divider */}
      <div className="navbar-divider" />

      {/* City Selector (City mode only) */}
      {mode === 'city' && (
        <div className="navbar-context">
          <span className="navbar-context-label">Active City</span>
          <div className="navbar-city">
            <CitySelector 
              onProcessingComplete={(data) => {
                if (data?.city_id && typeof sessionStorage !== 'undefined') {
                  sessionStorage.setItem('city_selected', data.city_id);
                }
              }} 
            />
            <button 
              type="button" 
              className="navbar-change-city" 
              title="Choose a different city" 
              onClick={() => window.dispatchEvent(new CustomEvent('ugms-open-city-selector'))}
            >
              Change city
            </button>
          </div>
        </div>
      )}

      {/* Status Indicator */}
      <div className="navbar-status">
        <div className="status-dot"></div>
        <span className="status-text">ONLINE</span>
      </div>

      <style>{`
        .navbar-new {
          background: rgba(5, 10, 20, 0.98);
          backdrop-filter: blur(30px);
          border-bottom: 1px solid rgba(0, 212, 255, 0.15);
          padding: 0.5rem 1.5rem;
          display: flex;
          align-items: center;
          gap: 1.25rem;
          position: sticky;
          top: 0;
          z-index: 100;
          width: 100%;
          box-sizing: border-box;
          min-height: 60px;
          box-shadow: 0 2px 20px rgba(0, 0, 0, 0.3);
        }

        .navbar-new::before {
          content: '';
          position: absolute;
          bottom: 0;
          left: 0;
          right: 0;
          height: 1px;
          background: linear-gradient(90deg, 
            transparent, 
            rgba(0, 212, 255, 0.5) 20%, 
            rgba(0, 255, 136, 0.5) 50%, 
            rgba(0, 212, 255, 0.5) 80%, 
            transparent
          );
        }

        .navbar-brand {
          display: flex;
          align-items: center;
          gap: 0.75rem;
          flex-shrink: 0;
        }

        .brand-icon-wrap {
          position: relative;
          width: 40px;
          height: 40px;
          display: flex;
          align-items: center;
          justify-content: center;
        }

        .brand-icon {
          color: var(--accent-primary, #00ff88);
          width: 28px;
          height: 28px;
          position: relative;
          z-index: 1;
          filter: drop-shadow(0 0 10px var(--accent-primary, #00ff88));
        }

        .brand-glow {
          position: absolute;
          inset: 0;
          background: radial-gradient(circle, rgba(0, 255, 136, 0.3) 0%, transparent 70%);
          animation: pulse-glow 2s ease-in-out infinite;
        }

        .brand-text {
          display: flex;
          flex-direction: column;
          line-height: 1.1;
        }

        .brand-title {
          font-family: var(--font-display, system-ui);
          font-size: 1rem;
          font-weight: 700;
          letter-spacing: 0.15em;
        }

        .brand-subtitle {
          font-family: var(--font-display, system-ui);
          font-size: 0.5rem;
          color: var(--accent-secondary, #00d4ff);
          letter-spacing: 0.25em;
          opacity: 0.8;
        }

        .navbar-mode {
          flex-shrink: 0;
        }

        .navbar-menu {
          flex: 1;
          justify-content: center;
        }

        .navbar-divider {
          width: 1px;
          height: 32px;
          background: linear-gradient(180deg, transparent, rgba(0, 212, 255, 0.4), transparent);
          flex-shrink: 0;
        }

        .navbar-context {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 2px;
          flex-shrink: 0;
        }

        .navbar-context-label {
          font-family: var(--font-display, system-ui);
          font-size: 0.5rem;
          color: var(--accent-secondary, #00d4ff);
          letter-spacing: 0.15em;
          text-transform: uppercase;
          opacity: 0.8;
        }

        .navbar-city {
          display: flex;
          flex-direction: column;
          align-items: flex-end;
          gap: 2px;
        }

        .navbar-change-city {
          font-size: 0.55rem;
          color: var(--accent-secondary, #00d4ff);
          opacity: 0.8;
          text-decoration: none;
          background: none;
          border: none;
          cursor: pointer;
          padding: 0;
        }

        .navbar-change-city:hover {
          color: var(--accent-primary, #00ff88);
          text-decoration: underline;
        }

        .navbar-status {
          display: flex;
          align-items: center;
          gap: 0.5rem;
          flex-shrink: 0;
        }

        .status-dot {
          width: 8px;
          height: 8px;
          background: var(--accent-primary, #00ff88);
          border-radius: 50%;
          box-shadow: 0 0 10px var(--accent-primary, #00ff88);
          animation: pulse-glow 2s ease-in-out infinite;
        }

        .status-text {
          font-family: var(--font-display, system-ui);
          font-size: 0.6rem;
          color: var(--accent-primary, #00ff88);
          letter-spacing: 0.12em;
          text-transform: uppercase;
        }

        @keyframes pulse-glow {
          0%, 100% { opacity: 0.6; transform: scale(1); }
          50% { opacity: 1; transform: scale(1.1); }
        }

        /* Responsive */
        @media (max-width: 1200px) {
          .navbar-new {
            padding: 0.5rem 1rem;
            gap: 1rem;
          }
          .brand-text {
            display: none;
          }
          .status-text {
            display: none;
          }
          .navbar-context-label {
            display: none;
          }
        }

        @media (max-width: 900px) {
          .navbar-menu {
            flex: 0;
          }
        }
      `}</style>
    </nav>
  );
}
