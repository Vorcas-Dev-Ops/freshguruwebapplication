const db = require('./db');

async function createTable() {
  try {
    await db.query(`
      CREATE TABLE IF NOT EXISTS invoice_templates (
        id SERIAL PRIMARY KEY,
        name VARCHAR(255),
        is_default BOOLEAN DEFAULT false,
        template_config JSONB,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      );
      INSERT INTO invoice_templates (name, is_default, template_config) 
      VALUES ('Default GST', true, '{}') 
      ON CONFLICT DO NOTHING;
    `);
    console.log('Done');
  } catch(e) {
    console.error(e);
  } finally {
    process.exit(0);
  }
}

createTable();
