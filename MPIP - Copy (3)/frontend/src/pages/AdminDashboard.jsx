import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import api from '../api/axiosInstance';
import { useAuth } from '../context/AuthContext';

export default function AdminDashboard() {
  const [stats, setStats] = useState({
    totalItems: 0,
    criticalAlerts: 0,
    lowStockItems: 0,
    locations: 0,
    totalUsers: 0,
    totalPharmacists: 0,
    totalAdmins: 0
  });
  const [recentAlerts, setRecentAlerts] = useState([]);
  const [loading, setLoading] = useState(true);
  const { user } = useAuth();

  useEffect(() => {
    const fetchDashboardData = async () => {
      try {
        const [inventoryRes, alertsRes, usersRes] = await Promise.all([
          api.get('/inventory'),
          api.get('/alerts'),
          api.get('/users')
        ]);

        const items = inventoryRes.data;
        const users = usersRes.data;
        const critical = items.filter(i => i.status === 'Critical').length;
        const lowStock = items.filter(i => i.status === 'Low Stock').length;
        const uniqueLocations = new Set(items.map(i => i.location_id)).size;

        const pharmacists = users.filter(u => u.role === 'pharmacist').length;
        const admins = users.filter(u => u.role === 'admin').length;

        setStats({
          totalItems: items.length,
          criticalAlerts: critical,
          lowStockItems: lowStock,
          locations: uniqueLocations,
          totalUsers: users.length,
          totalPharmacists: pharmacists,
          totalAdmins: admins
        });

        setRecentAlerts(alertsRes.data.slice(0, 5));
      } catch (err) {
        console.error('Error fetching dashboard data:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchDashboardData();
  }, []);

  if (loading) {
    return (
      <div>
        <Navbar />
        <div style={{
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
          height: '80vh',
          fontSize: '1.2rem',
          color: '#666'
        }}>
          Loading dashboard...
        </div>
      </div>
    );
  }

  return (
    <div style={{ background: '#f0f4f8', minHeight: '100vh' }}>
      <Navbar />
      <div style={{ padding: '2rem', maxWidth: '1400px', margin: '0 auto' }}>

        {/* Header */}
        <div style={{ marginBottom: '2rem' }}>
          <h1 style={{ fontSize: '1.8rem', margin: 0, color: '#1a2332' }}>
            Admin Dashboard 👑
          </h1>
          <p style={{ color: '#6b7a8f', margin: '0.25rem 0 0' }}>
            Welcome back, {user?.full_name || 'Admin'}! Here is your national pharmaceutical inventory overview.
          </p>
        </div>

        {/* Stats Cards */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(6, 1fr)',
          gap: '1.25rem',
          marginBottom: '2rem'
        }}>
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '1.25rem 1.5rem',
            boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
            border: '1px solid #e9edf4'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span style={{ fontSize: '1.5rem' }}>📦</span>
              <div>
                <p style={{ margin: 0, fontSize: '0.7rem', color: '#6b7a8f', fontWeight: '500', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Items</p>
                <p style={{ margin: 0, fontSize: '1.5rem', fontWeight: '700', color: '#1a2332' }}>{stats.totalItems}</p>
              </div>
            </div>
          </div>

          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '1.25rem 1.5rem',
            boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
            border: '1px solid #e9edf4'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span style={{ fontSize: '1.5rem' }}>📍</span>
              <div>
                <p style={{ margin: 0, fontSize: '0.7rem', color: '#6b7a8f', fontWeight: '500', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Locations</p>
                <p style={{ margin: 0, fontSize: '1.5rem', fontWeight: '700', color: '#1a2332' }}>{stats.locations}</p>
              </div>
            </div>
          </div>

          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '1.25rem 1.5rem',
            boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
            border: '1px solid #e9edf4',
            borderLeft: `4px solid ${stats.criticalAlerts > 0 ? '#e74c3c' : '#2ecc71'}`
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span style={{ fontSize: '1.5rem' }}>🔴</span>
              <div>
                <p style={{ margin: 0, fontSize: '0.7rem', color: '#6b7a8f', fontWeight: '500', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Critical</p>
                <p style={{
                  margin: 0,
                  fontSize: '1.5rem',
                  fontWeight: '700',
                  color: stats.criticalAlerts > 0 ? '#e74c3c' : '#2ecc71'
                }}>
                  {stats.criticalAlerts}
                </p>
              </div>
            </div>
          </div>

          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '1.25rem 1.5rem',
            boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
            border: '1px solid #e9edf4',
            borderLeft: `4px solid ${stats.lowStockItems > 0 ? '#f39c12' : '#2ecc71'}`
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span style={{ fontSize: '1.5rem' }}>🟡</span>
              <div>
                <p style={{ margin: 0, fontSize: '0.7rem', color: '#6b7a8f', fontWeight: '500', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Low Stock</p>
                <p style={{
                  margin: 0,
                  fontSize: '1.5rem',
                  fontWeight: '700',
                  color: stats.lowStockItems > 0 ? '#f39c12' : '#2ecc71'
                }}>
                  {stats.lowStockItems}
                </p>
              </div>
            </div>
          </div>

          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '1.25rem 1.5rem',
            boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
            border: '1px solid #e9edf4'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span style={{ fontSize: '1.5rem' }}>👤</span>
              <div>
                <p style={{ margin: 0, fontSize: '0.7rem', color: '#6b7a8f', fontWeight: '500', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Total Users</p>
                <p style={{ margin: 0, fontSize: '1.5rem', fontWeight: '700', color: '#1a2332' }}>{stats.totalUsers}</p>
              </div>
            </div>
          </div>

          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '1.25rem 1.5rem',
            boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
            border: '1px solid #e9edf4'
          }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
              <span style={{ fontSize: '1.5rem' }}>💊</span>
              <div>
                <p style={{ margin: 0, fontSize: '0.7rem', color: '#6b7a8f', fontWeight: '500', textTransform: 'uppercase', letterSpacing: '0.5px' }}>Pharmacists</p>
                <p style={{ margin: 0, fontSize: '1.5rem', fontWeight: '700', color: '#1a2332' }}>{stats.totalPharmacists}</p>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Section */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: '2fr 1fr',
          gap: '1.5rem'
        }}>

          {/* Recent Alerts */}
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '1.5rem',
            boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
            border: '1px solid #e9edf4'
          }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h3 style={{ margin: 0, fontSize: '1.1rem', color: '#1a2332' }}>🔔 Recent Alerts</h3>
              <Link to="/alerts" style={{ color: '#1a73e8', textDecoration: 'none', fontSize: '0.9rem' }}>View all →</Link>
            </div>

            {recentAlerts.length === 0 ? (
              <p style={{ color: '#6b7a8f', margin: 0, padding: '1rem 0', textAlign: 'center' }}>
                ✅ No active alerts - All stock levels are adequate!
              </p>
            ) : (
              recentAlerts.map((alert, index) => {
                const severityColor = alert.severity === 'Critical' ? '#e74c3c' : alert.severity === 'Low' ? '#f39c12' : '#f1c40f';
                return (
                  <div key={index} style={{
                    display: 'flex',
                    alignItems: 'center',
                    padding: '0.75rem 0',
                    borderBottom: index < recentAlerts.length - 1 ? '1px solid #e9edf4' : 'none',
                    gap: '1rem'
                  }}>
                    <span style={{
                      width: '8px',
                      height: '8px',
                      borderRadius: '50%',
                      background: severityColor,
                      flexShrink: 0
                    }}></span>
                    <div style={{ flex: 1 }}>
                      <p style={{ margin: 0, fontSize: '0.9rem', color: '#1a2332' }}>{alert.message}</p>
                      <p style={{ margin: '0.25rem 0 0', fontSize: '0.75rem', color: '#6b7a8f' }}>
                        {new Date(alert.created_at).toLocaleString()}
                      </p>
                    </div>
                    <span style={{
                      fontSize: '0.65rem',
                      fontWeight: '600',
                      padding: '0.2rem 0.6rem',
                      borderRadius: '20px',
                      background: severityColor === '#e74c3c' ? '#fde8e8' : severityColor === '#f39c12' ? '#fef3e2' : '#fef9e7',
                      color: severityColor
                    }}>
                      {alert.severity}
                    </span>
                  </div>
                );
              })
            )}
          </div>

          {/* Quick Actions */}
          <div style={{
            background: 'white',
            borderRadius: '12px',
            padding: '1.5rem',
            boxShadow: '0 1px 3px rgba(0,0,0,0.06)',
            border: '1px solid #e9edf4'
          }}>
            <h3 style={{ margin: '0 0 1rem 0', fontSize: '1.1rem', color: '#1a2332' }}>⚡ Quick Actions</h3>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
              <Link to="/inventory/add" style={{
                display: 'block',
                padding: '0.75rem 1rem',
                background: '#f0f7ff',
                color: '#1a73e8',
                textDecoration: 'none',
                borderRadius: '8px',
                fontWeight: '500',
                fontSize: '0.9rem',
                border: '1px solid #d6e4ff'
              }}>
                ➕ Add New Medicine
              </Link>

              <Link to="/admin/users" style={{
                display: 'block',
                padding: '0.75rem 1rem',
                background: '#f5f5f5',
                color: '#1a2332',
                textDecoration: 'none',
                borderRadius: '8px',
                fontWeight: '500',
                fontSize: '0.9rem',
                border: '1px solid #e9edf4'
              }}>
                👤 Manage Users
              </Link>

              <Link to="/admin/reports" style={{
                display: 'block',
                padding: '0.75rem 1rem',
                background: '#f5f5f5',
                color: '#1a2332',
                textDecoration: 'none',
                borderRadius: '8px',
                fontWeight: '500',
                fontSize: '0.9rem',
                border: '1px solid #e9edf4'
              }}>
                📊 Generate Reports
              </Link>

              <Link to="/inventory" style={{
                display: 'block',
                padding: '0.75rem 1rem',
                background: '#f5f5f5',
                color: '#1a2332',
                textDecoration: 'none',
                borderRadius: '8px',
                fontWeight: '500',
                fontSize: '0.9rem',
                border: '1px solid #e9edf4'
              }}>
                📦 View All Inventory
              </Link>
            </div>

            <div style={{
              marginTop: '1rem',
              padding: '0.75rem 1rem',
              background: '#f8f9fa',
              borderRadius: '8px',
              border: '1px dashed #d0d5dd'
            }}>
              <p style={{ margin: 0, fontSize: '0.8rem', color: '#6b7a8f' }}>
                🏥 Total Locations: <strong>{stats.locations}</strong>
              </p>
              <p style={{ margin: '0.25rem 0 0', fontSize: '0.8rem', color: '#6b7a8f' }}>
                💊 Total Items: <strong>{stats.totalItems}</strong>
              </p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}