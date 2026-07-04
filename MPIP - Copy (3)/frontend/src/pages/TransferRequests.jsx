import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import api from '../api/axiosInstance';

export default function TransferRequests() {
  const [pendingRequests, setPendingRequests] = useState([]);
  const [outgoingRequests, setOutgoingRequests] = useState([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('incoming');
  const [responding, setResponding] = useState(null);
  const [sendQuantity, setSendQuantity] = useState('');

  const fetchRequests = async () => {
    setLoading(true);
    try {
      console.log('🔍 Fetching pending requests...');
      const pendingRes = await api.get('/transfers/pending');
      console.log('✅ Pending response:', pendingRes.data);
      console.log('✅ Pending count:', pendingRes.data.length);
      setPendingRequests(pendingRes.data);

      console.log('🔍 Fetching outgoing requests...');
      const outgoingRes = await api.get('/transfers/outgoing');
      console.log('✅ Outgoing response:', outgoingRes.data);
      setOutgoingRequests(outgoingRes.data);
    } catch (err) {
      console.error('❌ Error fetching requests:', err);
      alert('Error: ' + (err.response?.data?.message || err.message));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchRequests();
  }, []);

  const handleRespond = async (transferId, action, quantity) => {
    if (action === 'reject') {
      if (!window.confirm('Are you sure you want to reject this transfer request?')) {
        return;
      }
    }

    if (action === 'complete') {
      if (!quantity || parseInt(quantity) <= 0) {
        alert('Please enter a valid quantity to send');
        return;
      }
      if (!window.confirm(`Send ${quantity} units for this transfer request?`)) {
        return;
      }
    }

    try {
      await api.put(`/transfers/${transferId}/respond`, {
        action: action,
        quantity_sent: action === 'complete' ? parseInt(quantity) : 0
      });
      setResponding(null);
      setSendQuantity('');
      fetchRequests();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to respond to request');
    }
  };

  const tabStyle = {
    padding: '0.5rem 1.5rem',
    border: 'none',
    cursor: 'pointer',
    fontSize: '1rem',
    background: 'transparent',
    borderBottom: '2px solid transparent'
  };

  const activeTabStyle = {
    ...tabStyle,
    borderBottom: '2px solid #1a73e8',
    fontWeight: 'bold',
    color: '#1a73e8'
  };

  return (
    <div>
      <Navbar />
      <div style={{ padding: '1.5rem' }}>
        <h2>Transfer Requests</h2>

        <div style={{ display: 'flex', borderBottom: '1px solid #ddd', marginBottom: '1.5rem' }}>
          <button
            style={activeTab === 'incoming' ? activeTabStyle : tabStyle}
            onClick={() => setActiveTab('incoming')}
          >
            Incoming ({pendingRequests.length})
          </button>
          <button
            style={activeTab === 'outgoing' ? activeTabStyle : tabStyle}
            onClick={() => setActiveTab('outgoing')}
          >
            Outgoing ({outgoingRequests.length})
          </button>
        </div>

        {loading ? (
          <p>Loading...</p>
        ) : activeTab === 'incoming' ? (
          pendingRequests.length === 0 ? (
            <p>No pending transfer requests.</p>
          ) : (
            pendingRequests.map(request => (
              <div key={request.transfer_id} style={{ background: '#fff', border: '1px solid #ddd', borderRadius: '8px', padding: '1rem', marginBottom: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h4 style={{ margin: 0 }}>{request.medicine_name}</h4>
                    <p style={{ margin: '0.25rem 0', color: '#555' }}>
                      From: {request.requester_location} → To: {request.recipient_location}
                    </p>
                    <p style={{ margin: '0.25rem 0', color: '#555' }}>
                      Quantity Requested: <strong>{request.quantity_requested}</strong>
                    </p>
                    <small style={{ color: '#888' }}>{new Date(request.created_at).toLocaleString()}</small>
                  </div>
                  <div style={{ display: 'flex', gap: '0.5rem', flexDirection: 'column', alignItems: 'flex-end' }}>
                    {responding === request.transfer_id ? (
                      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                        <input
                          type="number"
                          min="1"
                          max={request.quantity_requested}
                          value={sendQuantity}
                          onChange={(e) => setSendQuantity(e.target.value)}
                          placeholder="Qty"
                          style={{ padding: '0.3rem', width: '80px', border: '1px solid #ddd', borderRadius: '4px' }}
                        />
                        <button
                          onClick={() => handleRespond(request.transfer_id, 'complete', sendQuantity)}
                          style={{ padding: '0.3rem 0.8rem', background: '#00aa00', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                        >
                          Send
                        </button>
                        <button
                          onClick={() => setResponding(null)}
                          style={{ padding: '0.3rem 0.8rem', background: '#eee', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button
                          onClick={() => { setResponding(request.transfer_id); setSendQuantity(request.quantity_requested); }}
                          style={{ padding: '0.3rem 0.8rem', background: '#1a73e8', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                        >
                          Send Supply
                        </button>
                        <button
                          onClick={() => handleRespond(request.transfer_id, 'reject')}
                          style={{ padding: '0.3rem 0.8rem', background: '#ff4444', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                        >
                          Reject
                        </button>
                      </div>
                    )}
                    <span style={{ fontSize: '0.8rem', color: '#ffaa00' }}>⏳ Pending</span>
                  </div>
                </div>
              </div>
            ))
          )
        ) : (
          outgoingRequests.length === 0 ? (
            <p>No outgoing transfer requests.</p>
          ) : (
            outgoingRequests.map(request => (
              <div key={request.transfer_id} style={{ background: '#fff', border: '1px solid #ddd', borderRadius: '8px', padding: '1rem', marginBottom: '1rem' }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                  <div>
                    <h4 style={{ margin: 0 }}>{request.medicine_name}</h4>
                    <p style={{ margin: '0.25rem 0', color: '#555' }}>
                      From: {request.requester_location} → To: {request.recipient_location}
                    </p>
                    <p style={{ margin: '0.25rem 0', color: '#555' }}>
                      Quantity: <strong>{request.quantity_requested}</strong>
                      {request.quantity_sent > 0 && <span style={{ marginLeft: '1rem', color: '#00aa00' }}>✓ Sent: {request.quantity_sent}</span>}
                    </p>
                    <small style={{ color: '#888' }}>{new Date(request.created_at).toLocaleString()}</small>
                  </div>
                  <div>
                    <span style={{
                      padding: '0.2rem 0.8rem',
                      borderRadius: '4px',
                      fontSize: '0.8rem',
                      fontWeight: 'bold',
                      background: request.status === 'Completed' ? '#d4edda' : request.status === 'Rejected' ? '#f8d7da' : '#fff3cd',
                      color: request.status === 'Completed' ? '#155724' : request.status === 'Rejected' ? '#721c24' : '#856404'
                    }}>
                      {request.status}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )
        )}
      </div>
    </div>
  );
}