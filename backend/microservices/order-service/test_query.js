const db = require('./db');

async function testQuery() {
  try {
    const result = await db.query(
      `SELECT 
        o.id,
        '0' as customer_id,
        o.customer_name as customer_contact,
        o.zone as route_id,
        1 as stop_sequence,
        o.status,
        o.payment_method as payment_type,
        o.total_amount as initial_total,
        o.total_amount as final_order_total,
        0 as previous_balance_carried,
        o.total_amount as grand_total_due,
        o.created_at as order_placed_at
       FROM orders o 
       WHERE o.driver_id = $1 
         AND o.status IN ('Assigned', 'Accepted', 'Out for Delivery')
       ORDER BY o.created_at DESC`,
      [1]
    );
    console.log("SUCCESS:", result.rows);
  } catch (err) {
    console.error("ERROR CAUGHT:", err);
  }
  process.exit(0);
}

testQuery();
