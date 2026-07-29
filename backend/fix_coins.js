const db = require('./microservices/order-service/db');
const RewardService = require('./microservices/order-service/services/RewardService');

async function calculatePendingCoins(totalAmount) {
  try {
    const settings = await db.query('SELECT loyalty_enabled, reward_percent FROM loyalty_settings LIMIT 1');
    if (settings.rows.length === 0 || !settings.rows[0].loyalty_enabled) return 0;
    
    let slabs;
    try {
      slabs = await db.query('SELECT min_order_amount, reward_percent FROM reward_slabs WHERE is_active = true ORDER BY min_order_amount DESC');
    } catch (e) {
      slabs = { rows: [] };
    }
    
    if (slabs.rows.length > 0) {
      for (const slab of slabs.rows) {
        if (totalAmount >= slab.min_order_amount) {
          return Math.floor((totalAmount * slab.reward_percent) / 100);
        }
      }
      return 0;
    } else {
      const fallbackPercent = parseFloat(settings.rows[0].reward_percent || 0);
      return Math.floor((totalAmount * fallbackPercent) / 100);
    }
  } catch (err) {
    console.error('Error calculating loyalty coins:', err);
  }
  return 0;
}

async function fixCoins() {
  const client = await db.pool.connect();
  try {
    // Get recent orders where loyalty_points is 0 but they should have coins
    const ordersRes = await client.query(`
      SELECT * FROM orders 
      WHERE total_amount > 0 AND (loyalty_points = 0 OR loyalty_points IS NULL)
      ORDER BY created_at DESC LIMIT 50
    `);
    
    console.log(`Found ${ordersRes.rows.length} orders to check.`);
    
    for (const order of ordersRes.rows) {
      const correctCoins = await calculatePendingCoins(parseFloat(order.total_amount));
      if (correctCoins > 0) {
        console.log(`Updating order ${order.order_id} with ${correctCoins} coins`);
        await client.query('UPDATE orders SET loyalty_points = $1 WHERE id = $2', [correctCoins, order.id]);
        
        // If it's already delivered and reward was processed as 0, let's reverse and process again?
        // Actually, if reward_processed is true, we should give them the coins manually or reset reward_processed
        if (order.status === 'DELIVERED') {
          // Check if transaction exists
          const txRes = await client.query('SELECT id FROM coin_transactions WHERE order_id = $1 AND transaction_type = \'Earned\'', [order.id]);
          if (txRes.rows.length === 0) {
             console.log(`Order ${order.order_id} is delivered but has no coins transaction. Resetting reward_processed flag...`);
             await client.query('UPDATE orders SET reward_processed = false WHERE id = $1', [order.id]);
             await RewardService.processOrderRewards(order.id);
             console.log(`Processed rewards for ${order.order_id}`);
          }
        }
      }
    }
    console.log('Done fixing coins!');
  } catch (e) {
    console.error('Error:', e);
  } finally {
    client.release();
    process.exit(0);
  }
}

fixCoins();
