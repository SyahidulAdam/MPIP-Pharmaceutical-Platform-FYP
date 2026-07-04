import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import api from '../api/axiosInstance';

export default function AdminUsers() {
  const [users, setUsers] = useState([]);
  const [form, setForm] = useState({ full_name: '', email: '', password: '', role: 'pharmacist', location_id: '' });
  const [locations, setLocations] = useState([]);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const fetchUsers = () => api.get('/users').then(res => setUsers(res.data)).catch(console.error);
  const fetchLocations = () => api.get('/inventory/locations').then(res => setLocations(res.data)).catch(console.error);

  useEffect(() => { fetchUsers(); fetchLocations(); }, []);

  const handleRegister = async (e) => {
    e.preventDefault();
    setLoading(true);
    setMessage('');
    try {
      await api.post('/auth/register', form);
      setMessage('User created successfully!');
      setForm({ full_name: '', email: '', password: '', role: 'pharmacist', location_id: '' });
      fetchUsers();
    } catch (err) { setMessage(err.response?.data?.message || 'Failed to create user'); }
    finally { setLoading(false); }
  };

  const toggleUserStatus = async (id, currentStatus) => {
    try {
      if (currentStatus) await api.put(`/users/${id}/deactivate`);
      else await api.put(`/users/${id}/reactivate`);
      fetchUsers();
    } catch (err) { console.error(err); }
  };

  return (
    <div>
      <Navbar />
      <div style={{ padding: '1.5rem' }}>
        <h2>User Management</h2>
        
        <div style={{ background: '#fff', padding: '1.5rem', borderRadius: '8px', marginBottom: '2rem' }}>
          <h3>Add New User</h3>
          {message && <p style={{ color: message.includes('success') ? 'green' : 'red', marginBottom: '1rem' }}>{message}</p>}
          <form onSubmit={handleRegister} style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '1rem' }}>
            <input type="text" placeholder="Full Name" value={form.full_name} onChange={e => setForm({ ...form, full_name: e.target.value })} required style={{ padding: '0.5rem', border: '1px solid #ddd', borderRadius: '4px' }} />
            <input type="email" placeholder="Email" value={form.email} onChange={e => setForm({ ...form, email: e.target.value })} required style={{ padding: '0.5rem', border: '1px solid #ddd', borderRadius: '4px' }} />
            <input type="password" placeholder="Password" value={form.password} onChange={e => setForm({ ...form, password: e.target.value })} required style={{ padding: '0.5rem', border: '1px solid #ddd', borderRadius: '4px' }} />
            <select value={form.role} onChange={e => setForm({ ...form, role: e.target.value })} style={{ padding: '0.5rem', border: '1px solid #ddd', borderRadius: '4px' }}>
              <option value="pharmacist">Pharmacist</option><option value="admin">Admin</option>
            </select>
            <select value={form.location_id} onChange={e => setForm({ ...form, location_id: e.target.value })} required style={{ padding: '0.5rem', border: '1px solid #ddd', borderRadius: '4px' }}>
              <option value="">Select Location</option>{locations.map(l => <option key={l.location_id} value={l.location_id}>{l.name}</option>)}
            </select>
            <button type="submit" disabled={loading} style={{ padding: '0.5rem', background: '#1a73e8', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>{loading ? 'Creating...' : 'Create User'}</button>
          </form>
        </div>

        <h3>Existing Users</h3>
        <table style={{ width: '100%', borderCollapse: 'collapse', background: '#fff', borderRadius: '8px' }}>
          <thead><tr><th style={{ padding: '0.75rem', textAlign: 'left' }}>Name</th><th>Email</th><th>Role</th><th>Location</th><th>Status</th><th>Action</th></tr></thead>
          <tbody>
            {users.map(user => (
              <tr key={user.user_id}>
                <td style={{ padding: '0.75rem', borderTop: '1px solid #eee' }}>{user.full_name}</td>
                <td style={{ padding: '0.75rem', borderTop: '1px solid #eee' }}>{user.email}</td>
                <td style={{ padding: '0.75rem', borderTop: '1px solid #eee' }}>{user.role}</td>
                <td style={{ padding: '0.75rem', borderTop: '1px solid #eee' }}>{user.location_name || '-'}</td>
                <td style={{ padding: '0.75rem', borderTop: '1px solid #eee', color: user.is_active ? 'green' : 'red' }}>{user.is_active ? 'Active' : 'Inactive'}</td>
                <td style={{ padding: '0.75rem', borderTop: '1px solid #eee' }}>
                  <button onClick={() => toggleUserStatus(user.user_id, user.is_active)} style={{ padding: '0.3rem 0.8rem', background: user.is_active ? '#ff4444' : '#00aa00', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>{user.is_active ? 'Deactivate' : 'Activate'}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}