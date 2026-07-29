const express = require('express');
const router = express.Router();
const db = require('../db');
const authMiddleware = require('../middleware/auth');

// ------------------------------------------------------------------
// SECURITY SETTINGS APIs
// ------------------------------------------------------------------

router.get('/settings', authMiddleware, async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM security_settings LIMIT 1');
    res.json(result.rows[0] || {});
  } catch (err) {
    console.error('Error fetching security settings:', err);
    res.status(500).json({ message: 'Error fetching settings' });
  }
});

router.put('/settings', authMiddleware, async (req, res) => {
  const { 
    two_factor, session_timeout, login_history, device_tracking, 
    session_timeout_mins, min_password_length, max_login_attempts, lockout_duration_mins
  } = req.body;

  try {
    await db.query(
      `UPDATE security_settings SET 
        two_factor = $1, session_timeout = $2, login_history = $3, device_tracking = $4,
        session_timeout_mins = $5, min_password_length = $6, max_login_attempts = $7, lockout_duration_mins = $8,
        updated_at = CURRENT_TIMESTAMP
       RETURNING *`,
      [two_factor, session_timeout, login_history, device_tracking, session_timeout_mins, min_password_length, max_login_attempts, lockout_duration_mins]
    );
    
    // We emit an event so any connected clients could theoretically hot-reload security rules
    if (req.io) {
      req.io.emit('securitySettingsUpdated');
    }
    
    res.json({ message: 'Security settings updated successfully' });
  } catch (err) {
    console.error('Error updating security settings:', err);
    res.status(500).json({ message: 'Error updating security settings' });
  }
});

// ------------------------------------------------------------------
// ACTIVE SESSIONS & HISTORY APIs
// ------------------------------------------------------------------

router.get('/sessions', authMiddleware, async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM active_sessions WHERE is_active = TRUE ORDER BY last_activity DESC');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching active sessions' });
  }
});

router.delete('/session/:id', authMiddleware, async (req, res) => {
  try {
    const { id } = req.params;
    const sessionRes = await db.query('UPDATE active_sessions SET is_active = FALSE WHERE session_id = $1 RETURNING jwt_token', [id]);
    
    if (sessionRes.rows.length > 0 && req.io) {
      // Force logout the specific token via socket
      req.io.emit('forceLogout', { token: sessionRes.rows[0].jwt_token });
    }
    res.json({ message: 'Session terminated successfully' });
  } catch (err) {
    res.status(500).json({ message: 'Error terminating session' });
  }
});

router.get('/login-history', authMiddleware, async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM login_history ORDER BY login_time DESC LIMIT 50');
    res.json(result.rows);
  } catch (err) {
    res.status(500).json({ message: 'Error fetching login history' });
  }
});

module.exports = router;
