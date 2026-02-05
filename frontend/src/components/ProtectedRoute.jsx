/**
 * ProtectedRoute - Route protection wrapper with role-based access control
 */
import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

/**
 * ProtectedRoute wrapper component
 * Protects routes based on authentication and role permissions
 * 
 * @param {Object} props
 * @param {React.ReactNode} props.children - The protected component to render
 * @param {string} [props.requiredRole] - Optional specific role required
 * @param {string} [props.requiredMode] - Optional access mode required ('city', 'sim', 'both')
 */
export function ProtectedRoute({ children, requiredRole, requiredMode }) {
  const { isAuthenticated, isLoading, user, canAccessPage, getAccessMode } = useAuth();
  const location = useLocation();

  // Show loading state while checking authentication
  if (isLoading) {
    return (
      <div className="protected-route-loading">
        <div className="loading-spinner"></div>
        <p>Verifying access...</p>
        <style>{`
          .protected-route-loading {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            background: linear-gradient(135deg, #0a0a0f 0%, #1a1a2e 50%, #0f0f1a 100%);
            color: #fff;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          }
          .loading-spinner {
            width: 50px;
            height: 50px;
            border: 3px solid rgba(255, 255, 255, 0.1);
            border-top-color: #00d4ff;
            border-radius: 50%;
            animation: spin 1s linear infinite;
            margin-bottom: 20px;
          }
          @keyframes spin {
            to { transform: rotate(360deg); }
          }
        `}</style>
      </div>
    );
  }

  // Redirect to login if not authenticated
  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  // Check if user is pending approval
  if (user?.role === 'pending') {
    return <Navigate to="/pending-approval" replace />;
  }

  // Check page-level permissions
  if (!canAccessPage(location.pathname)) {
    return (
      <div className="access-denied">
        <div className="access-denied-content">
          <div className="access-denied-icon">🚫</div>
          <h1>Access Denied</h1>
          <p>You don't have permission to access this page.</p>
          <p className="role-info">
            Your role: <strong>{user?.role || 'Unknown'}</strong>
          </p>
          <a href="/" className="back-home-btn">Return to Home</a>
        </div>
        <style>{`
          .access-denied {
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            background: linear-gradient(135deg, #0a0a0f 0%, #1a1a2e 50%, #0f0f1a 100%);
            color: #fff;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          }
          .access-denied-content {
            text-align: center;
            padding: 40px;
            background: rgba(255, 0, 0, 0.05);
            border: 1px solid rgba(255, 0, 0, 0.2);
            border-radius: 16px;
            max-width: 400px;
          }
          .access-denied-icon {
            font-size: 64px;
            margin-bottom: 20px;
          }
          .access-denied h1 {
            font-size: 28px;
            margin-bottom: 10px;
            color: #ff4757;
          }
          .access-denied p {
            color: rgba(255, 255, 255, 0.7);
            margin-bottom: 15px;
          }
          .role-info {
            background: rgba(255, 255, 255, 0.05);
            padding: 10px 20px;
            border-radius: 8px;
            display: inline-block;
          }
          .role-info strong {
            color: #00d4ff;
            text-transform: capitalize;
          }
          .back-home-btn {
            display: inline-block;
            margin-top: 20px;
            padding: 12px 24px;
            background: linear-gradient(135deg, #00d4ff 0%, #0099cc 100%);
            color: #000;
            text-decoration: none;
            border-radius: 8px;
            font-weight: 600;
            transition: all 0.3s ease;
          }
          .back-home-btn:hover {
            transform: translateY(-2px);
            box-shadow: 0 10px 30px rgba(0, 212, 255, 0.3);
          }
        `}</style>
      </div>
    );
  }

  // Check required role if specified
  if (requiredRole && user?.role !== requiredRole && user?.role !== 'admin') {
    return (
      <div className="access-denied">
        <div className="access-denied-content">
          <div className="access-denied-icon">🔒</div>
          <h1>Role Required</h1>
          <p>This page requires the <strong>{requiredRole}</strong> role.</p>
          <p className="role-info">
            Your role: <strong>{user?.role || 'Unknown'}</strong>
          </p>
          <a href="/" className="back-home-btn">Return to Home</a>
        </div>
        <style>{`
          .access-denied {
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 100vh;
            background: linear-gradient(135deg, #0a0a0f 0%, #1a1a2e 50%, #0f0f1a 100%);
            color: #fff;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          }
          .access-denied-content {
            text-align: center;
            padding: 40px;
            background: rgba(255, 165, 0, 0.05);
            border: 1px solid rgba(255, 165, 0, 0.2);
            border-radius: 16px;
            max-width: 400px;
          }
          .access-denied-icon {
            font-size: 64px;
            margin-bottom: 20px;
          }
          .access-denied h1 {
            font-size: 28px;
            margin-bottom: 10px;
            color: #ffa500;
          }
          .access-denied p {
            color: rgba(255, 255, 255, 0.7);
            margin-bottom: 15px;
          }
          .access-denied p strong {
            color: #ffa500;
            text-transform: capitalize;
          }
          .role-info {
            background: rgba(255, 255, 255, 0.05);
            padding: 10px 20px;
            border-radius: 8px;
            display: inline-block;
          }
          .role-info strong {
            color: #00d4ff;
            text-transform: capitalize;
          }
          .back-home-btn {
            display: inline-block;
            margin-top: 20px;
            padding: 12px 24px;
            background: linear-gradient(135deg, #00d4ff 0%, #0099cc 100%);
            color: #000;
            text-decoration: none;
            border-radius: 8px;
            font-weight: 600;
            transition: all 0.3s ease;
          }
          .back-home-btn:hover {
            transform: translateY(-2px);
            box-shadow: 0 10px 30px rgba(0, 212, 255, 0.3);
          }
        `}</style>
      </div>
    );
  }

  // Check access mode if specified
  if (requiredMode) {
    const userMode = getAccessMode();
    const hasAccess = userMode === 'both' || userMode === requiredMode;
    
    if (!hasAccess) {
      return (
        <div className="access-denied">
          <div className="access-denied-content">
            <div className="access-denied-icon">🌐</div>
            <h1>Mode Access Required</h1>
            <p>This page requires <strong>{requiredMode === 'city' ? 'City Live' : 'Simulated'}</strong> access.</p>
            <p className="role-info">
              Your access: <strong>{userMode === 'city' ? 'City Live' : userMode === 'sim' ? 'Simulated' : 'Both'}</strong>
            </p>
            <a href="/" className="back-home-btn">Return to Home</a>
          </div>
          <style>{`
            .access-denied {
              display: flex;
              align-items: center;
              justify-content: center;
              min-height: 100vh;
              background: linear-gradient(135deg, #0a0a0f 0%, #1a1a2e 50%, #0f0f1a 100%);
              color: #fff;
              font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
            }
            .access-denied-content {
              text-align: center;
              padding: 40px;
              background: rgba(0, 212, 255, 0.05);
              border: 1px solid rgba(0, 212, 255, 0.2);
              border-radius: 16px;
              max-width: 400px;
            }
            .access-denied-icon {
              font-size: 64px;
              margin-bottom: 20px;
            }
            .access-denied h1 {
              font-size: 28px;
              margin-bottom: 10px;
              color: #00d4ff;
            }
            .access-denied p {
              color: rgba(255, 255, 255, 0.7);
              margin-bottom: 15px;
            }
            .access-denied p strong {
              color: #00d4ff;
              text-transform: capitalize;
            }
            .role-info {
              background: rgba(255, 255, 255, 0.05);
              padding: 10px 20px;
              border-radius: 8px;
              display: inline-block;
            }
            .role-info strong {
              color: #00d4ff;
              text-transform: capitalize;
            }
            .back-home-btn {
              display: inline-block;
              margin-top: 20px;
              padding: 12px 24px;
              background: linear-gradient(135deg, #00d4ff 0%, #0099cc 100%);
              color: #000;
              text-decoration: none;
              border-radius: 8px;
              font-weight: 600;
              transition: all 0.3s ease;
            }
            .back-home-btn:hover {
              transform: translateY(-2px);
              box-shadow: 0 10px 30px rgba(0, 212, 255, 0.3);
            }
          `}</style>
        </div>
      );
    }
  }

  // User has access - render the protected content
  return children;
}

/**
 * PendingApprovalPage - Page shown to users awaiting admin approval
 */
export function PendingApprovalPage() {
  const { user, logout } = useAuth();

  return (
    <div className="pending-approval">
      <div className="pending-content">
        <div className="pending-icon">⏳</div>
        <h1>Account Pending Approval</h1>
        <p>Your account has been registered and is awaiting administrator approval.</p>
        
        {user && (
          <div className="user-info">
            <p><strong>Name:</strong> {user.name}</p>
            {user.email && <p><strong>Email:</strong> {user.email}</p>}
            <p><strong>Registered:</strong> {new Date(user.created_at || Date.now()).toLocaleDateString()}</p>
          </div>
        )}
        
        <p className="info-text">
          You will be notified when your account has been approved and assigned a role.
          Please check back later or contact an administrator.
        </p>
        
        <button onClick={logout} className="logout-btn">
          Sign Out
        </button>
      </div>
      
      <style>{`
        .pending-approval {
          display: flex;
          align-items: center;
          justify-content: center;
          min-height: 100vh;
          background: linear-gradient(135deg, #0a0a0f 0%, #1a1a2e 50%, #0f0f1a 100%);
          color: #fff;
          font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          padding: 20px;
        }
        .pending-content {
          text-align: center;
          padding: 50px;
          background: rgba(255, 215, 0, 0.03);
          border: 1px solid rgba(255, 215, 0, 0.15);
          border-radius: 20px;
          max-width: 500px;
          backdrop-filter: blur(10px);
        }
        .pending-icon {
          font-size: 80px;
          margin-bottom: 20px;
          animation: pulse 2s ease-in-out infinite;
        }
        @keyframes pulse {
          0%, 100% { transform: scale(1); }
          50% { transform: scale(1.1); }
        }
        .pending-content h1 {
          font-size: 32px;
          margin-bottom: 15px;
          background: linear-gradient(135deg, #ffd700 0%, #ffaa00 100%);
          -webkit-background-clip: text;
          -webkit-text-fill-color: transparent;
          background-clip: text;
        }
        .pending-content > p {
          color: rgba(255, 255, 255, 0.7);
          line-height: 1.6;
          margin-bottom: 20px;
        }
        .user-info {
          background: rgba(255, 255, 255, 0.05);
          padding: 20px;
          border-radius: 12px;
          margin: 25px 0;
          text-align: left;
        }
        .user-info p {
          margin: 10px 0;
          color: rgba(255, 255, 255, 0.8);
        }
        .user-info strong {
          color: #ffd700;
          margin-right: 10px;
        }
        .info-text {
          font-size: 14px;
          color: rgba(255, 255, 255, 0.5);
          font-style: italic;
        }
        .logout-btn {
          margin-top: 30px;
          padding: 12px 30px;
          background: rgba(255, 255, 255, 0.1);
          border: 1px solid rgba(255, 255, 255, 0.2);
          color: #fff;
          border-radius: 8px;
          cursor: pointer;
          font-size: 16px;
          transition: all 0.3s ease;
        }
        .logout-btn:hover {
          background: rgba(255, 255, 255, 0.15);
          border-color: rgba(255, 255, 255, 0.3);
          transform: translateY(-2px);
        }
      `}</style>
    </div>
  );
}

export default ProtectedRoute;
