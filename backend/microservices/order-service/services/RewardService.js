const db = require('../db');

class RewardService {
  /**
   * Process order rewards (Loyalty and Referral) transactionally.
   * This is called when an order becomes DELIVERED and PAID.
   * @param {number} orderId - The internal ID of the order.
   */
  static async processOrderRewards(orderId) {
    const client = await db.pool.connect();
    
    try {
      await client.query('BEGIN');

      // 1. Fetch order details
      const orderRes = await client.query('SELECT * FROM orders WHERE id = $1 FOR UPDATE', [orderId]);
      if (orderRes.rows.length === 0) {
        throw new Error('Order not found');
      }
      const order = orderRes.rows[0];

      // 2. Validations
      if (order.status !== 'DELIVERED') {
        throw new Error('Order is not DELIVERED. Cannot process rewards.');
      }
      
      const paymentStatus = order.payment_status ? order.payment_status.toUpperCase() : '';
      const paymentMethod = order.payment_method ? order.payment_method.toUpperCase() : '';
      
      const isPaid = paymentStatus === 'PAID' || paymentStatus === 'COMPLETED';
      const isCOD = paymentMethod === 'COD' || paymentMethod === 'CASH';
      
      if (!isPaid && !isCOD) {
        throw new Error('Payment is not completed and order is not COD. Cannot process rewards.');
      }

      // Check if rewards are already processed for this order
      if (order.reward_processed === true) {
        await client.query('COMMIT');
        return { success: true, message: 'Rewards already processed' };
      }

      // 3. Process Loyalty Coins
      // The pending coins for loyalty are stored in order.loyalty_points
      const loyaltyCoinsToEarn = parseFloat(order.loyalty_points || 0);

      if (loyaltyCoinsToEarn > 0 && order.customer_name) {
        // Find partner id
        const partnerRes = await client.query('SELECT id FROM partners WHERE name = $1', [order.customer_name]);
        if (partnerRes.rows.length > 0) {
          const partnerId = partnerRes.rows[0].id;

          // Deduct from pending_coins, add to loyalty_points and total_earned_coins
          await client.query(`
            UPDATE partners 
            SET 
              pending_coins = GREATEST(pending_coins - $1, 0),
              loyalty_points = COALESCE(loyalty_points, 0) + $1,
              total_earned_coins = COALESCE(total_earned_coins, 0) + $1
            WHERE id = $2
          `, [loyaltyCoinsToEarn, partnerId]);

          // Insert Earned transaction
          await client.query(`
            INSERT INTO coin_transactions 
            (customer_id, order_id, transaction_type, coins, status, remarks)
            VALUES ($1, $2, 'Earned', $3, 'Completed', 'Coins earned from order completion')
          `, [partnerId, order.id, loyaltyCoinsToEarn]);
        }
      }

      // 4. Process Referral Coins
      if (order.customer_id) {
        // Check if there is a pending referral where this customer is the referred person
        // Actually, order.customer_id is the string customer ID (partner_id). The DB uses it as string in some tables, but customer_referrals uses integer references for partners(id).
        // Let's get the integer ID from the partner table first based on order.customer_name or order.customer_id
        const partnerRes = await client.query('SELECT id FROM partners WHERE name = $1', [order.customer_name]);
        if (partnerRes.rows.length > 0) {
          const partnerId = partnerRes.rows[0].id;
          
          const refRes = await client.query(`
            SELECT * FROM customer_referrals 
            WHERE referred_customer_id = $1 AND status = 'Pending'
          `, [partnerId]);

          if (refRes.rows.length > 0) {
            const referral = refRes.rows[0];
            const referralReward = parseFloat(referral.reward_coins || 0);
            
            if (referralReward > 0) {
              // ONLY the referred customer gets the coins, per business rule
              const rewardedCustomerId = referral.referred_customer_id;

              // Credit referral coins
              await client.query(`
                UPDATE partners 
                SET 
                  loyalty_points = COALESCE(loyalty_points, 0) + $1,
                  total_referral_coins = COALESCE(total_referral_coins, 0) + $1
                WHERE id = $2
              `, [referralReward, rewardedCustomerId]);

              // Insert Referral transaction for the rewarded customer
              await client.query(`
                INSERT INTO coin_transactions 
                (customer_id, order_id, transaction_type, coins, status, remarks)
                VALUES ($1, $2, 'Referral', $3, 'Completed', 'Referral reward on first completed order')
              `, [rewardedCustomerId, order.id, referralReward]);
            }

            // Mark referral as rewarded (the referrer gets no coins, but the status updates so they know)
            await client.query(`
              UPDATE customer_referrals 
              SET status = 'Rewarded', qualifying_order_id = $1, rewarded_at = CURRENT_TIMESTAMP
              WHERE id = $2
            `, [order.id, referral.id]);
          }
        }
      }

      // 5. Mark as processed
      await client.query('UPDATE orders SET reward_processed = TRUE WHERE id = $1', [orderId]);

      await client.query('COMMIT');

      // 6. Queue Background Jobs (Notification & Analytics)
      setImmediate(() => {
        // Fire & Forget external service calls via internal event or fetch
        try {
          const axios = require('axios');
          const notifSvc = process.env.NOTIFICATION_SERVICE_URL || 'http://localhost:5061';
          
          // Wallet Service was handled above inline inside the transaction for data consistency.
          
          // Notify Analytics
          // Assuming Analytics listens to webhook or has an endpoint
          axios.post('http://localhost:5055/api/internal/emit', {
            event: 'order_rewarded',
            data: { orderId }
          }, { headers: { 'x-internal-api-key': 'super-secret-key-123' } }).catch(()=>{});

          // Send push notification about loyalty points
          if (loyaltyCoinsToEarn > 0 && order.customer_name) {
            axios.post(`${notifSvc}/api/notifications`, {
              customer_id: order.customer_name, // Should ideally be integer ID, but matching schema
              title: 'Coins Earned!',
              message: `You earned ${loyaltyCoinsToEarn} coins for your recent order!`,
              type: 'Loyalty',
              reference_id: String(orderId)
            }).catch(()=>{});
          }
        } catch (e) {
          console.error('Background job error', e);
        }
      });

      return { success: true, message: 'Rewards processed successfully' };
    } catch (err) {
      await client.query('ROLLBACK');
      console.error('Error processing order rewards:', err);
      throw err;
    } finally {
      client.release();
    }
  }

  /**
   * Reverse order rewards transactionally.
   * Called when an order is CANCELLED or REFUNDED.
   */
  static async reverseOrderRewards(orderId) {
    const client = await db.pool.connect();
    
    try {
      await client.query('BEGIN');

      // 1. Fetch order details
      const orderRes = await client.query('SELECT * FROM orders WHERE id = $1 FOR UPDATE', [orderId]);
      if (orderRes.rows.length === 0) {
        throw new Error('Order not found');
      }
      const order = orderRes.rows[0];

      // 2. Fetch Earned Loyalty Transactions for this order to reverse them
      const earnedTxRes = await client.query(`
        SELECT * FROM coin_transactions 
        WHERE order_id = $1 AND transaction_type = 'Earned' AND status = 'Completed'
      `, [orderId]);

      for (const tx of earnedTxRes.rows) {
        // Reverse coins
        await client.query(`
          UPDATE partners 
          SET 
            loyalty_points = GREATEST(loyalty_points - $1, 0),
            total_earned_coins = GREATEST(total_earned_coins - $1, 0)
          WHERE id = $2
        `, [tx.coins, tx.customer_id]);

        // Mark existing as Reversed
        await client.query(`UPDATE coin_transactions SET status = 'Reversed' WHERE id = $1`, [tx.id]);

        // Insert Loyalty Reversed transaction
        await client.query(`
          INSERT INTO coin_transactions 
          (customer_id, order_id, transaction_type, coins, status, remarks)
          VALUES ($1, $2, 'Loyalty Reversed', $3, 'Completed', 'Coins reversed due to order cancellation/refund')
        `, [tx.customer_id, order.id, -Math.abs(tx.coins)]);
      }

      // 3. Fetch Earned Referral Transactions for this order
      const refTxRes = await client.query(`
        SELECT * FROM coin_transactions 
        WHERE order_id = $1 AND transaction_type = 'Referral' AND status = 'Completed'
      `, [orderId]);

      for (const tx of refTxRes.rows) {
        await client.query(`
          UPDATE partners 
          SET 
            loyalty_points = GREATEST(loyalty_points - $1, 0),
            total_referral_coins = GREATEST(total_referral_coins - $1, 0)
          WHERE id = $2
        `, [tx.coins, tx.customer_id]);

        await client.query(`UPDATE coin_transactions SET status = 'Reversed' WHERE id = $1`, [tx.id]);

        await client.query(`
          INSERT INTO coin_transactions 
          (customer_id, order_id, transaction_type, coins, status, remarks)
          VALUES ($1, $2, 'Referral Reversed', $3, 'Completed', 'Referral coins reversed due to qualifying order cancellation')
        `, [tx.customer_id, order.id, -Math.abs(tx.coins)]);
      }

      // 4. Update the referral record back to Pending if it was rewarded for this order
      await client.query(`
        UPDATE customer_referrals 
        SET status = 'Pending', qualifying_order_id = NULL, rewarded_at = NULL
        WHERE qualifying_order_id = $1
      `, [order.id]);

      // 5. Restore any redeemed coins
      const redeemedCoins = parseFloat(order.redeemed_coins || 0);
      if (redeemedCoins > 0 && order.customer_name) {
        const partnerRes = await client.query('SELECT id FROM partners WHERE name = $1', [order.customer_name]);
        if (partnerRes.rows.length > 0) {
          const partnerId = partnerRes.rows[0].id;
          
          await client.query(`
            UPDATE partners 
            SET 
              loyalty_points = COALESCE(loyalty_points, 0) + $1,
              total_redeemed_coins = GREATEST(total_redeemed_coins - $1, 0)
            WHERE id = $2
          `, [redeemedCoins, partnerId]);

          // Update original redeemed transaction
          await client.query(`
            UPDATE coin_transactions SET status = 'Reversed' 
            WHERE order_id = $1 AND transaction_type = 'Redeemed'
          `, [order.id]);

          // Add refund transaction
          await client.query(`
            INSERT INTO coin_transactions 
            (customer_id, order_id, transaction_type, coins, status, remarks)
            VALUES ($1, $2, 'Manual Adjustment', $3, 'Completed', 'Restored redeemed coins due to order cancellation')
          `, [partnerId, order.id, redeemedCoins]);
        }
      }

      // 6. If no coins were earned yet, but there are pending coins, cancel the pending coins.
      if (earnedTxRes.rows.length === 0) {
        const pendingCoinsToCancel = parseFloat(order.loyalty_points || 0);
        if (pendingCoinsToCancel > 0 && order.customer_name) {
          const partnerRes = await client.query('SELECT id FROM partners WHERE name = $1', [order.customer_name]);
          if (partnerRes.rows.length > 0) {
            await client.query(`
              UPDATE partners 
              SET pending_coins = GREATEST(pending_coins - $1, 0)
              WHERE id = $2
            `, [pendingCoinsToCancel, partnerRes.rows[0].id]);
          }
        }
      }

      await client.query('COMMIT');
      return { success: true, message: 'Rewards reversed successfully' };
    } catch (err) {
      await client.query('ROLLBACK');
      console.error('Error reversing order rewards:', err);
      throw err;
    } finally {
      client.release();
    }
  }
}

module.exports = RewardService;
