import { useState, useEffect } from 'react';
import Navbar from '../components/Navbar';
import api from '../api/axiosInstance';

export default function AdminReports() {
  const [inventory, setInventory] = useState([]);
  const [filter, setFilter] = useState('all');
  const [locationFilter, setLocationFilter] = useState('');
  const [locations, setLocations] = useState([]);

  useEffect(() => {
    Promise.all([api.get('/inventory'), api.get('/inventory/locations')]).then(([invRes, locRes]) => {
      setInventory(invRes.data);
      setLocations(locRes.data);
    }).catch(console.error);
  }, []);

  const filteredInventory = inventory.filter(item => {
    if (locationFilter && item.location_id !== parseInt(locationFilter)) return false;
    if (filter === 'lowstock') return item.status === 'Low Stock' || item.status === 'Critical';
    if (filter === 'expiring') {
      const expiryDate = new Date(item.expiry_date);
      const thirtyDaysFromNow = new Date();
      thirtyDaysFromNow.setDate(thirtyDaysFromNow.getDate() + 30);
      return expiryDate <= thirtyDaysFromNow;
    }
    return true;
  });

  const exportToCSV = () => {
    const headers = ['Medicine', 'Category', 'Location', 'Quantity', 'Reorder Point', 'Expiry Date', 'Status'];
    const rows = filteredInventory.map(item => [item.medicine_name, item.category, item.location_name, item.current_quantity, item.reorder_point, new Date(item.expiry_date).toLocaleDateString(), item.status]);
    const csvContent = [headers, ...rows].map(row => row.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'mpip_inventory_report.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div>
      <Navbar />
      <div style={{ padding: '1.5rem' }}>
        <h2>Reports</h2>
        <div style={{ display: 'flex', gap: '1rem', marginBottom: '1rem', flexWrap: 'wrap' }}>
          <select value={filter} onChange={e => setFilter(e.target.value)} style={{ padding: '0.5rem', border: '1px solid #ddd', borderRadius: '4px' }}>
            <option value="all">All Inventory</option><option value="lowstock">Low Stock / Critical</option><option value="expiring">Expiring Soon (30 days)</option>
          </select>
          <select value={locationFilter} onChange={e => setLocationFilter(e.target.value)} style={{ padding: '0.5rem', border: '1px solid #ddd', borderRadius: '4px' }}>
            <option value="">All Locations</option>{locations.map(l => <option key={l.location_id} value={l.location_id}>{l.name}</option>)}
          </select>
          <button onClick={exportToCSV} style={{ padding: '0.5rem 1rem', background: '#1a73e8', color: '#fff', border: 'none', borderRadius: '4px', cursor: 'pointer' }}>Export to CSV</button>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', background: '#fff', borderRadius: '8px' }}>
          <thead><tr><th style={{ padding: '0.75rem', textAlign: 'left' }}>Medicine</th><th>Category</th><th>Location</th><th>Qty</th><th>Reorder</th><th>Expiry</th><th>Status</th></tr></thead>
          <tbody>
            {filteredInventory.map(item => (
              <tr key={item.inventory_id}>
                <td style={{ padding: '0.75rem', borderTop: '1px solid #eee' }}>{item.medicine_name}</td>
                <td style={{ padding: '0.75rem', borderTop: '1px solid #eee' }}>{item.category}</td>
                <td style={{ padding: '0.75rem', borderTop: '1px solid #eee' }}>{item.location_name}</td>
                <td style={{ padding: '0.75rem', borderTop: '1px solid #eee' }}>{item.current_quantity}</td>
                <td style={{ padding: '0.75rem', borderTop: '1px solid #eee' }}>{item.reorder_point}</td>
                <td style={{ padding: '0.75rem', borderTop: '1px solid #eee' }}>{new Date(item.expiry_date).toLocaleDateString()}</td>
                <td style={{ padding: '0.75rem', borderTop: '1px solid #eee', color: item.status === 'Critical' ? '#ff4444' : item.status === 'Low Stock' ? '#ffaa00' : '#00aa00' }}>{item.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}