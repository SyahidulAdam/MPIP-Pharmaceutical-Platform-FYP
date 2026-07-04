import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import api from '../api/axiosInstance';

const severityStyle = {
  Critical: { borderLeft: '4px solid #ff4444', background: '#fff5f5', padding: '1rem', marginBottom: '0.5rem', borderRadius: '4px' },
  Low: { borderLeft: '4px solid #ffaa00', background: '#fffbf0', padding: '1rem', marginBottom: '0.5rem', borderRadius: '4px' },
  Warning: { borderLeft: '4px solid #ff8800', background: '#fff4e6', padding: '1rem', marginBottom: '0.5rem', borderRadius: '4px' }
};

export default function Alerts() {
  const [alerts, setAlerts] = useState([]);
  const [showCriticalPopup, setShowCriticalPopup] = useState(true);

  const fetchAlerts = () => api.get('/alerts').then(res => setAlerts(res.data));

  useEffect(() => { fetchAlerts(); }, []);

  const acknowledge = async (id) => {
    await api.put(`/alerts/${id}/acknowledge`);
    fetchAlerts();
    // Close popup if no more critical alerts
    const criticalCount = alerts.filter(a => a.severity === 'Critical' && a.alert_id !== id).length;
    if (criticalCount === 0) setShowCriticalPopup(false);
  };

  const criticalAlerts = alerts.filter(a => a.severity === 'Critical');

  // Show popup if there are critical alerts and popup is not closed
  const showPopup = criticalAlerts.length > 0 && showCriticalPopup;

  return (
    <div>
      <Navbar />

      {/* Critical Alert Popup */}
      {showPopup && (
        <div style={{
          position: 'fixed',
          top: 0,
          left: 0,
          right: 0,
          bottom: 0,
          backgroundColor: 'rgba(0,0,0,0.5)',
          zIndex: 9999,
          display: 'flex',
          justifyContent: 'center',
          alignItems: 'center',
        }}>
          <div style={{
            background: '#fff',
            borderRadius: '8px',
            padding: '2rem',
            maxWidth: '600px',
            width: '90%',
            maxHeight: '80vh',
            overflowY: 'auto',
            boxShadow: '0 4px 20px rgba(0,0,0,0.3)',
          }}>
            <h2 style={{ color: '#ff4444', marginBottom: '0.5rem' }}>
              ⚠️ Critical Alerts ({criticalAlerts.length})
            </h2>
            <p style={{ color: '#666', marginBottom: '1rem' }}>
              The following medicines require immediate attention:
            </p>

            {criticalAlerts.map(alert => (
              <div key={alert.alert_id} style={{
                background: '#fff5f5',
                borderLeft: '4px solid #ff4444',
                padding: '1rem',
                marginBottom: '0.75rem',
                borderRadius: '4px',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
              }}>
                <div>
                  <p style={{ fontWeight: 'bold', margin: 0 }}>{alert.medicine_name}</p>
                  <p style={{ margin: '0.25rem 0 0', fontSize: '0.9rem', color: '#555' }}>
                    {alert.message}
                  </p>
                  <small style={{ color: '#888' }}>
                    {new Date(alert.created_at).toLocaleString()}
                  </small>
                </div>
                <button
                  onClick={() => acknowledge(alert.alert_id)}
                  style={{
                    padding: '0.4rem 1rem',
                    background: '#ff4444',
                    color: '#fff',
                    border: 'none',
                    borderRadius: '4px',
                    cursor: 'pointer',
                  }}
                >
                  Acknowledge
                </button>
              </div>
            ))}

            <div style={{ display: 'flex', gap: '1rem', marginTop: '1rem' }}>
              <button
                onClick={() => {
                  criticalAlerts.forEach(a => acknowledge(a.alert_id));
                }}
                style={{
                  padding: '0.5rem 1.5rem',
                  background: '#1a73e8',
                  color: '#fff',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                }}
              >
                Acknowledge All
              </button>
              <button
                onClick={() => setShowCriticalPopup(false)}
                style={{
                  padding: '0.5rem 1.5rem',
                  background: '#eee',
                  color: '#333',
                  border: 'none',
                  borderRadius: '4px',
                  cursor: 'pointer',
                }}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Regular Alerts Page Content */}
      <div style={{ padding: '1.5rem' }}>
        <h2>Active Alerts ({alerts.length})</h2>
        {alerts.length === 0 && <p style={{ color: 'green' }}>✅ No active alerts - All stock levels are adequate!</p>}
        {alerts.map(alert => (
          <div key={alert.alert_id} style={severityStyle[alert.severity]}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
              <div>
                <span style={{ fontWeight: 'bold', color: alert.severity === 'Critical' ? '#ff4444' : '#ffaa00' }}>
                  {alert.severity.toUpperCase()}
                </span>
                <p style={{ margin: '0.5rem 0 0' }}>{alert.message}</p>
                <small style={{ color: '#888' }}>{new Date(alert.created_at).toLocaleString()}</small>
              </div>
              <button onClick={() => acknowledge(alert.alert_id)} style={{ padding: '0.5rem 1rem', background: '#fff', border: '1px solid #ddd', borderRadius: '4px', cursor: 'pointer' }}>
                Acknowledge
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}