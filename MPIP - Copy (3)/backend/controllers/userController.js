const pool = require('../config/db');

const getUsers = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT u.user_id, u.full_name, u.email, u.role, u.is_active, 
             u.created_at, l.name as location_name
      FROM users u
      LEFT JOIN locations l ON u.location_id = l.location_id
      ORDER BY u.created_at DESC
    `);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

const deactivateUser = async (req, res) => {
  const { id } = req.params;

  try {
    const result = await pool.query(
      'UPDATE users SET is_active = false WHERE user_id = $1 RETURNING user_id, full_name, email, role, is_active',
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

const reactivateUser = async (req, res) => {
  const { id } = req.params;

  try {
    const result = await pool.query(
      'UPDATE users SET is_active = true WHERE user_id = $1 RETURNING user_id, full_name, email, role, is_active',
      [id]
    );
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }
    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

module.exports = { getUsers, deactivateUser, reactivateUser };