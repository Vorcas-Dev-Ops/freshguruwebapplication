const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');

// Update driver location
router.post('/', auth, async (req, res) => {
  const { latitude, longitude } = req.body;

  if (latitude === undefined || longitude === undefined) {
    return res.status(400).json({ message: 'Latitude and longitude are required' });
  }

  try {
    const result = await db.query(
      'INSERT INTO driver_locations (driver_id, latitude, longitude) VALUES ($1, $2, $3) RETURNING *',
      [req.user.id, latitude, longitude]
    );

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Get latest location for a specific driver (for Admin panel)
router.get('/:driverId', auth, async (req, res) => {
  try {
    const result = await db.query(
      'SELECT * FROM driver_locations WHERE driver_id = $1 ORDER BY timestamp DESC LIMIT 1',
      [req.params.driverId]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Location not found' });
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
