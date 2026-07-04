import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import api from '../api/axiosInstance';
import { useAuth } from '../context/AuthContext';

export default function StockTransfer() {
  const [surplusItems, setSurplusItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [requesting, setRequesting] = useState(null);
  const [requestQuantity, setRequestQuantity] = useState('');
  const { user } = useAuth();

  const fetchSurplus = async () => {
    try {
      const res = await api.get('/transfers/surplus');
      console.log('Surplus items:', res.data);
      setSurplusItems(res.data);
    } catch (err) {
      console.error('Error fetching surplus:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSurplus();
  }, []);

  const handleRequest = async (item) => {
    const quantity = parseInt(requestQuantity);
    if (!quantity || quantity <= 0) {
      alert('Please enter a valid quantity to request');
      return;
    }

    if (quantity > item.current_quantity) {
      alert(`Not enough stock. Available: ${item.current_quantity}`);
      return;
    }

    try {
      // Get medicine_id - try multiple sources
      let medicineId = item.medicine_id;
      
      // If medicine_id is missing, try to find it from the medicine_name
      if (!medicineId) {
        try {
          const medicinesRes = await api.get('/inventory/medicines');
          const medicine = medicinesRes.data.find(m => m.name === item.medicine_name);
          if (medicine) {
            medicineId = medicine.medicine_id;
          }
        } catch (err) {
          console.error('Error fetching medicines:', err);
        }
      }
      
      // If still no medicine_id, use inventory_id as fallback
      if (!medicineId) {
        medicineId = item.inventory_id;
      }

      const payload = {
        inventory_id: Number(item.inventory_id),
        medicine_id: Number(medicineId),
        medicine_name: String(item.medicine_name),
        recipient_location_id: Number(item.location_id),
        quantity_requested: Number(quantity)
      };
      console.log('Sending payload:', payload);
      
      const response = await api.post('/transfers/request', payload);
      console.log('Response:', response.data);
      
      alert('Transfer request sent successfully!');
      setRequesting(null);
      setRequestQuantity('');
      fetchSurplus();
    } catch (err) {
      console.error('Error:', err.response?.data || err.message);
      alert(err.response?.data?.message || 'Failed to send request');
    }
  };

  return (
    <div>
      <Navbar />
      <div style={{ padding: '1.5rem' }}>
        <h2>Stock Transfer Requests</h2>
        <p style={{ marginBottom: '1rem', color: '#666' }}>
          View surplus stock at other locations and request transfers.
        </p>

        {loading ? (
          <p>Loading...</p>
        ) : surplusItems.length === 0 ? (
          <p>No surplus stock available at other locations.</p>
        ) : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={{ padding: '0.75rem', background: '#f5f5f5', textAlign: 'left' }}>Medicine</th>
                <th style={{ padding: '0.75rem', background: '#f5f5f5', textAlign: 'left' }}>Location</th>
                <th style={{ padding: '0.75rem', background: '#f5f5f5', textAlign: 'left' }}>Available Qty</th>
                <th style={{ padding: '0.75rem', background: '#f5f5f5', textAlign: 'left' }}>Action</th>
              </tr>
            </thead>
            <tbody>
              {surplusItems.map(item => (
                <tr key={item.inventory_id}>
                  <td style={{ padding: '0.75rem', borderBottom: '1px solid #eee' }}>{item.medicine_name}</td>
                  <td style={{ padding: '0.75rem', borderBottom: '1px solid #eee' }}>{item.location_name}</td>
                  <td style={{ padding: '0.75rem', borderBottom: '1px solid #eee' }}>{item.current_quantity}</td>
                  <td style={{ padding: '0.75rem', borderBottom: '1px solid #eee' }}>
                    {requesting === item.inventory_id ? (
                      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                        <input
                          type="number"
                          min="1"
                          max={item.current_quantity}
                          value={requestQuantity}
                          onChange={(e) => setRequestQuantity(e.target.value)}
                          placeholder="Qty"
                          style={{ padding: '0.3rem', width: '80px', border: '1px solid #ddd', borderRadius: '4px' }}
                        />
                        <button
                          onClick={() => handleRequest(item)}
                          style={{ padding: '0.3rem 0.8rem', background: '#00aa00', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                        >
                          Confirm
                        </button>
                        <button
                          onClick={() => { setRequesting(null); setRequestQuantity(''); }}
                          style={{ padding: '0.3rem 0.8rem', background: '#eee', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                        >
                          Cancel
                        </button>
                      </div>
                    ) : (
                      <button
                        onClick={() => { setRequesting(item.inventory_id); setRequestQuantity(item.current_quantity); }}
                        style={{ padding: '0.3rem 0.8rem', background: '#1a73e8', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
                      >
                        Request Transfer
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}