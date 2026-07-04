import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useEffect, useState } from 'react';
import api from '../api/axiosInstance';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [alertCount, setAlertCount] = useState(0);
  const [transferCount, setTransferCount] = useState(0);

  useEffect(() => {
    if (user) {
      // Get alert count
      api.get('/alerts/count')
        .then(res => setAlertCount(res.data.count))
        .catch(() => {});

      // Get transfer count (only for pharmacists)
      if (user.role === 'pharmacist') {
        api.get('/transfers/count')
          .then(res => setTransferCount(res.data.count))
          .catch(() => {});
      }
    }
  }, [user]);

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  const navStyle = {
    display: 'flex',
    alignItems: 'center',
    gap: '1.5rem',
    background: '#1a73e8',
    padding: '0.75rem 1.5rem',
    color: '#fff',
  };

  const linkStyle = {
    color: '#fff',
    textDecoration: 'none',
    fontSize: '0.95rem',
  };

  return (
    <nav style={navStyle}>
      <span style={{ fontWeight: 'bold', marginRight: 'auto', fontSize: '1.2rem' }}>
        🏥 MPIP
      </span>

      {user?.role === 'admin' ? (
        <>
          <Link to="/admin" style={linkStyle}>Dashboard</Link>
          <Link to="/inventory" style={linkStyle}>Inventory</Link>
          <Link to="/admin/users" style={linkStyle}>Users</Link>
          <Link to="/admin/reports" style={linkStyle}>Reports</Link>
          <Link to="/alerts" style={linkStyle}>
            Alerts {alertCount > 0 && (
              <span style={{
                background: '#ff4444',
                borderRadius: '50%',
                padding: '0.1rem 0.5rem',
                marginLeft: '0.3rem',
                fontSize: '0.75rem',
                color: '#fff'
              }}>
                {alertCount}
              </span>
            )}
          </Link>
        </>
      ) : (
        <>
          <Link to="/dashboard" style={linkStyle}>Dashboard</Link>
          <Link to="/inventory" style={linkStyle}>Inventory</Link>
          <Link to="/transfers" style={linkStyle}>Transfers</Link>
          <Link to="/transfer-requests" style={linkStyle}>
            Transfer Requests {transferCount > 0 && (
              <span style={{
                background: '#ff4444',
                borderRadius: '50%',
                padding: '0.1rem 0.5rem',
                marginLeft: '0.3rem',
                fontSize: '0.75rem',
                color: '#fff'
              }}>
                {transferCount}
              </span>
            )}
          </Link>
          <Link to="/alerts" style={linkStyle}>
            Alerts {alertCount > 0 && (
              <span style={{
                background: '#ff4444',
                borderRadius: '50%',
                padding: '0.1rem 0.5rem',
                marginLeft: '0.3rem',
                fontSize: '0.75rem',
                color: '#fff'
              }}>
                {alertCount}
              </span>
            )}
          </Link>
        </>
      )}

      <button
        onClick={handleLogout}
        style={{
          background: 'rgba(255,255,255,0.2)',
          border: 'none',
          padding: '0.4rem 0.8rem',
          borderRadius: '4px',
          color: '#fff',
          cursor: 'pointer',
        }}
      >
        Logout ({user?.role})
      </button>
    </nav>
  );
}