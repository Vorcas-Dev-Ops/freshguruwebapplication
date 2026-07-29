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
    await client.query(`
        CREATE TABLE IF NOT EXISTS invoice_templates (
          template_id SERIAL PRIMARY KEY,
          template_name VARCHAR(255) NOT NULL,
          layout_type VARCHAR(100) DEFAULT 'modern',
          created_by INTEGER,
          is_default BOOLEAN DEFAULT FALSE,
          template_config JSONB,
          invoice_mode VARCHAR(50) DEFAULT 'gst-b2b',
          company_name VARCHAR(255),
          paper_size VARCHAR(50),
          orientation VARCHAR(50),
          show_gst BOOLEAN DEFAULT TRUE,
          show_discount BOOLEAN DEFAULT TRUE,
          show_qr BOOLEAN DEFAULT TRUE,
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS invoice_layout_settings (
          layout_id SERIAL PRIMARY KEY,
          template_id INTEGER REFERENCES invoice_templates(template_id) ON DELETE CASCADE,
          paper_size VARCHAR(50) DEFAULT 'A4',
          orientation VARCHAR(50) DEFAULT 'portrait',
          font_family VARCHAR(100) DEFAULT 'Inter, sans-serif',
          font_size VARCHAR(50) DEFAULT '12px',
          line_height VARCHAR(50) DEFAULT '1.5',
          show_logo BOOLEAN DEFAULT TRUE,
          show_watermark BOOLEAN DEFAULT FALSE,
          show_qr BOOLEAN DEFAULT TRUE,
          show_gst BOOLEAN DEFAULT TRUE,
          show_discount BOOLEAN DEFAULT TRUE,
          show_bank_details BOOLEAN DEFAULT TRUE,
          margin_top VARCHAR(50) DEFAULT '20mm',
          margin_right VARCHAR(50) DEFAULT '20mm',
          margin_bottom VARCHAR(50) DEFAULT '20mm',
          margin_left VARCHAR(50) DEFAULT '20mm',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);

      await client.query(`
        CREATE TABLE IF NOT EXISTS invoice_color_settings (
          color_id SERIAL PRIMARY KEY,
          template_id INTEGER REFERENCES invoice_templates(template_id) ON DELETE CASCADE,
          primary_color VARCHAR(50) DEFAULT '#2563eb',
          secondary_color VARCHAR(50) DEFAULT '#f8fafc',
          text_color VARCHAR(50) DEFAULT '#334155',
          heading_color VARCHAR(50) DEFAULT '#0f172a',
          background_color VARCHAR(50) DEFAULT '#ffffff',
          border_color VARCHAR(50) DEFAULT '#e2e8f0',
          created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
          updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        );
      `);
      console.log('Tables created successfully');
  } catch(e) {
      console.error(e);
  } finally {
      await client.end();
  }
}
run();
