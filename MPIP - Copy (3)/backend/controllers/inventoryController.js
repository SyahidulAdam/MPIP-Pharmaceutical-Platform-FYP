const pool = require('../config/db');

// GET /api/inventory
const getInventory = async (req, res) => {
  const { search, category, location_id } = req.query;
  const { role, location_id: userLocation } = req.user;

  let query = `
    SELECT i.inventory_id, i.batch_id, i.current_quantity, i.reorder_point, 
           i.expiry_date, i.medicine_id,
           m.name AS medicine_name, m.category,
           l.name AS location_name, l.location_id,
           CASE
             WHEN i.current_quantity = 0 OR i.expiry_date < NOW() THEN 'Critical'
             WHEN i.current_quantity < i.reorder_point * 0.1 THEN 'Critical'
             WHEN i.current_quantity < i.reorder_point THEN 'Low Stock'
             ELSE 'Adequate'
           END AS status
    FROM inventory i
    JOIN medicines m ON i.medicine_id = m.medicine_id
    JOIN locations l ON i.location_id = l.location_id
    WHERE 1=1
  `;
  const params = [];
  let idx = 1;

  if (role === 'pharmacist') {
    query += ` AND i.location_id = $${idx++}`;
    params.push(userLocation);
  } else if (location_id) {
    query += ` AND i.location_id = $${idx++}`;
    params.push(location_id);
  }

  if (search) {
    query += ` AND m.name ILIKE $${idx++}`;
    params.push(`%${search}%`);
  }

  if (category) {
    query += ` AND m.category = $${idx++}`;
    params.push(category);
  }

  query += ' ORDER BY i.updated_at DESC';

  try {
    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// POST /api/inventory/add
const addBatch = async (req, res) => {
  const { medicine_id, batch_id, quantity, reorder_point, expiry_date, location_id } = req.body;
  const user_id = req.user.user_id;
  const { role, location_id: userLocation } = req.user;

  // Determine which location to use
  let targetLocation;
  if (role === 'admin') {
    // Admin can specify any location
    if (!location_id) {
      return res.status(400).json({ message: 'Please select a location' });
    }
    targetLocation = location_id;
  } else {
    // Pharmacist uses their own location
    targetLocation = userLocation;
  }

  try {
    // Check if batch_id already exists
    const existing = await pool.query('SELECT 1 FROM inventory WHERE batch_id = $1', [batch_id]);
    if (existing.rows.length > 0) {
      return res.status(400).json({ message: 'Batch ID already exists' });
    }

    const result = await pool.query(
      `INSERT INTO inventory (medicine_id, location_id, batch_id, current_quantity, reorder_point, expiry_date)
       VALUES ($1, $2, $3, $4, $5, $6) RETURNING *`,
      [medicine_id, targetLocation, batch_id, quantity, reorder_point, expiry_date]
    );

    await pool.query(
      `INSERT INTO transactions (inventory_id, user_id, type, quantity, notes)
       VALUES ($1, $2, 'Add', $3, 'New batch added')`,
      [result.rows[0].inventory_id, user_id, quantity]
    );

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error('Add batch error:', err.message);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// PUT /api/inventory/:id
const updateQuantity = async (req, res) => {
  const { id } = req.params;
  const { quantity, type, notes } = req.body;
  const user_id = req.user.user_id;

  try {
    const result = await pool.query(
      'UPDATE inventory SET current_quantity = $1, updated_at = NOW() WHERE inventory_id = $2 RETURNING *',
      [quantity, id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Inventory not found' });
    }

    await pool.query(
      `INSERT INTO transactions (inventory_id, user_id, type, quantity, notes)
       VALUES ($1, $2, $3, $4, $5)`,
      [id, user_id, type || 'Adjustment', quantity, notes || '']
    );

    res.json(result.rows[0]);
  } catch (err) {
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// GET /api/inventory/medicines
const getMedicines = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM medicines ORDER BY name');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// GET /api/inventory/locations
const getLocations = async (req, res) => {
  try {
    const result = await pool.query('SELECT * FROM locations ORDER BY name');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
};

// DELETE /api/inventory/:id
const deleteInventory = async (req, res) => {
  const { id } = req.params;
  const user_id = req.user.user_id;
  const { role, location_id: userLocation } = req.user;

  try {
    const checkResult = await pool.query(
      'SELECT * FROM inventory WHERE inventory_id = $1',
      [id]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({ message: 'Inventory item not found' });
    }

    const item = checkResult.rows[0];

    if (role === 'pharmacist' && item.location_id !== userLocation) {
      return res.status(403).json({ message: 'You can only delete items from your location' });
    }

    await pool.query('DELETE FROM inventory WHERE inventory_id = $1', [id]);

    await pool.query(
      `INSERT INTO transactions (inventory_id, user_id, type, quantity, notes)
       VALUES ($1, $2, 'Delete', 0, 'Item deleted from inventory')`,
      [id, user_id]
    );

    res.json({ message: 'Item deleted successfully' });
  } catch (err) {
    console.error('Delete error:', err.message);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

// PUT /api/inventory/:id/subtract
const subtractQuantity = async (req, res) => {
  const { id } = req.params;
  const { quantity, notes } = req.body;
  const user_id = req.user.user_id;

  if (!quantity || quantity <= 0) {
    return res.status(400).json({ message: 'Please enter a valid quantity to subtract' });
  }

  try {
    const checkResult = await pool.query(
      'SELECT * FROM inventory WHERE inventory_id = $1',
      [id]
    );

    if (checkResult.rows.length === 0) {
      return res.status(404).json({ message: 'Inventory item not found' });
    }

    const item = checkResult.rows[0];

    if (item.current_quantity < quantity) {
      return res.status(400).json({ 
        message: `Not enough stock. Available: ${item.current_quantity}, Requested: ${quantity}` 
      });
    }

    const newQuantity = item.current_quantity - quantity;
    const result = await pool.query(
      'UPDATE inventory SET current_quantity = $1, updated_at = NOW() WHERE inventory_id = $2 RETURNING *',
      [newQuantity, id]
    );

    await pool.query(
      `INSERT INTO transactions (inventory_id, user_id, type, quantity, notes)
       VALUES ($1, $2, 'Subtract', $3, $4)`,
      [id, user_id, quantity, notes || 'Medicine dispensed']
    );

    res.json(result.rows[0]);
  } catch (err) {
    console.error('Subtract error:', err.message);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
};

module.exports = { 
  getInventory, 
  addBatch, 
  updateQuantity, 
  getMedicines, 
  getLocations,
  deleteInventory,
  subtractQuantity
};