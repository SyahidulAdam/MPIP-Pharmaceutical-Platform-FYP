const router = require('express').Router();
const pool = require('../config/db');
const { verifyToken } = require('../middleware/authMiddleware');

// GET /api/transfers/surplus - Get surplus from OTHER locations
router.get('/surplus', verifyToken, async (req, res) => {
  const { role, location_id: userLocation } = req.user;

  try {
    let query = `
      SELECT 
        i.inventory_id,
        i.medicine_id,
        i.current_quantity,
        i.reorder_point,
        i.location_id,
        i.batch_id,
        i.expiry_date,
        m.name AS medicine_name,
        m.category,
        l.name AS location_name,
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
      query += ` AND i.location_id != $${idx++}`;
      params.push(userLocation);
    }

    query += ` AND i.current_quantity > i.reorder_point * 2`;
    query += ` ORDER BY l.name, m.name`;

    const result = await pool.query(query, params);
    res.json(result.rows);
  } catch (err) {
    console.error('Surplus query error:', err.message);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// POST /api/transfers/request - Create a transfer request
router.post('/request', verifyToken, async (req, res) => {
  const { inventory_id, medicine_id, medicine_name, recipient_location_id, quantity_requested } = req.body;
  const user_id = req.user.user_id;
  const requester_location_id = req.user.location_id;

  console.log('📦 Received transfer request:', req.body);

  if (!inventory_id) {
    return res.status(400).json({ message: 'Missing inventory_id' });
  }
  if (!medicine_id) {
    return res.status(400).json({ message: 'Missing medicine_id' });
  }
  if (!recipient_location_id) {
    return res.status(400).json({ message: 'Missing recipient_location_id' });
  }
  if (!quantity_requested) {
    return res.status(400).json({ message: 'Missing quantity_requested' });
  }

  if (quantity_requested <= 0) {
    return res.status(400).json({ message: 'Quantity must be greater than 0' });
  }

  try {
    const inventoryCheck = await pool.query(
      'SELECT current_quantity FROM inventory WHERE inventory_id = $1',
      [inventory_id]
    );

    if (inventoryCheck.rows.length === 0) {
      return res.status(404).json({ message: 'Inventory item not found' });
    }

    if (inventoryCheck.rows[0].current_quantity < quantity_requested) {
      return res.status(400).json({ 
        message: `Not enough stock. Available: ${inventoryCheck.rows[0].current_quantity}` 
      });
    }

    const existingRequest = await pool.query(
      `SELECT transfer_id FROM transfers 
       WHERE inventory_id = $1 AND status = 'Pending' AND recipient_location_id = $2`,
      [inventory_id, recipient_location_id]
    );

    if (existingRequest.rows.length > 0) {
      return res.status(400).json({ message: 'A pending request already exists for this item' });
    }

    const result = await pool.query(
      `INSERT INTO transfers 
       (requester_location_id, recipient_location_id, inventory_id, medicine_id, medicine_name, quantity_requested, requested_by, status)
       VALUES ($1, $2, $3, $4, $5, $6, $7, 'Pending')
       RETURNING *`,
      [requester_location_id, recipient_location_id, inventory_id, medicine_id, medicine_name, quantity_requested, user_id]
    );

    console.log('✅ Transfer request created:', result.rows[0]);
    res.status(201).json({ 
      message: 'Transfer request sent successfully',
      transfer: result.rows[0]
    });
  } catch (err) {
    console.error('❌ Request transfer error:', err.message);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET /api/transfers/pending - Get pending transfers for recipient
router.get('/pending', verifyToken, async (req, res) => {
  const { location_id } = req.user;

  try {
    const result = await pool.query(
      `SELECT 
        t.transfer_id,
        t.medicine_name,
        t.quantity_requested,
        t.status,
        t.created_at,
        rl.name AS requester_location,
        tl.name AS recipient_location,
        t.inventory_id,
        t.medicine_id,
        t.requester_location_id,
        t.recipient_location_id
       FROM transfers t
       JOIN locations rl ON t.requester_location_id = rl.location_id
       JOIN locations tl ON t.recipient_location_id = tl.location_id
       WHERE t.recipient_location_id = $1 AND t.status = 'Pending'
       ORDER BY t.created_at DESC`,
      [location_id]
    );

    res.json(result.rows);
  } catch (err) {
    console.error('Get pending transfers error:', err.message);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET /api/transfers/outgoing - Get transfer requests sent by user
router.get('/outgoing', verifyToken, async (req, res) => {
  const { location_id } = req.user;

  try {
    const result = await pool.query(
      `SELECT 
        t.transfer_id,
        t.medicine_name,
        t.quantity_requested,
        t.quantity_sent,
        t.status,
        t.created_at,
        rl.name AS requester_location,
        tl.name AS recipient_location
       FROM transfers t
       JOIN locations rl ON t.requester_location_id = rl.location_id
       JOIN locations tl ON t.recipient_location_id = tl.location_id
       WHERE t.requester_location_id = $1
       ORDER BY t.created_at DESC`,
      [location_id]
    );

    res.json(result.rows);
  } catch (err) {
    console.error('Get outgoing transfers error:', err.message);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// PUT /api/transfers/:id/respond - Respond to a transfer request
router.put('/:id/respond', verifyToken, async (req, res) => {
  const { id } = req.params;
  const { action, quantity_sent } = req.body;
  const user_id = req.user.user_id;
  const recipient_location_id = req.user.location_id;

  if (!action || (action !== 'complete' && action !== 'reject')) {
    return res.status(400).json({ message: 'Invalid action. Use "complete" or "reject"' });
  }

  try {
    const transferResult = await pool.query(
      `SELECT * FROM transfers WHERE transfer_id = $1`,
      [id]
    );

    if (transferResult.rows.length === 0) {
      return res.status(404).json({ message: 'Transfer request not found' });
    }

    const transfer = transferResult.rows[0];

    if (transfer.recipient_location_id !== recipient_location_id) {
      return res.status(403).json({ message: 'You are not authorized to respond to this request' });
    }

    if (transfer.status !== 'Pending') {
      return res.status(400).json({ message: `This request is already ${transfer.status}` });
    }

    if (action === 'reject') {
      await pool.query(
        `UPDATE transfers 
         SET status = 'Rejected', responded_by = $1, updated_at = NOW()
         WHERE transfer_id = $2`,
        [user_id, id]
      );
      return res.json({ message: 'Transfer request rejected' });
    }

    if (action === 'complete') {
      if (!quantity_sent || quantity_sent <= 0) {
        return res.status(400).json({ message: 'Please enter a valid quantity to send' });
      }

      const inventoryCheck = await pool.query(
        'SELECT current_quantity FROM inventory WHERE inventory_id = $1',
        [transfer.inventory_id]
      );

      if (inventoryCheck.rows.length === 0) {
        return res.status(404).json({ message: 'Inventory item not found' });
      }

      if (inventoryCheck.rows[0].current_quantity < quantity_sent) {
        return res.status(400).json({ 
          message: `Not enough stock. Available: ${inventoryCheck.rows[0].current_quantity}` 
        });
      }

      const client = await pool.connect();

      try {
        await client.query('BEGIN');

        await client.query(
          'UPDATE inventory SET current_quantity = current_quantity - $1, updated_at = NOW() WHERE inventory_id = $2',
          [quantity_sent, transfer.inventory_id]
        );

        const requesterInventory = await client.query(
          'SELECT inventory_id FROM inventory WHERE medicine_id = $1 AND location_id = $2',
          [transfer.medicine_id, transfer.requester_location_id]
        );

        if (requesterInventory.rows.length > 0) {
          await client.query(
            'UPDATE inventory SET current_quantity = current_quantity + $1, updated_at = NOW() WHERE inventory_id = $2',
            [quantity_sent, requesterInventory.rows[0].inventory_id]
          );
        } else {
          const originalInventory = await client.query(
            'SELECT medicine_id, reorder_point, expiry_date FROM inventory WHERE inventory_id = $1',
            [transfer.inventory_id]
          );

          await client.query(
            `INSERT INTO inventory (medicine_id, location_id, batch_id, current_quantity, reorder_point, expiry_date)
             VALUES ($1, $2, $3, $4, $5, $6)`,
            [
              transfer.medicine_id,
              transfer.requester_location_id,
              `TRANSFER-${Date.now()}`,
              quantity_sent,
              originalInventory.rows[0].reorder_point || 50,
              originalInventory.rows[0].expiry_date || '2027-12-31'
            ]
          );
        }

        await client.query(
          `INSERT INTO transactions (inventory_id, user_id, type, quantity, notes)
           VALUES ($1, $2, 'Transfer_Out', $3, $4)`,
          [transfer.inventory_id, user_id, quantity_sent, `Transfer to location ${transfer.requester_location_id}`]
        );

        await client.query(
          `UPDATE transfers 
           SET status = 'Completed', responded_by = $1, quantity_sent = $2, updated_at = NOW()
           WHERE transfer_id = $3`,
          [user_id, quantity_sent, id]
        );

        await client.query('COMMIT');
        res.json({ message: `Transfer completed: ${quantity_sent} units sent` });
      } catch (err) {
        await client.query('ROLLBACK');
        console.error('❌ Transfer transaction error:', err.message);
        throw err;
      } finally {
        client.release();
      }
    }
  } catch (err) {
    console.error('❌ Respond to transfer error:', err.message);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

// GET /api/transfers/count - Get pending transfer count for recipient
router.get('/count', verifyToken, async (req, res) => {
  const { location_id } = req.user;

  try {
    const result = await pool.query(
      `SELECT COUNT(*) FROM transfers WHERE recipient_location_id = $1 AND status = 'Pending'`,
      [location_id]
    );
    res.json({ count: parseInt(result.rows[0].count) });
  } catch (err) {
    console.error('Get transfer count error:', err.message);
    res.status(500).json({ message: 'Server error', error: err.message });
  }
});

module.exports = router;