const { Pool } = require('pg');
const bcrypt = require('bcryptjs');
require('dotenv').config();

const pool = new Pool({
  user: process.env.DB_USER || 'postgres',
  host: process.env.DB_HOST || 'localhost',
  database: process.env.DB_NAME || 'fg_auth',
  password: process.env.DB_PASSWORD || '1234',
  port: process.env.DB_PORT || 5432,
});

async function seedAdmin() {
  const email = 'admin@freshguru.com';
  const password = 'password123'; // or admin123
  const name = 'Admin';

  try {
    // Check if admin exists
    const res = await pool.query('SELECT * FROM admins WHERE email = $1', [email]);
    if (res.rows.length > 0) {
      console.log('Admin already exists.');
    } else {
      const salt = await bcrypt.genSalt(10);
      const hashedPassword = await bcrypt.hash(password, salt);
      await pool.query(
        'INSERT INTO admins (email, password, name, role) VALUES ($1, $2, $3, $4)',
        [email, hashedPassword, name, 'Main Admin']
      );
      console.log('Admin user seeded successfully: email: admin@freshguru.com, password: password123');
    }
  } catch (err) {
    console.error('Error seeding admin:', err);
  } finally {
    pool.end();
  }
}

seedAdmin();
