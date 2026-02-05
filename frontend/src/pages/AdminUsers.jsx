/**
 * Admin User Management Dashboard
 * Allows admins to view, approve, and manage user accounts
 * Features animated background paths and modern glassmorphism UI
 */
import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import axios from 'axios';
import { useAuth, USER_ROLES } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { BackgroundPaths } from '../components/ui/BackgroundPaths';

const API_BASE = '/api';

// Animated title component
function AnimatedTitle({ text }) {
  const words = text.split(' ');
  
  return (
    <h1 style={{
      fontSize: 'clamp(2rem, 5vw, 4rem)',
      fontWeight: 700,
      marginBottom: '0.5rem',
      letterSpacing: '-0.02em'
    }}>
      {words.map((word, wordIndex) => (
        <span
          key={wordIndex}
          style={{ display: 'inline-block', marginRight: '0.5em' }}
        >
          {word.split('').map((letter, letterIndex) => (
            <motion.span
              key={`${wordIndex}-${letterIndex}`}
              initial={{ y: 50, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              transition={{
                delay: wordIndex * 0.1 + letterIndex * 0.03,
                type: 'spring',
                stiffness: 150,
                damping: 25,
              }}
              style={{
                display: 'inline-block',
                background: 'linear-gradient(135deg, #00d4ff 0%, #00ff88 100%)',
                WebkitBackgroundClip: 'text',
                WebkitTextFillColor: 'transparent',
                backgroundClip: 'text'
              }}
            >
              {letter}
            </motion.span>
          ))}
        </span>
      ))}
    </h1>
  );
}

// Glass card component
function GlassCard({ children, className = '', style = {}, ...props }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5 }}
      style={{
        background: 'rgba(255,255,255,0.03)',
        backdropFilter: 'blur(20px)',
        WebkitBackdropFilter: 'blur(20px)',
        border: '1px solid rgba(255,255,255,0.08)',
        borderRadius: '16px',
        ...style
      }}
      {...props}
    >
      {children}
    </motion.div>
  );
}

export default function AdminUsers() {
  const { user, isAuthenticated } = useAuth();
  const navigate = useNavigate();
  
  const [users, setUsers] = useState([]);
  const [pendingUsers, setPendingUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [activeTab, setActiveTab] = useState('pending');
  const [selectedUser, setSelectedUser] = useState(null);
  const [selectedRole, setSelectedRole] = useState('civilian');
  const [actionLoading, setActionLoading] = useState(false);
  const [notification, setNotification] = useState(null);

  // Check admin access
  useEffect(() => {
    if (isAuthenticated && user?.role !== 'admin') {
      navigate('/');
    }
  }, [isAuthenticated, user, navigate]);

  // Fetch users
  const fetchUsers = useCallback(async () => {
    try {
      setLoading(true);
      const [allUsersRes, pendingRes] = await Promise.all([
        axios.get(`${API_BASE}/auth/users`),
        axios.get(`${API_BASE}/auth/pending-users`)
      ]);
      
      setUsers(allUsersRes.data.users || []);
      setPendingUsers(pendingRes.data.pending_users || []);
      setError(null);
    } catch (err) {
      console.error('Failed to fetch users:', err);
      setError('Failed to load users. Please try again.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchUsers();
  }, [fetchUsers]);

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleApproveUser = async (userId) => {
    try {
      setActionLoading(true);
      const response = await axios.post(`${API_BASE}/auth/approve-user`, {
        user_id: userId,
        new_role: selectedRole
      });
      
      if (response.data.success) {
        showNotification(`User approved as ${USER_ROLES[selectedRole]?.label || selectedRole}`);
        setSelectedUser(null);
        fetchUsers();
      } else {
        showNotification(response.data.error || 'Failed to approve user', 'error');
      }
    } catch (err) {
      showNotification('Failed to approve user', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleRejectUser = async (userId) => {
    if (!confirm('Are you sure you want to reject this user?')) return;
    
    try {
      setActionLoading(true);
      const response = await axios.post(`${API_BASE}/auth/reject-user`, {
        user_id: userId
      });
      
      if (response.data.success) {
        showNotification('User rejected and removed');
        setSelectedUser(null);
        fetchUsers();
      } else {
        showNotification(response.data.error || 'Failed to reject user', 'error');
      }
    } catch (err) {
      showNotification('Failed to reject user', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleDeleteUser = async (userId) => {
    if (!confirm('Are you sure you want to delete this user?')) return;
    
    try {
      setActionLoading(true);
      const response = await axios.delete(`${API_BASE}/auth/user/${userId}`);
      
      if (response.data.success) {
        showNotification('User deleted');
        fetchUsers();
      } else {
        showNotification(response.data.error || 'Failed to delete user', 'error');
      }
    } catch (err) {
      showNotification('Failed to delete user', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateRole = async (userId, newRole) => {
    try {
      setActionLoading(true);
      const response = await axios.post(`${API_BASE}/auth/approve-user`, {
        user_id: userId,
        new_role: newRole
      });
      
      if (response.data.success) {
        showNotification(`Role updated to ${USER_ROLES[newRole]?.label || newRole}`);
        fetchUsers();
      } else {
        showNotification(response.data.error || 'Failed to update role', 'error');
      }
    } catch (err) {
      showNotification('Failed to update role', 'error');
    } finally {
      setActionLoading(false);
    }
  };

  const roleColors = {
    admin: '#ff6b6b',
    network_engineer: '#4ecdc4',
    analyst: '#45b7d1',
    city_official: '#96ceb4',
    operations: '#ffeaa7',
    civilian: '#a29bfe',
    pending: '#fdcb6e'
  };

  return (
    <BackgroundPaths>
      <div className="admin-users-page">
        {/* Notification */}
        <AnimatePresence>
          {notification && (
            <motion.div
              initial={{ opacity: 0, y: -50, x: '-50%' }}
              animate={{ opacity: 1, y: 0, x: '-50%' }}
              exit={{ opacity: 0, y: -50 }}
              className={`admin-notification ${notification.type}`}
            >
              {notification.type === 'success' ? '✓' : '✕'} {notification.message}
            </motion.div>
          )}
        </AnimatePresence>

        <div className="admin-container">
          {/* Header */}
          <motion.header 
            className="admin-header"
            initial={{ opacity: 0, y: -20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6 }}
          >
            <AnimatedTitle text="User Management" />
            <motion.p
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              transition={{ delay: 0.5, duration: 0.5 }}
              style={{ color: 'rgba(255,255,255,0.5)', fontSize: '1.1rem' }}
            >
              Manage user accounts, approvals, and access permissions
            </motion.p>
          </motion.header>

          {/* Stats Cards */}
          <div className="admin-stats">
            {[
              { icon: '⏳', value: pendingUsers.length, label: 'Pending', color: '#fdcb6e' },
              { icon: '👥', value: users.length, label: 'Total Users', color: '#00d4ff' },
              { icon: '✓', value: users.filter(u => u.approved).length, label: 'Approved', color: '#00ff88' }
            ].map((stat, i) => (
              <GlassCard key={i} style={{ padding: '1.5rem' }}>
                <motion.div
                  initial={{ scale: 0 }}
                  animate={{ scale: 1 }}
                  transition={{ delay: 0.2 + i * 0.1, type: 'spring' }}
                  className="stat-content"
                >
                  <span className="stat-icon" style={{ color: stat.color }}>{stat.icon}</span>
                  <div className="stat-info">
                    <span className="stat-value" style={{ color: stat.color }}>{stat.value}</span>
                    <span className="stat-label">{stat.label}</span>
                  </div>
                </motion.div>
              </GlassCard>
            ))}
          </div>

          {/* Tabs */}
          <div className="admin-tabs">
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className={`tab-btn ${activeTab === 'pending' ? 'active' : ''}`}
              onClick={() => setActiveTab('pending')}
            >
              Pending Approval
              {pendingUsers.length > 0 && (
                <span className="tab-badge">{pendingUsers.length}</span>
              )}
            </motion.button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              className={`tab-btn ${activeTab === 'all' ? 'active' : ''}`}
              onClick={() => setActiveTab('all')}
            >
              All Users
            </motion.button>
          </div>

          {/* Content */}
          <GlassCard style={{ padding: '1.5rem', minHeight: '400px' }}>
            {loading ? (
              <div className="admin-loading">
                <motion.div 
                  className="loading-spinner"
                  animate={{ rotate: 360 }}
                  transition={{ duration: 1, repeat: Infinity, ease: 'linear' }}
                />
                <p>Loading users...</p>
              </div>
            ) : error ? (
              <div className="admin-error">
                <p>{error}</p>
                <motion.button 
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={fetchUsers}
                  className="retry-btn"
                >
                  Retry
                </motion.button>
              </div>
            ) : (
              <AnimatePresence mode="wait">
                {activeTab === 'pending' ? (
                  <motion.div
                    key="pending"
                    initial={{ opacity: 0, x: -20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: 20 }}
                  >
                    {pendingUsers.length === 0 ? (
                      <div className="admin-empty">
                        <motion.div 
                          className="empty-icon"
                          animate={{ y: [0, -10, 0] }}
                          transition={{ duration: 2, repeat: Infinity }}
                        >
                          ✨
                        </motion.div>
                        <h3>No Pending Approvals</h3>
                        <p>All user requests have been processed</p>
                      </div>
                    ) : (
                      <div className="users-grid">
                        {pendingUsers.map((pendingUser, index) => (
                          <motion.div
                            key={pendingUser.id}
                            initial={{ opacity: 0, y: 20 }}
                            animate={{ opacity: 1, y: 0 }}
                            transition={{ delay: index * 0.1 }}
                            className="user-card"
                          >
                            <div className="user-avatar" style={{ background: `linear-gradient(135deg, ${roleColors.pending}, #e17055)` }}>
                              {pendingUser.name?.charAt(0)?.toUpperCase() || '?'}
                            </div>
                            <div className="user-info">
                              <h3>{pendingUser.name}</h3>
                              <p className="user-email">{pendingUser.email || 'No email'}</p>
                              <p className="user-date">
                                {new Date(pendingUser.created_at).toLocaleDateString()}
                              </p>
                            </div>
                            <div className="user-actions">
                              <motion.button
                                whileHover={{ scale: 1.05, y: -2 }}
                                whileTap={{ scale: 0.95 }}
                                className="action-btn approve"
                                onClick={() => setSelectedUser(pendingUser)}
                              >
                                Approve
                              </motion.button>
                              <motion.button
                                whileHover={{ scale: 1.05 }}
                                whileTap={{ scale: 0.95 }}
                                className="action-btn reject"
                                onClick={() => handleRejectUser(pendingUser.id)}
                                disabled={actionLoading}
                              >
                                Reject
                              </motion.button>
                            </div>
                          </motion.div>
                        ))}
                      </div>
                    )}
                  </motion.div>
                ) : (
                  <motion.div
                    key="all"
                    initial={{ opacity: 0, x: 20 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -20 }}
                    className="users-table-container"
                  >
                    {users.length === 0 ? (
                      <div className="admin-empty">
                        <p>No registered users yet</p>
                      </div>
                    ) : (
                      <table className="users-table">
                        <thead>
                          <tr>
                            <th>User</th>
                            <th>Email</th>
                            <th>Role</th>
                            <th>Access</th>
                            <th>Status</th>
                            <th>Last Login</th>
                            <th>Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {users.map((u, index) => (
                            <motion.tr
                              key={u.id}
                              initial={{ opacity: 0 }}
                              animate={{ opacity: 1 }}
                              transition={{ delay: index * 0.05 }}
                            >
                              <td>
                                <div className="table-user">
                                  <div 
                                    className="table-avatar"
                                    style={{ background: roleColors[u.role] || '#666' }}
                                  >
                                    {u.name?.charAt(0)?.toUpperCase() || '?'}
                                  </div>
                                  <span>{u.name}</span>
                                </div>
                              </td>
                              <td className="email-cell">{u.email || '-'}</td>
                              <td>
                                <select
                                  value={u.role}
                                  onChange={(e) => handleUpdateRole(u.id, e.target.value)}
                                  className="role-select"
                                  style={{ borderColor: roleColors[u.role] }}
                                  disabled={actionLoading}
                                >
                                  {Object.entries(USER_ROLES).map(([key, value]) => (
                                    <option key={key} value={key}>
                                      {value.label}
                                    </option>
                                  ))}
                                </select>
                              </td>
                              <td>
                                <span className={`access-badge ${u.access_mode}`}>
                                  {u.access_mode === 'both' ? 'Full' :
                                   u.access_mode === 'city' ? 'City' :
                                   u.access_mode === 'sim' ? 'Sim' : 'None'}
                                </span>
                              </td>
                              <td>
                                <span className={`status-badge ${u.approved ? 'approved' : 'pending'}`}>
                                  {u.approved ? 'Active' : 'Pending'}
                                </span>
                              </td>
                              <td className="date-cell">
                                {u.last_login 
                                  ? new Date(u.last_login).toLocaleDateString() 
                                  : 'Never'}
                              </td>
                              <td>
                                <motion.button
                                  whileHover={{ scale: 1.2 }}
                                  whileTap={{ scale: 0.9 }}
                                  className="delete-btn"
                                  onClick={() => handleDeleteUser(u.id)}
                                  disabled={actionLoading}
                                >
                                  🗑️
                                </motion.button>
                              </td>
                            </motion.tr>
                          ))}
                        </tbody>
                      </table>
                    )}
                  </motion.div>
                )}
              </AnimatePresence>
            )}
          </GlassCard>
        </div>

        {/* Approval Modal */}
        <AnimatePresence>
          {selectedUser && (
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              className="modal-overlay"
              onClick={() => setSelectedUser(null)}
            >
              <motion.div
                initial={{ scale: 0.9, opacity: 0, y: 20 }}
                animate={{ scale: 1, opacity: 1, y: 0 }}
                exit={{ scale: 0.9, opacity: 0, y: 20 }}
                className="modal-content"
                onClick={(e) => e.stopPropagation()}
              >
                <h2>Approve User</h2>
                <div className="modal-user-info">
                  <div className="modal-avatar">
                    {selectedUser.name?.charAt(0)?.toUpperCase() || '?'}
                  </div>
                  <div>
                    <h3>{selectedUser.name}</h3>
                    <p>{selectedUser.email || 'No email provided'}</p>
                  </div>
                </div>
                
                <div className="modal-form">
                  <label>Assign Role</label>
                  <select
                    value={selectedRole}
                    onChange={(e) => setSelectedRole(e.target.value)}
                    className="modal-select"
                  >
                    {Object.entries(USER_ROLES)
                      .filter(([key]) => key !== 'pending')
                      .map(([key, value]) => (
                        <option key={key} value={key}>
                          {value.label}
                        </option>
                      ))}
                  </select>
                  
                  <div className="role-details">
                    <p><strong>Default Page:</strong> {USER_ROLES[selectedRole]?.defaultPage}</p>
                    <p><strong>Access Mode:</strong> {USER_ROLES[selectedRole]?.accessMode}</p>
                    <p><strong>Description:</strong> {USER_ROLES[selectedRole]?.description}</p>
                  </div>
                </div>
                
                <div className="modal-actions">
                  <motion.button
                    whileHover={{ scale: 1.02 }}
                    whileTap={{ scale: 0.98 }}
                    className="modal-btn cancel"
                    onClick={() => setSelectedUser(null)}
                  >
                    Cancel
                  </motion.button>
                  <motion.button
                    whileHover={{ scale: 1.02, y: -2 }}
                    whileTap={{ scale: 0.98 }}
                    className="modal-btn approve"
                    onClick={() => handleApproveUser(selectedUser.id)}
                    disabled={actionLoading}
                  >
                    {actionLoading ? 'Approving...' : 'Approve User'}
                  </motion.button>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>

        <style>{`
          .admin-users-page {
            min-height: 100vh;
            padding: 2rem;
            color: #fff;
            font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
          }

          .admin-container {
            max-width: 1400px;
            margin: 0 auto;
          }

          .admin-notification {
            position: fixed;
            top: 20px;
            left: 50%;
            transform: translateX(-50%);
            padding: 1rem 2rem;
            border-radius: 12px;
            z-index: 1000;
            font-weight: 500;
            backdrop-filter: blur(20px);
            border: 1px solid rgba(255,255,255,0.1);
          }

          .admin-notification.success {
            background: rgba(0,255,136,0.15);
            color: #00ff88;
            border-color: rgba(0,255,136,0.3);
          }

          .admin-notification.error {
            background: rgba(239,68,68,0.15);
            color: #ef4444;
            border-color: rgba(239,68,68,0.3);
          }

          .admin-header {
            text-align: center;
            margin-bottom: 3rem;
            padding-top: 1rem;
          }

          .admin-stats {
            display: grid;
            grid-template-columns: repeat(auto-fit, minmax(180px, 1fr));
            gap: 1.5rem;
            margin-bottom: 2rem;
          }

          .stat-content {
            display: flex;
            align-items: center;
            gap: 1rem;
          }

          .stat-icon {
            font-size: 2.5rem;
          }

          .stat-info {
            display: flex;
            flex-direction: column;
          }

          .stat-value {
            font-size: 2rem;
            font-weight: 700;
            line-height: 1;
          }

          .stat-label {
            color: rgba(255,255,255,0.5);
            font-size: 0.875rem;
            margin-top: 0.25rem;
          }

          .admin-tabs {
            display: flex;
            gap: 0.75rem;
            margin-bottom: 1.5rem;
          }

          .tab-btn {
            position: relative;
            padding: 0.875rem 1.5rem;
            background: rgba(255,255,255,0.03);
            border: 1px solid rgba(255,255,255,0.08);
            color: rgba(255,255,255,0.6);
            font-size: 0.95rem;
            font-weight: 500;
            cursor: pointer;
            border-radius: 12px;
            backdrop-filter: blur(10px);
            transition: all 0.3s ease;
          }

          .tab-btn:hover {
            color: #fff;
            background: rgba(255,255,255,0.06);
            border-color: rgba(255,255,255,0.15);
          }

          .tab-btn.active {
            color: #00d4ff;
            background: rgba(0,212,255,0.1);
            border-color: rgba(0,212,255,0.3);
          }

          .tab-badge {
            position: absolute;
            top: -8px;
            right: -8px;
            background: linear-gradient(135deg, #ff6b6b 0%, #ee5a5a 100%);
            color: #fff;
            font-size: 0.7rem;
            padding: 3px 8px;
            border-radius: 999px;
            font-weight: 600;
          }

          .admin-loading, .admin-error, .admin-empty {
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: center;
            padding: 4rem 2rem;
            text-align: center;
          }

          .loading-spinner {
            width: 50px;
            height: 50px;
            border: 3px solid rgba(0,212,255,0.1);
            border-top-color: #00d4ff;
            border-radius: 50%;
            margin-bottom: 1rem;
          }

          .retry-btn {
            margin-top: 1rem;
            padding: 0.75rem 2rem;
            background: linear-gradient(135deg, #00d4ff 0%, #00ff88 100%);
            color: #000;
            border: none;
            border-radius: 8px;
            font-weight: 600;
            cursor: pointer;
          }

          .empty-icon {
            font-size: 4rem;
            margin-bottom: 1rem;
          }

          .admin-empty h3 {
            font-size: 1.5rem;
            margin-bottom: 0.5rem;
            background: linear-gradient(135deg, #00d4ff 0%, #00ff88 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
          }

          .admin-empty p {
            color: rgba(255,255,255,0.4);
          }

          /* Users Grid */
          .users-grid {
            display: grid;
            grid-template-columns: repeat(auto-fill, minmax(280px, 1fr));
            gap: 1.25rem;
          }

          .user-card {
            padding: 1.5rem;
            background: rgba(255,255,255,0.02);
            border: 1px solid rgba(255,255,255,0.06);
            border-radius: 16px;
            transition: all 0.3s ease;
          }

          .user-card:hover {
            background: rgba(255,255,255,0.04);
            border-color: rgba(255,255,255,0.12);
            transform: translateY(-2px);
          }

          .user-avatar {
            width: 56px;
            height: 56px;
            border-radius: 14px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 1.5rem;
            font-weight: 700;
            margin-bottom: 1rem;
            color: #fff;
          }

          .user-info h3 {
            font-size: 1.1rem;
            font-weight: 600;
            margin-bottom: 0.25rem;
          }

          .user-email {
            color: rgba(255,255,255,0.5);
            font-size: 0.85rem;
            margin-bottom: 0.5rem;
          }

          .user-date {
            color: rgba(255,255,255,0.3);
            font-size: 0.75rem;
          }

          .user-actions {
            display: flex;
            gap: 0.75rem;
            margin-top: 1.25rem;
          }

          .action-btn {
            flex: 1;
            padding: 0.65rem;
            border: none;
            border-radius: 10px;
            font-weight: 600;
            font-size: 0.85rem;
            cursor: pointer;
            transition: all 0.2s ease;
          }

          .action-btn.approve {
            background: linear-gradient(135deg, #00ff88 0%, #00d4ff 100%);
            color: #000;
          }

          .action-btn.reject {
            background: rgba(239,68,68,0.1);
            color: #ef4444;
            border: 1px solid rgba(239,68,68,0.2);
          }

          .action-btn.reject:hover {
            background: rgba(239,68,68,0.2);
          }

          .action-btn:disabled {
            opacity: 0.5;
            cursor: not-allowed;
          }

          /* Users Table */
          .users-table-container {
            overflow-x: auto;
          }

          .users-table {
            width: 100%;
            border-collapse: separate;
            border-spacing: 0;
          }

          .users-table th,
          .users-table td {
            padding: 1rem;
            text-align: left;
          }

          .users-table th {
            color: rgba(255,255,255,0.5);
            font-weight: 500;
            font-size: 0.8rem;
            text-transform: uppercase;
            letter-spacing: 0.5px;
            border-bottom: 1px solid rgba(255,255,255,0.06);
          }

          .users-table tr {
            transition: background 0.2s ease;
          }

          .users-table tbody tr:hover {
            background: rgba(255,255,255,0.02);
          }

          .users-table td {
            border-bottom: 1px solid rgba(255,255,255,0.03);
          }

          .table-user {
            display: flex;
            align-items: center;
            gap: 0.75rem;
          }

          .table-avatar {
            width: 36px;
            height: 36px;
            border-radius: 10px;
            display: flex;
            align-items: center;
            justify-content: center;
            font-weight: 600;
            font-size: 0.9rem;
            color: #fff;
          }

          .email-cell, .date-cell {
            color: rgba(255,255,255,0.5);
            font-size: 0.9rem;
          }

          .role-select {
            padding: 0.5rem 0.75rem;
            background: rgba(255,255,255,0.03);
            border: 1px solid;
            border-radius: 8px;
            color: #fff;
            font-size: 0.85rem;
            cursor: pointer;
            transition: all 0.2s ease;
          }

          .role-select:hover {
            background: rgba(255,255,255,0.06);
          }

          .role-select option {
            background: #1a1a2e;
            color: #fff;
          }

          .access-badge, .status-badge {
            display: inline-block;
            padding: 0.35rem 0.75rem;
            border-radius: 6px;
            font-size: 0.75rem;
            font-weight: 600;
          }

          .access-badge.both { background: rgba(0,212,255,0.15); color: #00d4ff; }
          .access-badge.city { background: rgba(0,255,136,0.15); color: #00ff88; }
          .access-badge.sim { background: rgba(168,85,247,0.15); color: #a855f7; }
          .access-badge.none { background: rgba(239,68,68,0.15); color: #ef4444; }

          .status-badge.approved { background: rgba(0,255,136,0.15); color: #00ff88; }
          .status-badge.pending { background: rgba(253,203,110,0.15); color: #fdcb6e; }

          .delete-btn {
            padding: 0.5rem;
            background: transparent;
            border: none;
            cursor: pointer;
            font-size: 1.1rem;
            opacity: 0.5;
            transition: all 0.2s ease;
          }

          .delete-btn:hover {
            opacity: 1;
          }

          /* Modal */
          .modal-overlay {
            position: fixed;
            inset: 0;
            background: rgba(0,0,0,0.8);
            backdrop-filter: blur(8px);
            display: flex;
            align-items: center;
            justify-content: center;
            z-index: 1000;
            padding: 1rem;
          }

          .modal-content {
            background: linear-gradient(135deg, rgba(15,15,25,0.95) 0%, rgba(10,10,15,0.98) 100%);
            border: 1px solid rgba(255,255,255,0.1);
            border-radius: 24px;
            padding: 2rem;
            max-width: 480px;
            width: 100%;
            backdrop-filter: blur(20px);
          }

          .modal-content h2 {
            font-size: 1.5rem;
            font-weight: 700;
            margin-bottom: 1.5rem;
            background: linear-gradient(135deg, #00d4ff 0%, #00ff88 100%);
            -webkit-background-clip: text;
            -webkit-text-fill-color: transparent;
          }

          .modal-user-info {
            display: flex;
            align-items: center;
            gap: 1rem;
            padding: 1.25rem;
            background: rgba(255,255,255,0.03);
            border: 1px solid rgba(255,255,255,0.06);
            border-radius: 16px;
            margin-bottom: 1.5rem;
          }

          .modal-avatar {
            width: 50px;
            height: 50px;
            border-radius: 12px;
            background: linear-gradient(135deg, #fdcb6e 0%, #e17055 100%);
            display: flex;
            align-items: center;
            justify-content: center;
            font-size: 1.25rem;
            font-weight: 700;
          }

          .modal-user-info h3 {
            margin: 0 0 0.25rem;
            font-weight: 600;
          }

          .modal-user-info p {
            margin: 0;
            color: rgba(255,255,255,0.5);
            font-size: 0.875rem;
          }

          .modal-form {
            margin-bottom: 1.5rem;
          }

          .modal-form label {
            display: block;
            margin-bottom: 0.5rem;
            color: rgba(255,255,255,0.6);
            font-size: 0.85rem;
            font-weight: 500;
          }

          .modal-select {
            width: 100%;
            padding: 0.875rem;
            background: rgba(255,255,255,0.03);
            border: 1px solid rgba(255,255,255,0.1);
            border-radius: 12px;
            color: #fff;
            font-size: 1rem;
            cursor: pointer;
            margin-bottom: 1rem;
            transition: all 0.2s ease;
          }

          .modal-select:hover, .modal-select:focus {
            border-color: rgba(0,212,255,0.3);
            outline: none;
          }

          .modal-select option {
            background: #1a1a2e;
          }

          .role-details {
            padding: 1rem;
            background: rgba(0,212,255,0.05);
            border: 1px solid rgba(0,212,255,0.15);
            border-radius: 12px;
            font-size: 0.85rem;
          }

          .role-details p {
            margin: 0.3rem 0;
            color: rgba(255,255,255,0.6);
          }

          .role-details strong {
            color: #00d4ff;
          }

          .modal-actions {
            display: flex;
            gap: 1rem;
          }

          .modal-btn {
            flex: 1;
            padding: 0.875rem;
            border: none;
            border-radius: 12px;
            font-weight: 600;
            font-size: 0.95rem;
            cursor: pointer;
            transition: all 0.2s ease;
          }

          .modal-btn.cancel {
            background: rgba(255,255,255,0.05);
            color: rgba(255,255,255,0.7);
            border: 1px solid rgba(255,255,255,0.1);
          }

          .modal-btn.cancel:hover {
            background: rgba(255,255,255,0.08);
            color: #fff;
          }

          .modal-btn.approve {
            background: linear-gradient(135deg, #00ff88 0%, #00d4ff 100%);
            color: #000;
          }

          .modal-btn:disabled {
            opacity: 0.5;
            cursor: not-allowed;
          }

          @media (max-width: 768px) {
            .admin-users-page {
              padding: 1rem;
            }

            .users-grid {
              grid-template-columns: 1fr;
            }

            .admin-tabs {
              flex-wrap: wrap;
            }

            .tab-btn {
              flex: 1;
              text-align: center;
            }
          }
        `}</style>
      </div>
    </BackgroundPaths>
  );
}
