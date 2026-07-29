require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

pool.query("UPDATE orders SET assigned_at = CURRENT_TIMESTAMP WHERE status IN ('Assigned', 'Out for Delivery', 'Delivered') AND assigned_at IS NULL")
  .then(res => {
    console.log(`Updated ${res.rowCount} rows`);
  })
  .catch(err => {
    console.error('Error:', err);
  })
  .finally(() => {
    pool.end();
  });
