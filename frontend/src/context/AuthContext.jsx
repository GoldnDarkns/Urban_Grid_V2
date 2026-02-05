import { createContext, useContext, useState, useEffect, useCallback } from 'react';
import axios from 'axios';

const API_BASE = '/api';

// User roles and their default landing pages
export const USER_ROLES = {
  admin: {
    label: 'Administrator',
    defaultPage: '/',
    accessMode: 'both',
    description: 'Full access to all features'
  },
  network_engineer: {
    label: 'Network Engineer',
    defaultPage: '/admin/data',
    accessMode: 'sim',
    description: 'Database management and queries'
  },
  analyst: {
    label: 'Data Analyst',
    defaultPage: '/analytics',
    accessMode: 'both',
    description: 'Analytics, models, and insights'
  },
  city_official: {
    label: 'City Official',
    defaultPage: '/',
    accessMode: 'city',
    description: 'City Live monitoring and reports'
  },
  operations: {
    label: 'Operations Manager',
    defaultPage: '/incidents',
    accessMode: 'city',
    description: 'Scenarios, incidents, and operations'
  },
  civilian: {
    label: 'Public User',
    defaultPage: '/ai-recommendations',
    accessMode: 'city',
    description: 'AI chat and recommendations only'
  },
  pending: {
    label: 'Pending Approval',
    defaultPage: '/pending-approval',
    accessMode: 'none',
    description: 'Awaiting admin approval'
  }
};

// Pages accessible by each role
export const ROLE_PERMISSIONS = {
  admin: ['*'], // All pages
  network_engineer: [
    '/', '/guide', '/data', '/admin/data', '/admin/queries', 
    '/analytics', '/advanced-analytics', '/comparison'
  ],
  analyst: [
    '/', '/guide', '/data', '/analytics', '/advanced-analytics', 
    '/insights', '/comparison', '/visualizations', '/citymap'
  ],
  city_official: [
    '/', '/guide', '/data', '/analytics', '/advanced-analytics',
    '/ai-recommendations', '/insights', '/cost', '/live-stream',
    '/comparison', '/citymap', '/visualizations', '/incidents',
    '/scenario-console', '/scenario-bank', '/reports'
  ],
  operations: [
    '/', '/guide', '/incidents', '/scenario-console', '/scenario-bank',
    '/reports', '/cost', '/live-stream', '/citymap'
  ],
  civilian: [
    '/', '/guide', '/ai-recommendations'
  ],
  pending: [
    '/pending-approval'
  ]
};

const AuthContext = createContext(null);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [authError, setAuthError] = useState(null);

  // Check for existing session on mount
  useEffect(() => {
    const checkAuth = async () => {
      try {
        const storedUser = sessionStorage.getItem('ugms_user');
        if (storedUser) {
          const userData = JSON.parse(storedUser);
          setUser(userData);
          setIsAuthenticated(true);
        }
      } catch (error) {
        console.error('Auth check error:', error);
      } finally {
        setIsLoading(false);
      }
    };
    checkAuth();
  }, []);

  // Register a new face
  const registerFace = useCallback(async (name, faceDescriptor, email = '') => {
    try {
      setAuthError(null);
      const response = await axios.post(`${API_BASE}/auth/register-face`, {
        name,
        email,
        face_descriptor: Array.from(faceDescriptor),
        role: 'pending' // New users start as pending
      });
      
      if (response.data.success) {
        const userData = response.data.user;
        // Don't auto-login pending users
        if (userData.role !== 'pending') {
          setUser(userData);
          setIsAuthenticated(true);
          sessionStorage.setItem('ugms_user', JSON.stringify(userData));
        }
        return { success: true, user: userData, isPending: userData.role === 'pending' };
      }
      return { success: false, error: response.data.error || 'Registration failed' };
    } catch (error) {
      const errorMsg = error.response?.data?.detail || 'Registration failed';
      setAuthError(errorMsg);
      return { success: false, error: errorMsg };
    }
  }, []);

  // Verify face and login
  const verifyFace = useCallback(async (faceDescriptor) => {
    try {
      setAuthError(null);
      const response = await axios.post(`${API_BASE}/auth/verify-face`, {
        face_descriptor: Array.from(faceDescriptor)
      });
      
      if (response.data.success && response.data.user) {
        const userData = response.data.user;
        
        // Check if user is pending approval
        if (userData.role === 'pending') {
          return { 
            success: false, 
            isPending: true, 
            error: 'Your account is pending admin approval',
            user: userData
          };
        }
        
        // Update last login
        await axios.post(`${API_BASE}/auth/update-login`, { user_id: userData.id });
        
        setUser(userData);
        setIsAuthenticated(true);
        sessionStorage.setItem('ugms_user', JSON.stringify(userData));
        
        return { success: true, user: userData };
      }
      return { success: false, error: 'Face not recognized' };
    } catch (error) {
      const errorMsg = error.response?.data?.detail || 'Verification failed';
      setAuthError(errorMsg);
      return { success: false, error: errorMsg };
    }
  }, []);

  // Manual login (fallback)
  const manualLogin = useCallback(async (email, password) => {
    try {
      setAuthError(null);
      const response = await axios.post(`${API_BASE}/auth/manual-login`, {
        email,
        password
      });
      
      if (response.data.success && response.data.user) {
        const userData = response.data.user;
        setUser(userData);
        setIsAuthenticated(true);
        sessionStorage.setItem('ugms_user', JSON.stringify(userData));
        return { success: true, user: userData };
      }
      return { success: false, error: 'Invalid credentials' };
    } catch (error) {
      const errorMsg = error.response?.data?.detail || 'Login failed';
      setAuthError(errorMsg);
      return { success: false, error: errorMsg };
    }
  }, []);

  // Logout
  const logout = useCallback(() => {
    setUser(null);
    setIsAuthenticated(false);
    sessionStorage.removeItem('ugms_user');
  }, []);

  // Check if user can access a page
  const canAccessPage = useCallback((path) => {
    if (!user || !user.role) return false;
    
    const permissions = ROLE_PERMISSIONS[user.role] || [];
    
    // Admin has access to everything
    if (permissions.includes('*')) return true;
    
    // Check exact match or prefix match
    return permissions.some(p => path === p || path.startsWith(p + '/'));
  }, [user]);

  // Get user's default landing page
  const getDefaultPage = useCallback(() => {
    if (!user || !user.role) return '/login';
    return USER_ROLES[user.role]?.defaultPage || '/';
  }, [user]);

  // Get user's access mode
  const getAccessMode = useCallback(() => {
    if (!user || !user.role) return 'city';
    return USER_ROLES[user.role]?.accessMode || 'city';
  }, [user]);

  const value = {
    user,
    isAuthenticated,
    isLoading,
    authError,
    registerFace,
    verifyFace,
    manualLogin,
    logout,
    canAccessPage,
    getDefaultPage,
    getAccessMode,
    USER_ROLES,
    ROLE_PERMISSIONS
  };

  return (
    <AuthContext.Provider value={value}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
}

export default AuthContext;
