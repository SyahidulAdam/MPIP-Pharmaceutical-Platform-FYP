import { useState, useEffect } from 'react';
import api from '../api/axiosInstance';

export default function AlertPopup({ onClose }) {
  const [criticalAlerts, setCriticalAlerts] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchCriticalAlerts = async () => {
      try {
        const res = await api.get('/alerts');
        // Filter only Critical alerts
        const critical = res.data.filter(alert => alert.severity === 'Critical');
        setCriticalAlerts(critical);
      } catch (err) {
        console.error('Error fetching critical alerts:', err);
      } finally {
        setLoading(false);
      }
    };

    fetchCriticalAlerts();
  }, []);

  const handleAcknowledge = async (alertId) => {
    try {
      await api.put(`/alerts/${alertId}/acknowledge`);
      setCriticalAlerts(criticalAlerts.filter(alert => alert.alert_id !== alertId));
    } catch (err) {
      console.error('Error acknowledging alert:', err);
    }
  };

  const handleAcknowledgeAll = async () => {
    for (const alert of criticalAlerts) {
      await api.put(`/alerts/${alert.alert_id}/acknowledge`);
    }
    setCriticalAlerts([]);
  };

  if (loading) return null;
  if (criticalAlerts.length === 0) return null;

  return (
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
              onClick={() => handleAcknowledge(alert.alert_id)}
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
            onClick={handleAcknowledgeAll}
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
            onClick={onClose}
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
  );
}