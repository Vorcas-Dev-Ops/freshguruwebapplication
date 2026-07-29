const { Pool } = require('pg');

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'fg_order',
  password: '1234',
  port: 5432,
});

const authPool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'fg_auth',
  password: '1234',
  port: 5432,
});

async function run() {
  const client = await pool.connect();
  const authClient = await authPool.connect();

  try {
    console.log('1. Fixing Admin FK constraint in fg_order...');
    await client.query(`
      INSERT INTO admins (id, email, password, name, role) 
      VALUES (1, 'admin@freshguru.com', 'dummy', 'Admin', 'Main Admin') 
      ON CONFLICT (email) DO NOTHING;
    `);
    
    console.log('2. Pushing Farm Inventory to Main Inventory...');
    const loginRes = await fetch('http://localhost:5055/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ email: 'admin@freshguru.com', password: 'password123' })
    });
    const { token } = await loginRes.json();

    const farmRes = await fetch('http://localhost:5055/api/farm-inventory', {
      headers: { 'Authorization': `Bearer ${token}` }
    });
    const farmItems = await farmRes.json();
    const targetItem = farmItems.find(i => i.name === 'Farm Fresh Carrots');
    
    if (targetItem && targetItem.status !== 'Pushed') {
      const pushRes = await fetch(`http://localhost:5055/api/farm-inventory/${targetItem.id}/push`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ pushQty: 150 })
      });
      console.log('Push Result:', pushRes.status, await pushRes.text());
    } else {
      console.log('Item already pushed or not found.');
    }

    console.log('3. Adding a new Partner (Customer)...');
    const partnerRes = await fetch('http://localhost:5055/api/partners', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
      body: JSON.stringify({
        name: "SuperMart Downtown",
        phone: "9876543210",
        email: "contact@supermart.com",
        shopName: "SuperMart",
        businessName: "SuperMart LLC",
        type: "Customer",
        location: "Downtown",
      })
    });
    const partnerData = await partnerRes.json();
    console.log('Partner created:', partnerData.name);

    if (partnerData.id) {
        await authClient.query(`UPDATE partners SET credit_balance = 2500 WHERE id = $1`, [partnerData.id]);
    }

    console.log('4. Creating 2 Delivered Orders...');
    const productRes = await client.query('SELECT id, name, retail_price FROM products LIMIT 1');
    const product = productRes.rows[0] || { id: 1, name: 'Sample Product', retail_price: 50 };

    await client.query(`
      INSERT INTO orders (order_id, customer_name, delivery_location, total_amount, status, payment_status, payment_method)
      VALUES 
      ('ORD-001', $1, 'Downtown', 1500, 'Delivered', 'Paid', 'UPI'),
      ('ORD-002', $1, 'Downtown', 2500, 'Delivered', 'Credit', 'Credit')
    `, [partnerData.name]);

    const ordRes = await client.query(`SELECT id FROM orders WHERE customer_name = $1 LIMIT 2`, [partnerData.name]);
    
    for (const ord of ordRes.rows) {
      await client.query(`
        INSERT INTO order_items (order_id, product_id, product_name, quantity, unit, price_at_order)
        VALUES ($1, $2, $3, 10, 'kg', $4)
      `, [ord.id, product.id, product.name, product.retail_price]);
    }

    console.log('Successfully created 2 orders and updated insights data!');

  } catch (err) {
    console.error('Script Error:', err);
  } finally {
    client.release();
    authClient.release();
    pool.end();
    authPool.end();
  }
}

run();
