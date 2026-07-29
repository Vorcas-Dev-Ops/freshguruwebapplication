const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const db = require('../db');
const auth = require('../middleware/auth');
const bcrypt = require('bcryptjs');

// Driver Login using Username/Email/Phone and Password
router.post('/auth/login', async (req, res) => {
  const { identifier, password } = req.body;

  try {
    if (!identifier || !password) {
      return res.status(400).json({ message: 'Identifier (Username/Email/Phone) and Password are required' });
    }

    let formattedMobile = identifier;
    if (!formattedMobile.startsWith('+91') && formattedMobile.length === 10 && /^\d+$/.test(formattedMobile)) {
      formattedMobile = '+91' + formattedMobile;
    }

    const result = await db.query(
      'SELECT * FROM drivers WHERE email = $1 OR contact = $1 OR contact = $2 OR username = $1',
      [identifier, formattedMobile]
    );

    if (result.rows.length === 0) {
      return res.status(401).json({ message: 'Invalid credentials. Driver not found.' });
    }

    const driver = result.rows[0];

    // Verify Password
    const isMatch = await bcrypt.compare(password, driver.password);
    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials. Incorrect password.' });
    }

    // Reuse the exact same JWT format as existing /api/drivers/login
    const token = jwt.sign(
      { id: driver.id, driverId: driver.driver_id, role: 'driver' },
      process.env.JWT_SECRET || 'secretkey',
      { expiresIn: '30d' }
    );

    res.json({
      token,
      driver: {
        id: driver.id,
        driverId: driver.driver_id,
        name: driver.name,
        email: driver.email,
        contact: driver.contact,
        vehicleType: driver.vehicle_type,
        imageUrl: driver.image_url,
        status: driver.status
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Verify OTP - effectively the same for now
router.post('/auth/verify-otp', async (req, res) => {
  const { mobile_number, otp } = req.body;
  
  if (otp !== '1234') {
    return res.status(401).json({ message: 'Invalid OTP' });
  }
  
  res.json({ message: 'OTP Verified successfully' });
});

// Get Profile
router.get('/profile', auth, async (req, res) => {
  try {
    const result = await db.query(
      'SELECT id, driver_id, name, status, vehicle, vehicle_type, contact, total_orders, rating, image_url, email FROM drivers WHERE id = $1',
      [req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Driver not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update Status (Online/Offline)
router.patch('/status', auth, async (req, res) => {
  const { status } = req.body; // 'Active' or 'Inactive' (or 'Offline')

  try {
    const result = await db.query(
      'UPDATE drivers SET status = $1 WHERE id = $2 RETURNING id, status',
      [status, req.user.id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Driver not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
