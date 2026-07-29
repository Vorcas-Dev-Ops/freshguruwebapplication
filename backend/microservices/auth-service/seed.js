const { Client } = require('pg');
const bcrypt = require('bcryptjs');

const dbConfig = { user: 'postgres', password: '1234', host: 'localhost', port: 5432, database: 'fgadmin' };
const client = new Client(dbConfig);

const DRIVER_PHOTO_1 = 'https://images.unsplash.com/photo-1599566150163-29194dcaad36?auto=format&fit=crop&q=80&w=200&h=200';
const DRIVER_PHOTO_2 = 'https://images.unsplash.com/photo-1535713875002-d1d0cf377fde?auto=format&fit=crop&q=80&w=200&h=200';

async function seed() {
  await client.connect();
  try {
    // Reset sequences
    console.log('Resetting sequences...');
    await client.query("SELECT setval('orders_id_seq', COALESCE((SELECT MAX(id)+1 FROM orders), 1), false)");
    await client.query("SELECT setval('order_items_id_seq', COALESCE((SELECT MAX(id)+1 FROM order_items), 1), false)");
    await client.query("SELECT setval('drivers_id_seq', COALESCE((SELECT MAX(id)+1 FROM drivers), 1), false)");

    const hashedPassword = await bcrypt.hash('password123', 10);
    
    // Seed Drivers (skip if already inserted)
    console.log('Inserting Drivers...');
    let driverId1, driverId2;
    try {
      const d1 = await client.query(
        `INSERT INTO drivers (driver_id, name, username, password, contact, vehicle_type, image_url) 
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
        ['DRV-9012', 'Ramesh Kumar', 'ramesh', hashedPassword, '9876543210', 'Mini Truck', DRIVER_PHOTO_1]
      );
      driverId1 = d1.rows[0].id;
    } catch(e) { console.log('Driver 1 exists'); }
    
    try {
      const d2 = await client.query(
        `INSERT INTO drivers (driver_id, name, username, password, contact, vehicle_type, image_url) 
         VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
        ['DRV-3456', 'Suresh Singh', 'suresh', hashedPassword, '9876543211', 'Delivery Van', DRIVER_PHOTO_2]
      );
      driverId2 = d2.rows[0].id;
    } catch(e) { console.log('Driver 2 exists'); }
    
    if(!driverId1) driverId1 = (await client.query("SELECT id FROM drivers WHERE driver_id='DRV-9012'")).rows[0].id;
    if(!driverId2) driverId2 = (await client.query("SELECT id FROM drivers WHERE driver_id='DRV-3456'")).rows[0].id;

    // Seed Orders
    console.log('Inserting Orders...');
    const o1 = await client.query(
      `INSERT INTO orders (order_id, customer_name, delivery_location, total_amount, status, delivery_slot, zone, driver_id) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
      ['FG-ORD-1111', 'Raju Grocery', 'South Delhi', 450.00, 'Assigned', 'Morning', 'South Delhi', driverId1]
    );
    
    const o2 = await client.query(
      `INSERT INTO orders (order_id, customer_name, delivery_location, total_amount, status, delivery_slot, zone, driver_id) 
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8) RETURNING id`,
      ['FG-ORD-2222', 'Fresh Mart', 'North Delhi', 800.00, 'Out for Delivery', 'Afternoon', 'North Delhi', driverId2]
    );

    const o3 = await client.query(
      `INSERT INTO orders (order_id, customer_name, delivery_location, total_amount, status, delivery_slot, zone) 
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      ['FG-ORD-3333', 'Daily Needs', 'Central Delhi', 320.00, 'Pending', 'Evening', 'Central Delhi']
    );

    // Insert Order Items (using existing products)
    console.log('Inserting Order Items...');
    const productsRes = await client.query('SELECT id, name, retail_price FROM products LIMIT 2');
    const products = productsRes.rows;
    
    if (products.length > 0) {
      await client.query(
        `INSERT INTO order_items (order_id, product_id, product_name, quantity, price_at_order) VALUES ($1, $2, $3, $4, $5)`,
        [o1.rows[0].id, products[0].id, products[0].name, 5, products[0].retail_price]
      );
      await client.query(
        `INSERT INTO order_items (order_id, product_id, product_name, quantity, price_at_order) VALUES ($1, $2, $3, $4, $5)`,
        [o2.rows[0].id, products[1] ? products[1].id : products[0].id, products[1] ? products[1].name : products[0].name, 10, products[1] ? products[1].retail_price : products[0].retail_price]
      );
      await client.query(
        `INSERT INTO order_items (order_id, product_id, product_name, quantity, price_at_order) VALUES ($1, $2, $3, $4, $5)`,
        [o3.rows[0].id, products[0].id, products[0].name, 3, products[0].retail_price]
      );
    }
    
    console.log('Seed completed successfully!');
  } catch (err) {
    console.error('Seed error:', err);
  } finally {
    await client.end();
  }
}

seed();
