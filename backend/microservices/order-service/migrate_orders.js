const db = require('./db');

async function migrate() {
  try {
    await db.query(`ALTER TABLE orders ADD COLUMN IF NOT EXISTS customer_id VARCHAR(255);`);
    await db.query(`ALTER TABLE orders ADD COLUMN IF NOT EXISTS shop_id VARCHAR(255);`);
    await db.query(`ALTER TABLE orders ADD COLUMN IF NOT EXISTS confirmed_at TIMESTAMP;`);
    await db.query(`ALTER TABLE orders ADD COLUMN IF NOT EXISTS assigned_at TIMESTAMP;`);
    await db.query(`ALTER TABLE orders ADD COLUMN IF NOT EXISTS picked_up_at TIMESTAMP;`);
    await db.query(`ALTER TABLE orders ADD COLUMN IF NOT EXISTS out_for_delivery_at TIMESTAMP;`);
    await db.query(`ALTER TABLE orders ADD COLUMN IF NOT EXISTS delivered_at TIMESTAMP;`);
    await db.query(`ALTER TABLE orders ADD COLUMN IF NOT EXISTS cancelled_at TIMESTAMP;`);
    console.log('Migration successful');
    process.exit(0);
  } catch (err) {
    console.error('Migration failed', err);
    process.exit(1);
  }
}

migrate();
