const pool = require('../config/db');

const getAlerts = async (req, res) => {
  const { role, location_id } = req.user;

  let query = `
    SELECT a.*, m.name AS medicine_name, l.name AS location_name
    FROM alerts a
    JOIN medicines m ON a.medicine_id = m.medicine_id
    JOIN locations l ON a.location_id = l.location_id
    WHERE a.status = 'Pending'
  `;
  const params = [];

  if (role === 'pharmacist') {
    query += ' AND a.location_id = $1';
    params.push(location_id);
  }

  query += ' ORDER BY a.created_at DESC';

  try {
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

const acknowledgeAlert = async (req, res) => {
  const { id } = req.params;
  const user_id = req.user.user_id;

  try {
    const result = await pool.query(
      `UPDATE alerts SET status = 'Acknowledged', acknowledged_by = $1, acknowledged_at = NOW()
       WHERE alert_id = $2 RETURNING *`,
      [user_id, id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

const getAlertCount = async (req, res) => {
  const { role, location_id } = req.user;

  let query = `SELECT COUNT(*) FROM alerts WHERE status = 'Pending'`;
  const params = [];

  if (role === 'pharmacist') {
    query += ' AND location_id = $1';
    params.push(location_id);
  }

  try {
    const result = await pool.query(query, params);
    res.json({ count: parseInt(result.rows[0].count) });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { getAlerts, acknowledgeAlert, getAlertCount };