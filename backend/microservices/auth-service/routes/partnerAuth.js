const express = require('express');
const router = express.Router();
const jwt = require('jsonwebtoken');
const db = require('../db');

// Helper to generate FG-XXXXX ID
const generatePartnerId = () => {
  return 'FG-' + Math.floor(10000 + Math.random() * 90000);
};

// Request OTP
router.post('/request-otp', async (req, res) => {
  const { phone } = req.body;
  if (!phone) {
    return res.status(400).json({ message: 'Phone number is required' });
  }

  // Hardcoded OTP for development/testing
  const code = '1234';
  const expiresAt = new Date(Date.now() + 10 * 60000); // 10 minutes from now

  try {
    await db.query(
      'INSERT INTO otps (phone, code, expires_at) VALUES ($1, $2, $3)',
      [phone, code, expiresAt]
    );

    // In a real application, you would integrate an SMS gateway like Twilio here.
    console.log(`[DEV MODE] OTP for ${phone} is ${code}`);

    res.json({ message: 'OTP sent successfully', otp: code }); // returning OTP for easy testing
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error while generating OTP' });
  }
});

// Verify OTP
router.post('/verify-otp', async (req, res) => {
  const { phone, code } = req.body;
  if (!phone || !code) {
    return res.status(400).json({ message: 'Phone and OTP code are required' });
  }

  try {
    // Check if OTP is valid
    const otpResult = await db.query(
      'SELECT id FROM otps WHERE phone = $1 AND code = $2 AND expires_at > NOW() ORDER BY created_at DESC LIMIT 1',
      [phone, code]
    );

    if (otpResult.rows.length === 0) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }

    // OTP is valid. Delete it to prevent reuse.
    await db.query('DELETE FROM otps WHERE id = $1', [otpResult.rows[0].id]);

    // Check if partner exists
    const partnerResult = await db.query('SELECT * FROM partners WHERE phone = $1 LIMIT 1', [phone]);

    if (partnerResult.rows.length > 0) {
      const partner = partnerResult.rows[0];
      
      // If blocked, prevent login
      if (partner.status === 'blocked') {
        return res.status(403).json({ message: 'Your account has been blocked. Please contact support.' });
      }

      // Generate JWT
      const token = jwt.sign(
        { id: partner.id, partnerId: partner.partner_id, role: 'partner', status: partner.status },
        process.env.JWT_SECRET,
        { expiresIn: '24h' }
      );

      return res.json({
        isNewUser: false,
        token,
        partner: {
          id: partner.id,
          partnerId: partner.partner_id,
          name: partner.name,
          phone: partner.phone,
          status: partner.status,
          shopName: partner.shop_name,
          location: partner.location
        }
      });
    } else {
      // Partner does not exist, prompt for registration
      return res.json({ isNewUser: true, phone });
    }
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error while verifying OTP' });
  }
});

// Register Partner (After OTP verification)
router.post('/register', async (req, res) => {
  const { name, phone, email, shopName, businessName, type, location, referralCode, imageUrl, aadhaarUrl } = req.body;
  
  if (!name || !phone) {
    return res.status(400).json({ message: 'Name and phone are required' });
  }

  const partnerId = generatePartnerId();

  try {
    const result = await db.query(
      `INSERT INTO partners 
      (partner_id, name, phone, email, shop_name, business_name, type, location, referral_code, image_url, aadhaar_url, status) 
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12) 
      RETURNING *`,
      [partnerId, name, phone, email, shopName, businessName, type, location, referralCode, imageUrl, aadhaarUrl, 'pending'] 
    );

    const partner = result.rows[0];

    // Log registration
    await db.query(
      'INSERT INTO activity_logs (action, entity_name, details) VALUES ($1, $2, $3)',
      ['New Registration', shopName || name, `New customer registration: ${phone}`]
    );

    // Generate JWT
    const token = jwt.sign(
      { id: partner.id, partnerId: partner.partner_id, role: 'partner', status: partner.status },
      process.env.JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.status(201).json({
      token,
      partner: {
        id: partner.id,
        partnerId: partner.partner_id,
        name: partner.name,
        phone: partner.phone,
        status: partner.status,
        shopName: partner.shop_name,
        location: partner.location
      }
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error while registering partner' });
  }
});

// Apply Referral Code
router.post('/apply-referral', async (req, res) => {
  const { customerId, referralCode } = req.body;
  if (!customerId || !referralCode) {
    return res.status(400).json({ message: 'Customer ID and Referral Code are required' });
  }

  try {
    // 1. Validate the referral code belongs to an existing user
    const referrerRes = await db.query('SELECT * FROM partners WHERE referral_code = $1', [referralCode]);
    if (referrerRes.rows.length === 0) {
      return res.status(400).json({ message: 'Invalid referral code' });
    }
    const referrer = referrerRes.rows[0];

    // 2. Prevent using own code
    if (referrer.id === parseInt(customerId)) {
      return res.status(400).json({ message: 'You cannot use your own referral code' });
    }

    // 3. Get the current user
    const userRes = await db.query('SELECT * FROM partners WHERE id = $1', [customerId]);
    if (userRes.rows.length === 0) {
      return res.status(404).json({ message: 'User not found' });
    }
    const user = userRes.rows[0];

    // 4. Check if user already used a code
    const existingRef = await db.query('SELECT * FROM customer_referrals WHERE referred_customer_id = $1', [customerId]);
    if (existingRef.rows.length > 0) {
      return res.status(400).json({ message: 'You have already applied a referral code' });
    }

    // 5. Apply the code and set it to Pending
    await db.query(
      `INSERT INTO customer_referrals 
      (referrer_customer_id, referred_customer_id, referral_code, reward_coins, status)
      VALUES ($1, $2, $3, $4, $5)`,
      [referrer.id, customerId, referralCode, 50, 'Pending']
    );

    res.json({ message: 'Referral code applied! You will receive your reward coins when your first order is delivered.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error while applying referral code' });
  }
});

// Get current partner profile
router.get('/profile', async (req, res) => {
  try {
    // We need to extract token to get the user id
    const authHeader = req.header('Authorization');
    if (!authHeader) return res.status(401).json({ message: 'No token, authorization denied' });
    
    const token = authHeader.replace('Bearer ', '');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    const partnerRes = await db.query('SELECT * FROM partners WHERE id = $1', [decoded.id]);
    if (partnerRes.rows.length === 0) {
      return res.status(404).json({ message: 'Partner not found' });
    }
    
    let p = partnerRes.rows[0];
    
    // Generate referral code for older partners if missing
    if (!p.referral_code || p.referral_code.trim() === '') {
      const newReferralCode = Math.random().toString(36).substring(2, 8).toUpperCase();
      await db.query('UPDATE partners SET referral_code = $1 WHERE id = $2', [newReferralCode, decoded.id]);
      p.referral_code = newReferralCode;
    }

    res.json({
      id: p.id.toString(),
      mobileNumber: p.phone,
      name: p.name,
      businessName: p.shop_name,
      isApproved: p.status === 'approved',
      currentOutstandingBalance: 0.0,
      email: p.email,
      category: p.type,
      location: p.location,
      referralCode: p.referral_code,
      imageUrl: p.image_url,
      loyalty_points: p.loyalty_points
    });
  } catch (err) {
    console.error('Error fetching partner profile:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

// Update current partner profile
router.put('/profile', async (req, res) => {
  try {
    const authHeader = req.header('Authorization');
    if (!authHeader) return res.status(401).json({ message: 'No token, authorization denied' });
    
    const token = authHeader.replace('Bearer ', '');
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    
    const { businessName, location, category, imageUrl } = req.body;
    
    // Check if partner exists
    const partnerRes = await db.query('SELECT * FROM partners WHERE id = $1', [decoded.id]);
    if (partnerRes.rows.length === 0) {
      return res.status(404).json({ message: 'Partner not found' });
    }
    
    // Update the profile and set status to pending for admin re-approval
    await db.query(
      `UPDATE partners 
       SET shop_name = COALESCE($1, shop_name), 
           business_name = COALESCE($1, business_name), 
           location = COALESCE($2, location), 
           type = COALESCE($3, type), 
           image_url = COALESCE($4, image_url), 
           status = 'pending' 
       WHERE id = $5`,
      [businessName, location, category, imageUrl, decoded.id]
    );
    
    res.json({ message: 'Profile updated successfully. Account is pending approval.' });
  } catch (err) {
    console.error('Error updating partner profile:', err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
