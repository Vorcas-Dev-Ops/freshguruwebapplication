const express = require('express');
const router = express.Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const nodemailer = require('nodemailer');
const db = require('../db');

// Login Route
router.post('/login', async (req, res) => {
  const { email, password } = req.body;

  try {
    const result = await db.query('SELECT * FROM admins WHERE email = $1', [email]);
    
    if (result.rows.length === 0) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    const admin = result.rows[0];
    const isMatch = await bcrypt.compare(password, admin.password);

    if (!isMatch) {
      return res.status(401).json({ message: 'Invalid credentials' });
    }

    // Create login log
    const logResult = await db.query(
      'INSERT INTO admin_logs (admin_id) VALUES ($1) RETURNING id',
      [admin.id]
    );
    const logId = logResult.rows[0].id;

    // Generate JWT
    const token = jwt.sign(
      { id: admin.id, email: admin.email, name: admin.name, logId },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      token,
      admin: {
        id: admin.id,
        email: admin.email,
        name: admin.name,
        role: admin.role,
        image_url: admin.image_url
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Logout Route
router.post('/logout', async (req, res) => {
  const { token } = req.body;

  if (!token) {
    return res.status(400).json({ message: 'Token is required' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const logId = decoded.logId;

    if (logId) {
      await db.query(
        'UPDATE admin_logs SET logout_time = CURRENT_TIMESTAMP WHERE id = $1',
        [logId]
      );
    }

    res.json({ message: 'Logged out successfully' });
  } catch (err) {
    console.error('Logout error:', err);
    // Even if token verification fails, we return success as the client will clear the token anyway
    res.json({ message: 'Logged out' });
  }
});

// Verify Token Route
router.get('/verify', async (req, res) => {
  const token = req.headers['authorization']?.split(' ')[1];

  if (!token) {
    return res.status(401).json({ message: 'No token provided' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const result = await db.query('SELECT id, email, name, role, image_url FROM admins WHERE id = $1', [decoded.id]);
    
    if (result.rows.length === 0) {
      return res.status(401).json({ message: 'User no longer exists' });
    }

    res.json({ admin: result.rows[0] });
  } catch (err) {
    res.status(401).json({ message: 'Invalid token' });
  }
});

// Update Profile Route (Protected)
const authMiddleware = require('../middleware/auth');
router.put('/profile', authMiddleware, async (req, res) => {
  const { name, image_url } = req.body;
  try {
    const result = await db.query(
      'UPDATE admins SET name = $1, image_url = $2 WHERE id = $3 RETURNING id, email, name, role, image_url',
      [name, image_url, req.admin.id]
    );
    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Forgot Password Route
router.post('/forgot-password', async (req, res) => {
  const { email } = req.body;

  try {
    const result = await db.query('SELECT id, email, name FROM admins WHERE email = $1', [email]);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'No admin found with that email' });
    }

    const admin = result.rows[0];

    // Generate stateless reset token valid for 15 mins
    const resetToken = jwt.sign(
      { id: admin.id, email: admin.email, action: 'reset_password' },
      process.env.JWT_SECRET,
      { expiresIn: '15m' }
    );

    const resetUrl = `http://localhost:5175/reset-password?token=${resetToken}`;

    // Setup Ethereal Email (for development)
    const testAccount = await nodemailer.createTestAccount();
    const transporter = nodemailer.createTransport({
      host: "smtp.ethereal.email",
      port: 587,
      secure: false, 
      auth: {
        user: testAccount.user,
        pass: testAccount.pass,
      },
    });

    const info = await transporter.sendMail({
      from: '"FreshGuru Admin" <no-reply@freshguru.com>',
      to: admin.email,
      subject: "Password Reset Request",
      html: `
        <h3>Hello ${admin.name},</h3>
        <p>You requested a password reset. Please click the link below to reset your password. This link is valid for 15 minutes.</p>
        <a href="${resetUrl}">Reset Password</a>
        <p>If you did not request this, please ignore this email.</p>
      `,
    });

    console.log("Password reset email preview URL: %s", nodemailer.getTestMessageUrl(info));

    res.json({ message: 'Password reset link sent to your email.', resetUrl, previewUrl: nodemailer.getTestMessageUrl(info) });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error while sending reset email.' });
  }
});

// Reset Password Route
router.post('/reset-password', async (req, res) => {
  const { token, newPassword } = req.body;

  if (!token || !newPassword) {
    return res.status(400).json({ message: 'Token and new password are required' });
  }

  // Password Complexity Validation: min 8 chars, 1 uppercase, 1 lowercase, 1 number
  const passwordRegex = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;
  if (!passwordRegex.test(newPassword)) {
    return res.status(400).json({ message: 'Password must be at least 8 characters long and contain at least one uppercase letter, one lowercase letter, and one number.' });
  }

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (decoded.action !== 'reset_password') {
      return res.status(400).json({ message: 'Invalid token action' });
    }

    // Hash the new password
    const salt = await bcrypt.genSalt(10);
    const hashedPassword = await bcrypt.hash(newPassword, salt);

    // Update password
    await db.query('UPDATE admins SET password = $1 WHERE id = $2', [hashedPassword, decoded.id]);

    res.json({ message: 'Password has been reset successfully. You can now login.' });
  } catch (err) {
    console.error(err);
    if (err.name === 'TokenExpiredError') {
      return res.status(401).json({ message: 'Reset link has expired. Please request a new one.' });
    }
    res.status(400).json({ message: 'Invalid reset link' });
  }
});

module.exports = router;
