const cron = require('node-cron');
const pool = require('../config/db');

const runShortageCheck = async () => {
  console.log(`[${new Date().toISOString()}] Running shortage check...`);

  try {
    const result = await pool.query(`
      SELECT i.inventory_id, i.medicine_id, i.location_id, i.current_quantity,
             i.reorder_point, i.expiry_date,
             m.name AS medicine_name, l.name AS location_name
      FROM inventory i
      JOIN medicines m ON i.medicine_id = m.medicine_id
      JOIN locations l ON i.location_id = l.location_id
      WHERE i.current_quantity <= i.reorder_point
        OR i.expiry_date <= NOW() + INTERVAL '30 days'
    `);

    console.log(`📊 Found ${result.rows.length} items needing alerts`);

    for (const row of result.rows) {
      try {
        const existing = await pool.query(
          'SELECT 1 FROM alerts WHERE inventory_id = $1 AND status = $2',
          [row.inventory_id, 'Pending']
        );

        if (existing.rows.length > 0) continue;

        let severity = 'Warning';
        let message = '';

        if (row.current_quantity === 0 || row.expiry_date < new Date()) {
          severity = 'Critical';
          message = `${row.medicine_name} at ${row.location_name}: OUT OF STOCK or EXPIRED`;
        } else if (row.current_quantity < row.reorder_point * 0.1) {
          severity = 'Critical';
          message = `${row.medicine_name} at ${row.location_name}: critically low (${row.current_quantity} remaining)`;
        } else if (row.current_quantity < row.reorder_point) {
          severity = 'Low';
          message = `${row.medicine_name} at ${row.location_name}: below reorder point (${row.current_quantity}/${row.reorder_point})`;
        } else {
          const daysLeft = Math.ceil((new Date(row.expiry_date) - new Date()) / (1000 * 60 * 60 * 24));
          message = `${row.medicine_name} at ${row.location_name}: expiring in ${daysLeft} days`;
        }

        await pool.query(
          `INSERT INTO alerts (medicine_id, location_id, inventory_id, severity, status, message)
           VALUES ($1, $2, $3, $4, 'Pending', $5)`,
          [row.medicine_id, row.location_id, row.inventory_id, severity, message]
        );
      } catch (err) {
        console.error('❌ Error creating alert for row:', row.inventory_id, err.message);
      }
    }

    console.log(`✅ Shortage check complete. Processed ${result.rows.length} items.`);
  } catch (err) {
    console.error('❌ Shortage check error:', err.message);
  }
};

const startShortageChecker = () => {
  cron.schedule('0 */6 * * *', runShortageCheck);
  console.log('⏰ Shortage checker scheduled (every 6 hours)');
  runShortageCheck();
};

module.exports = { startShortageChecker };