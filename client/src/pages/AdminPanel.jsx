import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { 
  Users, 
  Settings, 
  ShieldCheck, 
  BarChart3, 
  Calendar, 
  UserCog, 
  Activity,
  CheckSquare
} from 'lucide-react';

const AdminPanel = () => {
  const { token, user: currentUser } = useAuth();
  
  const [analytics, setAnalytics] = useState(null);
  const [users, setUsers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('analytics'); // 'analytics' or 'users'

  const fetchAdminData = async () => {
    try {
      // Fetch analytics
      const analyticsRes = await fetch('/api/admin/analytics', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const analyticsData = await analyticsRes.json();
      if (analyticsData.success) {
        setAnalytics(analyticsData.data);
      }

      // Fetch users
      const usersRes = await fetch('/api/admin/users', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const usersData = await usersRes.json();
      if (usersData.success) {
        setUsers(usersData.users);
      }
    } catch (err) {
      console.error('Failed to load admin stats:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchAdminData();
  }, []);

  const handleUpdateRole = async (userId, newRole) => {
    if (userId === currentUser.id) {
      alert('You cannot change your own administrator privileges.');
      return;
    }
    
    try {
      const response = await fetch(`/api/admin/users/${userId}/role`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ role: newRole })
      });
      const data = await response.json();
      if (data.success) {
        alert(data.message);
        // Refresh local list
        setUsers(prev => prev.map(u => u._id === userId ? { ...u, role: newRole } : u));
        fetchAdminData(); // Refresh analytics counts
      } else {
        alert(data.message || 'Failed to update user role.');
      }
    } catch (err) {
      alert('Server error changing permissions.');
    }
  };

  if (loading) {
    return (
      <div style={{ display: 'flex', minHeight: '50vh', alignItems: 'center', justifyContent: 'center' }}>
        <h2 style={{ fontFamily: 'var(--font-headings)' }}>Fetching Administrator Panel...</h2>
      </div>
    );
  }

  return (
    <div style={{ animation: 'fadeIn 0.4s ease-in-out' }}>
      {/* Header */}
      <div className="content-header">
        <div className="header-title">
          <h1>System Control Centre</h1>
          <p>Supervise user permission roles, track analytics ratios, and monitor campus engagements.</p>
        </div>
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: '16px', borderBottom: '1px solid var(--color-overlay)', paddingBottom: '16px', marginBottom: '32px' }}>
        <button
          onClick={() => setActiveTab('analytics')}
          style={{
            padding: '10px 20px',
            borderRadius: '8px',
            border: 'none',
            backgroundColor: activeTab === 'analytics' ? 'var(--color-primary)' : 'transparent',
            color: activeTab === 'analytics' ? '#FFFFFF' : 'var(--color-text-muted)',
            fontWeight: '600',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <BarChart3 size={16} /> Analytics & Metrics
        </button>
        <button
          onClick={() => setActiveTab('users')}
          style={{
            padding: '10px 20px',
            borderRadius: '8px',
            border: 'none',
            backgroundColor: activeTab === 'users' ? 'var(--color-primary)' : 'transparent',
            color: activeTab === 'users' ? '#FFFFFF' : 'var(--color-text-muted)',
            fontWeight: '600',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            gap: '8px'
          }}
        >
          <UserCog size={16} /> User Roles & Access
        </button>
      </div>

      {/* Panel Views */}
      {activeTab === 'analytics' && analytics && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: '32px' }}>
          
          {/* Quick Stats Grid */}
          <div className="grid-stats" style={{ marginBottom: 0 }}>
            <div className="stat-card glass" style={{ borderLeft: '4px solid var(--color-accent)' }}>
              <div className="stat-icon" style={{ backgroundColor: 'rgba(0,180,216,0.1)', color: 'var(--color-accent)' }}>
                <Users size={22} />
              </div>
              <div className="stat-details">
                <h3>{analytics.totalUsers}</h3>
                <p>System Users</p>
              </div>
            </div>

            <div className="stat-card glass" style={{ borderLeft: '4px solid var(--color-success)' }}>
              <div className="stat-icon" style={{ backgroundColor: 'rgba(46,204,113,0.1)', color: 'var(--color-success)' }}>
                <Activity size={22} />
              </div>
              <div className="stat-details">
                <h3>{analytics.totalRegistrations}</h3>
                <p>Total Bookings</p>
              </div>
            </div>

            <div className="stat-card glass" style={{ borderLeft: '4px solid var(--color-warning)' }}>
              <div className="stat-icon" style={{ backgroundColor: 'rgba(241,196,15,0.1)', color: 'var(--color-warning)' }}>
                <CheckSquare size={22} />
              </div>
              <div className="stat-details">
                <h3>{analytics.attendanceRate}%</h3>
                <p>Check-In Rate</p>
              </div>
            </div>

            <div className="stat-card glass" style={{ borderLeft: '4px solid var(--color-primary)' }}>
              <div className="stat-icon" style={{ backgroundColor: 'rgba(13,27,42,0.1)', color: 'var(--color-primary)' }}>
                <Calendar size={22} />
              </div>
              <div className="stat-details">
                <h3>{analytics.totalEvents}</h3>
                <p>Events Launched</p>
              </div>
            </div>
          </div>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(360px, 1fr))', gap: '32px' }}>
            
            {/* Popular Events with Progress Bar */}
            <div className="glass panel" style={{ margin: 0 }}>
              <h3 style={{ fontSize: '16px', marginBottom: '20px' }}>Top Performing Events</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
                {analytics.popularEvents.map(evt => {
                  const regCount = evt.registeredUsers?.length || 0;
                  const cap = evt.capacity || 1;
                  const pct = Math.min(100, Math.round((regCount / cap) * 100));
                  return (
                    <div key={evt._id}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '13px', marginBottom: '6px' }}>
                        <span style={{ fontWeight: '600' }}>{evt.title}</span>
                        <span style={{ color: 'var(--color-text-muted)' }}>{regCount} / {cap} booked</span>
                      </div>
                      <div style={{ width: '100%', height: '8px', backgroundColor: 'var(--color-bg)', borderRadius: '4px', overflow: 'hidden' }}>
                        <div style={{ width: `${pct}%`, height: '100%', backgroundColor: 'var(--color-accent)', borderRadius: '4px', transition: 'width 0.5s ease-in-out' }}></div>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Department stats */}
            <div className="glass panel" style={{ margin: 0 }}>
              <h3 style={{ fontSize: '16px', marginBottom: '20px' }}>Department Participation</h3>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
                {analytics.deptStats.map((dept, idx) => (
                  <div key={idx} style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    padding: '12px 16px',
                    borderRadius: '8px',
                    backgroundColor: 'var(--color-bg)',
                    border: '1px solid var(--color-overlay)'
                  }}>
                    <strong style={{ fontSize: '14px' }}>{dept._id || 'General'}</strong>
                    <span className="badge badge-info" style={{ fontWeight: '700' }}>{dept.count} Members</span>
                  </div>
                ))}
              </div>
            </div>

          </div>
        </div>
      )}

      {activeTab === 'users' && (
        <div className="glass panel" style={{ margin: 0 }}>
          <h3 style={{ fontSize: '16px', marginBottom: '20px' }}>Manage User System Access</h3>

          <div style={{ overflowX: 'auto' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', textAlign: 'left', fontSize: '14px' }}>
              <thead>
                <tr style={{ borderBottom: '1px solid var(--color-overlay)', color: 'var(--color-text-muted)' }}>
                  <th style={{ padding: '12px 8px' }}>User Name</th>
                  <th style={{ padding: '12px 8px' }}>Email Address</th>
                  <th style={{ padding: '12px 8px' }}>Department</th>
                  <th style={{ padding: '12px 8px' }}>College ID</th>
                  <th style={{ padding: '12px 8px' }}>Current Access Role</th>
                  <th style={{ padding: '12px 8px' }}>Action Permissions</th>
                </tr>
              </thead>
              <tbody>
                {users.map(u => (
                  <tr key={u._id} style={{ borderBottom: '1px solid var(--color-bg)' }}>
                    <td style={{ padding: '14px 8px', fontWeight: '600' }}>{u.name}</td>
                    <td style={{ padding: '14px 8px' }}>{u.email}</td>
                    <td style={{ padding: '14px 8px' }}>{u.department}</td>
                    <td style={{ padding: '14px 8px' }}>{u.collegeId}</td>
                    <td style={{ padding: '14px 8px' }}>
                      <span className={`badge ${
                        u.role === 'admin' 
                          ? 'badge-danger' 
                          : u.role === 'organizer' 
                            ? 'badge-success' 
                            : 'badge-info'
                      }`}>
                        {u.role}
                      </span>
                    </td>
                    <td style={{ padding: '14px 8px' }}>
                      <select
                        value={u.role}
                        onChange={(e) => handleUpdateRole(u._id, e.target.value)}
                        disabled={u._id === currentUser.id}
                        className="form-input"
                        style={{ width: 'auto', padding: '6px 12px', fontSize: '12px', height: 'auto', cursor: u._id === currentUser.id ? 'not-allowed' : 'pointer' }}
                      >
                        <option value="student">Student</option>
                        <option value="organizer">Organizer</option>
                        <option value="admin">Administrator</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  );
};

export default AdminPanel;
