const express = require('express');
const router = express.Router();
const db = require('../db');

// ─── Helper: get or create single-row settings ───────────────────────────────
const getSettings = async (tableName) => {
  const res = await db.query(`SELECT * FROM ${tableName} LIMIT 1`);
  return res.rows[0] || null;
};

const upsertSettings = async (tableName, data) => {
  const existing = await db.query(`SELECT id FROM ${tableName} LIMIT 1`);
  if (existing.rows.length === 0) {
    const cols = Object.keys(data).join(', ');
    const vals = Object.values(data);
    const placeholders = vals.map((_, i) => `$${i + 1}`).join(', ');
    await db.query(`INSERT INTO ${tableName} (${cols}) VALUES (${placeholders})`, vals);
  } else {
    const id = existing.rows[0].id;
    const sets = Object.keys(data).map((k, i) => `${k} = $${i + 1}`).join(', ');
    const vals = [...Object.values(data), id];
    await db.query(`UPDATE ${tableName} SET ${sets} WHERE id = $${vals.length}`, vals);
  }
};

// ══════════════════════════════════════════════
//  BUSINESS PROFILE  /api/settings/profile
// ══════════════════════════════════════════════
router.get('/profile', async (req, res) => {
  try {
    const data = await getSettings('company_settings');
    res.json(data || {});
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

router.post('/profile', async (req, res) => {
  try {
    const { business_name, gstin, phone, email, website, address, city, state, pincode, logo_url, referral_coins, credit_limit, per_order_coins } = req.body;
    await upsertSettings('company_settings', { business_name, gstin, phone, email, website, address, city, state, pincode, logo_url, referral_coins, credit_limit, per_order_coins });
    res.json({ success: true });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════
//  DELIVERY SETTINGS  /api/settings/delivery
// ══════════════════════════════════════════════
router.get('/delivery', async (req, res) => {
  try {
    const data = await getSettings('delivery_settings');
    res.json(data || {});
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/delivery', async (req, res) => {
  try {
    const fields = req.body;
    await upsertSettings('delivery_settings', fields);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════
//  INVENTORY SETTINGS  /api/settings/inventory
// ══════════════════════════════════════════════
router.get('/inventory', async (req, res) => {
  try {
    const data = await getSettings('inventory_settings');
    res.json(data || {});
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/inventory', async (req, res) => {
  try {
    await upsertSettings('inventory_settings', req.body);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════
//  ORDER RULES  /api/settings/orders
// ══════════════════════════════════════════════
router.get('/orders', async (req, res) => {
  try {
    const data = await getSettings('order_settings');
    res.json(data || {});
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/orders', async (req, res) => {
  try {
    await upsertSettings('order_settings', req.body);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════
//  PAYMENT SETTINGS  /api/settings/payments
// ══════════════════════════════════════════════
router.get('/payments', async (req, res) => {
  try {
    const data = await getSettings('payment_settings');
    res.json(data || {});
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/payments', async (req, res) => {
  try {
    await upsertSettings('payment_settings', req.body);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════
//  LOYALTY & CREDIT  /api/settings/loyalty
// ══════════════════════════════════════════════
router.get('/loyalty', async (req, res) => {
  try {
    const data = await getSettings('loyalty_settings');
    res.json(data || {});
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/loyalty', async (req, res) => {
  try {
    await upsertSettings('loyalty_settings', req.body);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════
//  NOTIFICATION SETTINGS  /api/settings/notifications
// ══════════════════════════════════════════════
router.get('/notifications', async (req, res) => {
  try {
    const data = await getSettings('notification_settings');
    res.json(data || {});
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/notifications', async (req, res) => {
  try {
    await upsertSettings('notification_settings', req.body);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════
//  TAX & GST  /api/settings/tax
// ══════════════════════════════════════════════
router.get('/tax', async (req, res) => {
  try {
    const data = await getSettings('tax_settings');
    res.json(data || {});
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/tax', async (req, res) => {
  try {
    await upsertSettings('tax_settings', req.body);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════
//  SECURITY SETTINGS  /api/settings/security
// ══════════════════════════════════════════════
router.get('/security', async (req, res) => {
  try {
    const data = await getSettings('security_settings');
    // Never return password fields
    res.json(data || {});
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/security', async (req, res) => {
  try {
    await upsertSettings('security_settings', req.body);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

// ══════════════════════════════════════════════
//  ROLES  /api/settings/roles  (read admins table)
// ══════════════════════════════════════════════
router.get('/roles', async (req, res) => {
  try {
    const res2 = await db.query('SELECT id, name, email, role, created_at FROM admins ORDER BY id');
    res.json(res2.rows);
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

router.post('/roles', async (req, res) => {
  try {
    const { id, role } = req.body;
    await db.query('UPDATE admins SET role = $1 WHERE id = $2', [role, id]);
    res.json({ success: true });
  } catch (err) {
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
