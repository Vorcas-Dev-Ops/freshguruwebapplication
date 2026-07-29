const { Client } = require('pg');
async function run() {
  const client = new Client({
    user: 'postgres',
    host: 'localhost',
    database: 'freshguru',
    password: '1234',
    port: 5432,
  });
  await client.connect();
  try {
    await client.query('DROP TABLE IF EXISTS invoice_color_settings CASCADE;');
    await client.query('DROP TABLE IF EXISTS invoice_layout_settings CASCADE;');
    await client.query('DROP TABLE IF EXISTS invoice_templates CASCADE;');

    await client.query(`
        CREATE TABLE IF NOT EXISTS invoice_templates (
          template_id SERIAL PRIMARY KEY,
          template_name VARCHAR(255) NOT NULL,
          layout_type VARCHAR(100) DEFAULT 'modern',
          created_by INTEGER,
          is_default BOOLEAN DEFAULT FALSE,
          template_config JSONB,
          invoice_mode VARCHAR(50) DEFAULT 'gst-b2b',
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    `);

    await client.query(`
        CREATE TABLE IF NOT EXISTS invoice_layout_settings (
          layout_id SERIAL PRIMARY KEY,
          template_id INTEGER REFERENCES invoice_templates(template_id) ON DELETE CASCADE UNIQUE,
          margins JSONB,
          table_columns JSONB,
          spacing JSONB,
          text_sizes JSONB,
          header_visibility JSONB,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    `);

    await client.query(`
        CREATE TABLE IF NOT EXISTS invoice_color_settings (
          color_id SERIAL PRIMARY KEY,
          template_id INTEGER REFERENCES invoice_templates(template_id) ON DELETE CASCADE UNIQUE,
          header_color VARCHAR(50),
          border_color VARCHAR(50),
          table_color VARCHAR(50),
          tax_color VARCHAR(50),
          accent_color VARCHAR(50),
          footer_color VARCHAR(50),
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
    `);
    console.log('Tables recreated perfectly');
  } catch(e) {
    console.error(e);
  } finally {
    await client.end();
  }
}
run();
