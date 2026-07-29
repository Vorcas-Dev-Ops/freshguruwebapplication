const express = require('express');
const router = express.Router();
const db = require('../db');
const auth = require('../middleware/auth');

// GET all banners for admin
router.get('/admin', auth, async (req, res) => {
  try {
    const result = await db.query('SELECT * FROM banners ORDER BY created_at DESC');
    res.json(result.rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// POST new banner
router.post('/admin', auth, async (req, res) => {
  const { title, description, imageUrl, redirectType, redirectId, priority, isActive, bannerType, startDate, endDate, sendNotification } = req.body;
  try {
    const query = `
      INSERT INTO banners (title, description, image_url, redirect_type, redirect_id, priority, is_active, banner_type, start_date, end_date)
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
      RETURNING *;
    `;
    const values = [title, description, imageUrl, redirectType, redirectId, priority, isActive ?? true, bannerType || 'MAIN', startDate || null, endDate || null];
    const result = await db.query(query, values);
    
    if (req.io) {
      req.io.emit('banner_updated', { action: 'created', banner: result.rows[0] });
      
      if (sendNotification) {
        req.io.emit('push_notification', {
          title: title,
          body: description || 'Check out our new offer!',
          type: 'Promotion',
          referenceId: redirectId
        });
        
        // Optionally save to notifications DB via gateway
        try {
          const gatewayUrl = process.env.GATEWAY_URL || 'http://localhost:5055';
          const apiKey = process.env.INTERNAL_API_KEY || 'super-secret-key-123';
          await fetch(`${gatewayUrl}/api/internal/notifications`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-internal-api-key': apiKey
            },
            body: JSON.stringify({
              title: title,
              message: description || 'Check out our new offer!',
              type: 'Promotion',
              image: imageUrl,
              reference_id: redirectId
            })
          });
        } catch (e) {
          console.error('Failed to store notification internally', e);
        }
      }
    }

    res.status(201).json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// PUT update banner
router.put('/admin/:id', auth, async (req, res) => {
  const { id } = req.params;
  const { title, description, imageUrl, redirectType, redirectId, priority, isActive, bannerType, startDate, endDate, sendNotification } = req.body;
  try {
    const query = `
      UPDATE banners 
      SET title = $1, description = $2, image_url = $3, redirect_type = $4, redirect_id = $5, priority = $6, is_active = $7, banner_type = $8, start_date = $9, end_date = $10, updated_at = CURRENT_TIMESTAMP
      WHERE id = $11
      RETURNING *;
    `;
    const values = [title, description, imageUrl, redirectType, redirectId, priority, isActive ?? true, bannerType || 'MAIN', startDate || null, endDate || null, id];
    const result = await db.query(query, values);
    
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Banner not found' });
    }

    if (req.io) {
      req.io.emit('banner_updated', { action: 'updated', banner: result.rows[0] });

      if (sendNotification) {
        req.io.emit('push_notification', {
          title: title,
          body: description || 'Check out our new offer!',
          type: 'Promotion',
          referenceId: redirectId
        });
        
        // Optionally save to notifications DB via gateway
        try {
          const gatewayUrl = process.env.GATEWAY_URL || 'http://localhost:5055';
          const apiKey = process.env.INTERNAL_API_KEY || 'super-secret-key-123';
          await fetch(`${gatewayUrl}/api/internal/notifications`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
              'x-internal-api-key': apiKey
            },
            body: JSON.stringify({
              title: title,
              message: description || 'Check out our new offer!',
              type: 'Promotion',
              image: imageUrl,
              reference_id: redirectId
            })
          });
        } catch (e) {
          console.error('Failed to store notification internally', e);
        }
      }
    }

    res.json(result.rows[0]);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// DELETE banner
router.delete('/admin/:id', auth, async (req, res) => {
  const { id } = req.params;
  try {
    const result = await db.query('DELETE FROM banners WHERE id = $1 RETURNING *', [id]);
    if (result.rows.length === 0) {
      return res.status(404).json({ message: 'Banner not found' });
    }

    if (req.io) {
      req.io.emit('banner_updated', { action: 'deleted', id });
    }

    res.json({ message: 'Banner deleted' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// GET active banners for public
router.get('/public/active', async (req, res) => {
  try {
    const query = `
      SELECT * FROM banners 
      WHERE is_active = true 
        AND (start_date IS NULL OR DATE(start_date) <= CURRENT_DATE)
        AND (end_date IS NULL OR DATE(end_date) >= CURRENT_DATE)
      ORDER BY priority DESC, created_at DESC
    `;
    const result = await db.query(query);
    
    const formatBanner = (banner) => {
      if (!banner) return null;
      return {
        id: banner.id,
        title: banner.title,
        description: banner.description,
        bannerType: banner.banner_type,
        imageUrl: banner.image_url,
        redirectType: banner.redirect_type,
        redirectId: banner.redirect_id,
        priority: banner.priority,
        startDate: banner.start_date,
        endDate: banner.end_date,
        isActive: banner.is_active
      };
    };

    const mainBanner = result.rows.find(r => r.banner_type === 'MAIN') || null;
    const smallBanner = result.rows.find(r => r.banner_type === 'SMALL') || null;

    res.json({
      mainBanner: formatBanner(mainBanner),
      smallBanner: formatBanner(smallBanner)
    });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;
