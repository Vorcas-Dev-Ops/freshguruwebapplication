const db = require('./db');
const invoiceRoutes = require('./routes/invoice');

async function test() {
  try {
    const payload = {
        template_name: 'My Test Template',
        layout_type: 'modern',
        is_default: true,
        template_config: {},
        layout_settings: {},
        color_settings: {}
    };
    
    // We can't easily call saveTemplateTransaction because it's not exported.
    // Let's just do the exact same insert.
    const client = await db.pool.connect();
    try {
        await client.query('BEGIN');
        const insertResult = await client.query(
            `
              INSERT INTO invoice_templates (
                template_name, layout_type, created_by, is_default, template_config, invoice_mode, updated_at
              ) VALUES ($1,$2,$3,$4,$5::jsonb,'gst-b2b', CURRENT_TIMESTAMP)
              RETURNING template_id
            `,
            [
              payload.template_name,
              payload.layout_type,
              1, // adminId
              payload.is_default,
              JSON.stringify(payload.template_config || {}),
            ]
        );
        console.log('Inserted template ID:', insertResult.rows[0].template_id);
        await client.query('ROLLBACK');
        console.log('Success, rolled back');
    } catch(e) {
        await client.query('ROLLBACK');
        console.error('DB ERROR:', e.message);
    } finally {
        client.release();
    }
  } catch(e) {
    console.error(e);
  } finally {
    process.exit(0);
  }
}
test();
