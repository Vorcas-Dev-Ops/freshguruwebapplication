require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

pool.query("SELECT id, status, driver_id, assigned_at FROM orders WHERE id = 15")
  .then(res => {
    console.log('Order 15 from DB:', res.rows[0]);
  })
  .catch(err => {
    console.error('Error:', err);
  })
  .finally(() => {
    pool.end();
  });
