import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import api from '../api/axiosInstance';

const statusColor = { 'Critical': '#ff4444', 'Low Stock': '#ffaa00', 'Adequate': '#00aa00' };

export default function Inventory() {
  const [items, setItems] = useState([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [subtractValues, setSubtractValues] = useState({});
  const navigate = useNavigate();

  const fetchInventory = async () => {
    setLoading(true);
    try {
      const res = await api.get('/inventory', { params: { search } });
      setItems(res.data);
      // Initialize subtract values
      const initialValues = {};
      res.data.forEach(item => {
        initialValues[item.inventory_id] = '';
      });
      setSubtractValues(initialValues);
    } catch (err) { console.error(err); }
    finally { setLoading(false); }
  };

  useEffect(() => { fetchInventory(); }, [search]);

  const handleSubtract = async (inventoryId) => {
    const quantity = parseInt(subtractValues[inventoryId]);
    if (!quantity || quantity <= 0) {
      alert('Please enter a valid quantity to subtract');
      return;
    }

    if (!window.confirm(`Are you sure you want to subtract ${quantity} units?`)) {
      return;
    }

    try {
      await api.put(`/inventory/${inventoryId}/subtract`, { 
        quantity: quantity,
        notes: 'Medicine dispensed'
      });
      // Reset the input value
      setSubtractValues(prev => ({ ...prev, [inventoryId]: '' }));
      fetchInventory();
    } catch (err) {
      alert(err.response?.data?.message || 'Failed to subtract quantity');
    }
  };

  const handleSubtractChange = (inventoryId, value) => {
    setSubtractValues(prev => ({ ...prev, [inventoryId]: value }));
  };

  const handleDelete = async (inventoryId, medicineName) => {
    if (!window.confirm(`Are you sure you want to delete "${medicineName}" from inventory? This action cannot be undone.`)) {
      return;
    }
    
    try {
      await api.delete(`/inventory/${inventoryId}`);
      fetchInventory();
    } catch (err) {
      console.error('Delete error:', err);
      alert('Failed to delete item. Please try again.');
    }
  };

  const thStyle = { padding: '0.75rem', background: '#f5f5f5', textAlign: 'left', borderBottom: '1px solid #ddd' };
  const tdStyle = { padding: '0.75rem', borderBottom: '1px solid #eee' };

  return (
    <div>
      <Navbar />
      <div style={{ padding: '1.5rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '1rem' }}>
          <h2>Inventory Overview</h2>
          <button onClick={() => navigate('/inventory/add')} style={{ background: '#1a73e8', color: '#fff', border: 'none', padding: '0.5rem 1rem', borderRadius: '4px', cursor: 'pointer' }}>
            + Add Medicine
          </button>
        </div>

        <input 
          value={search} 
          onChange={(e) => setSearch(e.target.value)} 
          placeholder="Search medicines..." 
          style={{ padding: '0.5rem', width: '300px', marginBottom: '1rem', border: '1px solid #ddd', borderRadius: '4px' }} 
        />

        {loading ? <p>Loading...</p> : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr>
                <th style={thStyle}>Medicine</th>
                <th style={thStyle}>Location</th>
                <th style={thStyle}>Qty</th>
                <th style={thStyle}>Status</th>
                <th style={thStyle}>Subtract</th>
                <th style={thStyle}>Actions</th>
              </tr>
            </thead>
            <tbody>
              {items.map(item => (
                <tr key={item.inventory_id}>
                  <td style={tdStyle}>{item.medicine_name}</td>
                  <td style={tdStyle}>{item.location_name}</td>
                  <td style={tdStyle}>{item.current_quantity}</td>
                  <td style={{ ...tdStyle, color: statusColor[item.status], fontWeight: 'bold' }}>{item.status}</td>
                  <td style={tdStyle}>
                    <div style={{ display: 'flex', gap: '0.3rem', alignItems: 'center' }}>
                      <input
                        type="number"
                        min="1"
                        max={item.current_quantity}
                        value={subtractValues[item.inventory_id] || ''}
                        onChange={(e) => handleSubtractChange(item.inventory_id, e.target.value)}
                        style={{ width: '60px', padding: '0.3rem', border: '1px solid #ddd', borderRadius: '4px' }}
                        placeholder="Qty"
                      />
                      <button
                        onClick={() => handleSubtract(item.inventory_id)}
                        disabled={!subtractValues[item.inventory_id] || parseInt(subtractValues[item.inventory_id]) <= 0}
                        style={{
                          padding: '0.3rem 0.6rem',
                          background: '#ffaa00',
                          color: '#fff',
                          border: 'none',
                          borderRadius: '4px',
                          cursor: 'pointer',
                          fontSize: '0.8rem',
                          opacity: (!subtractValues[item.inventory_id] || parseInt(subtractValues[item.inventory_id]) <= 0) ? 0.5 : 1
                        }}
                      >
                        Dispense
                      </button>
                    </div>
                  </td>
                  <td style={tdStyle}>
                    <button
                      onClick={() => handleDelete(item.inventory_id, item.medicine_name)}
                      style={{
                        background: '#ff4444',
                        color: '#fff',
                        border: 'none',
                        padding: '0.3rem 0.7rem',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '0.8rem'
                      }}
                    >
                      Delete
                    </button>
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