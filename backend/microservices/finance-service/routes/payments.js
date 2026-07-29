const express = require('express');
const router = express.Router();
const db = require('../db');
const authMiddleware = require('../middleware/auth');
const crypto = require('crypto');
const Razorpay = require('razorpay');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const uploadPath = path.join(__dirname, '../uploads/qr');
    if (!fs.existsSync(uploadPath)) {
      fs.mkdirSync(uploadPath, { recursive: true });
    }
    cb(null, uploadPath);
  },
  filename: (req, file, cb) => {
    cb(null, `qr_${Date.now()}${path.extname(file.originalname)}`);
  }
});
const upload = multer({ storage });

// AES Encrypt/Decrypt helpers
const getEncryptionKey = () => {
  const keyHex = process.env.BACKUP_ENCRYPTION_KEY || process.env.PAYMENT_ENCRYPTION_KEY;
  if (!keyHex) throw new Error('Encryption key missing');
  return Buffer.from(keyHex, 'hex');
};

const encrypt = (text) => {
  if (!text) return text;
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', getEncryptionKey(), iv);
  let encrypted = cipher.update(text, 'utf8', 'hex');
  encrypted += cipher.final('hex');
  return `${iv.toString('hex')}:${encrypted}`;
};

const decrypt = (text) => {
  if (!text) return text;
  const [ivHex, encrypted] = text.split(':');
  if (!ivHex || !encrypted) return text;
  const iv = Buffer.from(ivHex, 'hex');
  const decipher = crypto.createDecipheriv('aes-256-cbc', getEncryptionKey(), iv);
  let decrypted = decipher.update(encrypted, 'hex', 'utf8');
  decrypted += decipher.final('utf8');
  return decrypted;
};

// ------------------------------------------------------------------
// SETTINGS APIs
// ------------------------------------------------------------------

router.get('/settings', authMiddleware, async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM payment_settings LIMIT 1');
    if (result.rows.length === 0) return res.json({});
    const settings = result.rows[0];
    
    // Decrypt the secret before sending (or mask it if preferred, but since it's admin portal, we can send it or just mask it. Let's send masked unless they want to see it, actually let's just send it decrypted for the admin UI to edit).
    if (settings.razorpay_secret) {
      settings.razorpay_secret = decrypt(settings.razorpay_secret);
    }
    res.json(settings);
  } catch (err) {
    console.error('Error fetching payment settings:', err);
    res.status(500).json({ message: 'Error fetching settings' });
  }
});

router.put('/settings', authMiddleware, async (req, res) => {
  const { 
    cod_enabled, credit_enabled, razorpay_enabled, upi_enabled, 
    razorpay_key_id, razorpay_secret, business_name, upi_id 
  } = req.body;

  try {
    const encSecret = razorpay_secret ? encrypt(razorpay_secret) : null;

    const result = await db.query(
      `UPDATE payment_settings SET 
        cod_enabled = $1, credit_enabled = $2, razorpay_enabled = $3, upi_enabled = $4,
        razorpay_key_id = $5, razorpay_secret = $6, business_name = $7, upi_id = $8,
        updated_at = CURRENT_TIMESTAMP
       RETURNING *`,
      [cod_enabled, credit_enabled, razorpay_enabled, upi_enabled, razorpay_key_id, encSecret, business_name, upi_id]
    );
    
    if (req.io) {
      req.io.emit('paymentSettingsUpdated');
    }
    
    res.json({ message: 'Payment settings updated successfully' });
  } catch (err) {
    console.error('Error updating payment settings:', err);
    res.status(500).json({ message: 'Error updating payment settings' });
  }
});

router.post('/settings/upload-qr', authMiddleware, upload.single('qr_image'), async (req, res) => {
  try {
    if (!req.file) return res.status(400).json({ message: 'No file uploaded' });
    const qrUrl = `/uploads/qr/${req.file.filename}`;
    
    await db.query('UPDATE payment_settings SET qr_image_url = $1, updated_at = CURRENT_TIMESTAMP', [qrUrl]);
    
    if (req.io) {
      req.io.emit('paymentSettingsUpdated');
    }
    
    res.json({ message: 'QR Code uploaded', qr_image_url: qrUrl });
  } catch (err) {
    console.error('Error uploading QR code:', err);
    res.status(500).json({ message: 'Error uploading QR code' });
  }
});

// ------------------------------------------------------------------
// RAZORPAY & CHECKOUT APIs
// ------------------------------------------------------------------

router.post('/create-order', authMiddleware, async (req, res) => {
  const { amount, receipt } = req.body;
  
  try {
    const settingsRes = await db.query('SELECT razorpay_key_id, razorpay_secret, razorpay_enabled FROM payment_settings LIMIT 1');
    if (settingsRes.rows.length === 0 || !settingsRes.rows[0].razorpay_enabled) {
      return res.status(400).json({ message: 'Razorpay payments are disabled.' });
    }
    
    const settings = settingsRes.rows[0];
    const rzp = new Razorpay({
      key_id: settings.razorpay_key_id,
      key_secret: decrypt(settings.razorpay_secret)
    });

    const order = await rzp.orders.create({
      amount: Math.round(amount * 100), // convert to paise
      currency: 'INR',
      receipt: receipt || `rcpt_${Date.now()}`
    });

    res.json(order);
  } catch (err) {
    console.error('Error creating Razorpay order:', err);
    res.status(500).json({ message: 'Failed to create Razorpay order' });
  }
});

router.post('/verify', authMiddleware, async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, order_id, invoice_id, customer_id, amount } = req.body;

  try {
    const settingsRes = await db.query('SELECT razorpay_secret FROM payment_settings LIMIT 1');
    const secret = decrypt(settingsRes.rows[0].razorpay_secret);

    const generated_signature = crypto
      .createHmac('sha256', secret)
      .update(`${razorpay_order_id}|${razorpay_payment_id}`)
      .digest('hex');

    if (generated_signature !== razorpay_signature) {
      return res.status(400).json({ message: 'Invalid payment signature' });
    }

    // Save history
    await db.query(
      `INSERT INTO payment_history 
        (order_id, invoice_id, customer_id, payment_method, razorpay_order_id, razorpay_payment_id, transaction_status, amount)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
      [order_id, invoice_id, customer_id, 'Razorpay', razorpay_order_id, razorpay_payment_id, 'Success', amount]
    );

    if (req.io) {
      req.io.emit('paymentSuccess', { invoice_id, razorpay_payment_id });
    }

    res.json({ message: 'Payment verified successfully' });
  } catch (err) {
    console.error('Error verifying payment:', err);
    res.status(500).json({ message: 'Payment verification failed' });
  }
});

module.exports = router;
