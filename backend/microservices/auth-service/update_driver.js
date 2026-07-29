require('dotenv').config();
const { Pool } = require('pg');

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

pool.query("UPDATE drivers SET username = 'shilpa_driver' WHERE id = 1")
  .then(() => pool.query("UPDATE drivers SET username = 'shilpa_driver2' WHERE id = 2"))
  .then(() => pool.query("SELECT id, name, username, contact, email FROM drivers"))
  .then(res => {
    console.log("Updated drivers:");
    console.log(res.rows);
  })
  .catch(console.error)
  .finally(() => pool.end());
