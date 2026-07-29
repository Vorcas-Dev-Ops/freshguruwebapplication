const { Pool } = require('pg');

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'fg_finance',
  password: '1234',
  port: 5432,
});

async function run() {
  const client = await pool.connect();

  try {
    console.log('Fixing Admin FK constraint in fg_finance...');
    await client.query(`
      INSERT INTO admins (id, email, password, name, role) 
      VALUES (1, 'admin@freshguru.com', 'dummy', 'Admin', 'Main Admin') 
      ON CONFLICT (email) DO NOTHING;
    `);
    
    // Also try handling id conflict just in case
    await client.query(`
      INSERT INTO admins (id, email, password, name, role) 
      VALUES (1, 'admin_dummy_finance@freshguru.com', 'dummy', 'Admin', 'Main Admin') 
      ON CONFLICT DO NOTHING;
    `).catch(() => {}); // ignore error if id=1 exists

    console.log('Successfully inserted admin into fg_finance!');

  } catch (err) {
    console.error('Script Error:', err);
  } finally {
    client.release();
    pool.end();
  }
}

run();
