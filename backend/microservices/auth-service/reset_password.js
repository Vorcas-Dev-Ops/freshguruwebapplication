require('dotenv').config();
const { Pool } = require('pg');
const bcrypt = require('bcryptjs');

const pool = new Pool({
  user: process.env.DB_USER,
  host: process.env.DB_HOST,
  database: process.env.DB_NAME,
  password: process.env.DB_PASSWORD,
  port: process.env.DB_PORT,
});

async function resetPassword() {
  try {
    const hashedPassword = await bcrypt.hash('Ahilppa@123', 10);
    const result = await pool.query(
      "UPDATE drivers SET password = $1 WHERE email = 'shilpasoni5235@gmail.com'",
      [hashedPassword]
    );
    console.log(`Password reset for ${result.rowCount} driver(s).`);
    
    const check = await pool.query("SELECT id, name, username, email FROM drivers WHERE email = 'shilpasoni5235@gmail.com'");
    console.log(check.rows);
  } catch (err) {
    console.error(err);
  } finally {
    pool.end();
  }
}

resetPassword();
