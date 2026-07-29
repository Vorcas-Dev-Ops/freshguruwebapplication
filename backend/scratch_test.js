const db = require('./microservices/order-service/db');

async function calculatePendingCoins(totalAmount) {
  try {
    const settings = await db.query('SELECT loyalty_enabled, reward_percent FROM loyalty_settings LIMIT 1');
    console.log('Settings:', settings.rows);
    if (settings.rows.length === 0 || !settings.rows[0].loyalty_enabled) return 0;
    
    let slabs;
    try {
      slabs = await db.query('SELECT min_order_amount, reward_percent FROM reward_slabs WHERE is_active = true ORDER BY min_order_amount DESC');
      console.log('Slabs:', slabs.rows);
    } catch (e) {
      console.error('Slabs query error:', e.message);
      slabs = { rows: [] };
    }
    
    if (slabs.rows.length > 0) {
      for (const slab of slabs.rows) {
        if (totalAmount >= slab.min_order_amount) {
          return (totalAmount * slab.reward_percent) / 100;
        }
      }
      return 0;
    } else {
      const fallbackPercent = parseFloat(settings.rows[0].reward_percent || 0);
      return (totalAmount * fallbackPercent) / 100;
    }
  } catch (err) {
    console.error('Error calculating loyalty coins:', err);
  }
  return 0;
}

async function test() {
  const coins = await calculatePendingCoins(1000);
  console.log('Pending coins for 1000:', coins);
  process.exit(0);
}

test();
