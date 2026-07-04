import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import Navbar from '../components/Navbar';
import api from '../api/axiosInstance';
import { useAuth } from '../context/AuthContext';

export default function AddMedicine() {
  const [form, setForm] = useState({ 
    medicine_id: '', 
    batch_id: '', 
    quantity: '', 
    reorder_point: '50', 
    expiry_date: '',
    location_id: '' 
  });
  const [medicines, setMedicines] = useState([]);
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const { user } = useAuth();
  const navigate = useNavigate();

  const isAdmin = user?.role === 'admin';

  useEffect(() => {
    // Fetch medicines
    api.get('/inventory/medicines').then(res => setMedicines(res.data)).catch(console.error);
    
    // Fetch locations (for admin)
    if (isAdmin) {
      api.get('/inventory/locations').then(res => setLocations(res.data)).catch(console.error);
    }
  }, [isAdmin]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError('');
    try {
      const payload = {
        medicine_id: form.medicine_id,
        batch_id: form.batch_id,
        quantity: parseInt(form.quantity),
        reorder_point: parseInt(form.reorder_point),
        expiry_date: form.expiry_date,
        location_id: isAdmin ? parseInt(form.location_id) : null
      };
      await api.post('/inventory/add', payload);
      navigate('/inventory');
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to add medicine');
    } finally {
      setLoading(false);
    }
  };

  const labelStyle = { display: 'block', marginBottom: '0.3rem', fontWeight: '500' };

  return (
    <div>
      <Navbar />
      <div style={{ padding: '1.5rem', maxWidth: '600px', margin: '0 auto' }}>
        <h2 style={{ marginBottom: '1rem' }}>Add New Medicine Batch</h2>
        {isAdmin && <p style={{ color: '#1a73e8', marginBottom: '1rem' }}>🔑 Admin: You can add stock to any location</p>}
        {error && <p style={{ color: 'red', marginBottom: '1rem' }}>{error}</p>}
        
        <form onSubmit={handleSubmit}>
          {/* Location Selection - ONLY for Admin */}
          {isAdmin && (
            <div style={{ marginBottom: '1rem' }}>
              <label style={labelStyle}>Location *</label>
              <select 
                required 
                value={form.location_id} 
                onChange={e => setForm({ ...form, location_id: e.target.value })} 
                style={{ width: '100%', padding: '0.5rem', border: '1px solid #ddd', borderRadius: '4px' }}
              >
                <option value="">Select location...</option>
                {locations.map(l => <option key={l.location_id} value={l.location_id}>{l.name}</option>)}
              </select>
            </div>
          )}

          {/* Medicine Selection */}
          <div style={{ marginBottom: '1rem' }}>
            <label style={labelStyle}>Medicine *</label>
            <select 
              required 
              value={form.medicine_id} 
              onChange={e => setForm({ ...form, medicine_id: e.target.value })} 
              style={{ width: '100%', padding: '0.5rem', border: '1px solid #ddd', borderRadius: '4px' }}
            >
              <option value="">Select medicine...</option>
              {medicines.map(m => <option key={m.medicine_id} value={m.medicine_id}>{m.name}</option>)}
            </select>
          </div>

          {/* Batch ID */}
          <div style={{ marginBottom: '1rem' }}>
            <label style={labelStyle}>Batch ID *</label>
            <input 
              required 
              type="text" 
              value={form.batch_id} 
              onChange={e => setForm({ ...form, batch_id: e.target.value })} 
              style={{ width: '100%', padding: '0.5rem', border: '1px solid #ddd', borderRadius: '4px' }} 
              placeholder="BATCH-001" 
            />
          </div>

          {/* Quantity and Reorder Point */}
          <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <div>
              <label style={labelStyle}>Quantity *</label>
              <input 
                required 
                type="number" 
                min="0" 
                value={form.quantity} 
                onChange={e => setForm({ ...form, quantity: e.target.value })} 
                style={{ width: '100%', padding: '0.5rem', border: '1px solid #ddd', borderRadius: '4px' }} 
              />
            </div>
            <div>
              <label style={labelStyle}>Reorder Point</label>
              <input 
                type="number" 
                value={form.reorder_point} 
                onChange={e => setForm({ ...form, reorder_point: e.target.value })} 
                style={{ width: '100%', padding: '0.5rem', border: '1px solid #ddd', borderRadius: '4px' }} 
              />
            </div>
          </div>

          {/* Expiry Date */}
          <div style={{ marginBottom: '1.5rem' }}>
            <label style={labelStyle}>Expiry Date *</label>
            <input 
              required 
              type="date" 
              value={form.expiry_date} 
              onChange={e => setForm({ ...form, expiry_date: e.target.value })} 
              style={{ width: '100%', padding: '0.5rem', border: '1px solid #ddd', borderRadius: '4px' }} 
            />
          </div>

          {/* Buttons */}
          <div style={{ display: 'flex', gap: '1rem' }}>
            <button 
              type="button" 
              onClick={() => navigate('/inventory')} 
              style={{ flex: 1, padding: '0.75rem', background: '#eee', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
            >
              Cancel
            </button>
            <button 
              type="submit" 
              disabled={loading} 
              style={{ flex: 1, padding: '0.75rem', background: '#1a73e8', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}
            >
              {loading ? 'Adding...' : 'Add Batch'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}