const express = require('express');
const multer = require('multer');
const fs = require('fs-extra');
const path = require('path');
const db = require('../db');
const authMiddleware = require('../middleware/auth');
const { generateInvoicePdfBuffer } = require('../services/pdfGenerator');
const { buildCssVariables, buildTemplateTheme, parseTemplatePayload, DEFAULT_TEMPLATE_CONFIG } = require('../services/templateEngine');

const router = express.Router();
const uploadDir = path.join(__dirname, '..', 'uploads', 'logos');

fs.ensureDirSync(uploadDir);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, uploadDir),
  filename: (_req, file, cb) => {
    const safeName = file.originalname.replace(/[^a-z0-9.\-_]/gi, '_');
    cb(null, `${Date.now()}-${safeName}`);
  },
});

const upload = multer({ storage, limits: { fileSize: 10 * 1024 * 1024 } });
const ALLOWED_ADMIN_ROLES = new Set(['Super Admin', 'Main Admin', 'super_admin', 'main_admin']);

const getAdmin = async (req) => {
  try {
    const token = req.headers['authorization'];
    if (!token) {
      console.log("No token in req.headers");
      return null;
    }
    const response = await fetch('http://localhost:5055/api/auth/verify', {
      headers: { 'Authorization': token }
    });
    if (response.ok) {
      const data = await response.json();
      return data.admin;
    } else {
      console.log("verify failed:", response.status, await response.text());
    }
  } catch (err) {
    console.error('Failed to fetch admin from auth-service', err);
  }
  return null;
};

const requireSuperAdmin = async (req, res, next) => {
  try {
    const admin = await getAdmin(req);
    console.log("getAdmin returned:", admin);
    if (!admin || !ALLOWED_ADMIN_ROLES.has(admin.role)) {
      console.log("Rejecting. Admin:", admin, "Allowed Roles:", Array.from(ALLOWED_ADMIN_ROLES));
      return res.status(403).json({ message: 'Super Admin access required' });
    }

    req.currentAdmin = admin;
  } catch (error) {
    console.error('requireSuperAdmin error:', error);
    return res.status(500).json({ message: 'Unable to verify admin role' });
  }
  next();
};

const upsertLayoutSettings = async (templateId, layoutSettings = {}) => {
  await db.query(
    `
      INSERT INTO invoice_layout_settings (template_id, margins, table_columns, spacing, text_sizes, header_visibility, updated_at)
      VALUES ($1, $2::jsonb, $3::jsonb, $4::jsonb, $5::jsonb, $6::jsonb, CURRENT_TIMESTAMP)
      ON CONFLICT (template_id) DO UPDATE SET
        margins = EXCLUDED.margins,
        table_columns = EXCLUDED.table_columns,
        spacing = EXCLUDED.spacing,
        text_sizes = EXCLUDED.text_sizes,
        header_visibility = EXCLUDED.header_visibility,
        updated_at = CURRENT_TIMESTAMP
    `,
    [
      templateId,
      JSON.stringify(layoutSettings.margins || {}),
      JSON.stringify(layoutSettings.table_columns || {}),
      JSON.stringify(layoutSettings.spacing || {}),
      JSON.stringify(layoutSettings.text_sizes || {}),
      JSON.stringify(layoutSettings.header_visibility || {}),
    ]
  );
};

const upsertColorSettings = async (templateId, colorSettings = {}) => {
  await db.query(
    `
      INSERT INTO invoice_color_settings (template_id, header_color, border_color, table_color, tax_color, accent_color, footer_color, updated_at)
      VALUES ($1, $2, $3, $4, $5, $6, $7, CURRENT_TIMESTAMP)
      ON CONFLICT (template_id) DO UPDATE SET
        header_color = EXCLUDED.header_color,
        border_color = EXCLUDED.border_color,
        table_color = EXCLUDED.table_color,
        tax_color = EXCLUDED.tax_color,
        accent_color = EXCLUDED.accent_color,
        footer_color = EXCLUDED.footer_color,
        updated_at = CURRENT_TIMESTAMP
    `,
    [
      templateId,
      colorSettings.header_color || null,
      colorSettings.border_color || null,
      colorSettings.table_color || null,
      colorSettings.tax_color || null,
      colorSettings.accent_color || null,
      colorSettings.footer_color || null,
    ]
  );
};

const fetchMergedTemplate = async (templateId) => {
  const templateQuery = await db.query('SELECT * FROM invoice_templates WHERE template_id = $1', [templateId]);
  if (templateQuery.rows.length === 0) return null;

  const layoutQuery = await db.query('SELECT * FROM invoice_layout_settings WHERE template_id = $1', [templateId]);
  const colorQuery = await db.query('SELECT * FROM invoice_color_settings WHERE template_id = $1', [templateId]);

  return buildTemplateTheme(templateQuery.rows[0], layoutQuery.rows[0], colorQuery.rows[0]);
};

const saveTemplateTransaction = async ({ payload, adminId, logoPath, templateId }) => {
  const template = parseTemplatePayload(payload);
  const existingTemplateId = templateId || payload.template_id || payload.templateId || null;

  const client = await db.pool.connect();
  try {
    await client.query('BEGIN');

    let savedTemplateId = existingTemplateId;
    if (savedTemplateId) {
      const updateResult = await client.query(
        `
          UPDATE invoice_templates
          SET template_name = $1,
              layout_type = $2,
              created_by = $3,
              is_default = $4,
              template_config = $5::jsonb,
              invoice_mode = 'gst-b2b',
              updated_at = CURRENT_TIMESTAMP
          WHERE template_id = $6
          RETURNING template_id
        `,
        [
          template.template_name,
          template.layout_type,
          adminId,
          template.is_default,
          JSON.stringify(template.template_config || {}),
          savedTemplateId,
        ]
      );

      if (updateResult.rows.length === 0) {
        throw new Error('Template not found');
      }

      savedTemplateId = updateResult.rows[0].template_id;
    } else {
      const insertResult = await client.query(
        `
          INSERT INTO invoice_templates (
            template_name, layout_type, created_by, is_default, template_config, invoice_mode, updated_at
          ) VALUES ($1,$2,$3,$4,$5::jsonb,'gst-b2b', CURRENT_TIMESTAMP)
          RETURNING template_id
        `,
        [
          template.template_name,
          template.layout_type,
          adminId,
          template.is_default,
          JSON.stringify(template.template_config || {}),
        ]
      );

      savedTemplateId = insertResult.rows[0].template_id;
    }

    await client.query('COMMIT');

    await upsertLayoutSettings(savedTemplateId, template.layout_settings);
    await upsertColorSettings(savedTemplateId, template.color_settings);

    return savedTemplateId;
  } catch (error) {
    await client.query('ROLLBACK');
    throw error;
  } finally {
    client.release();
  }
};

router.get('/default', async (_req, res) => {
  try {
    const result = await db.query('SELECT template_id FROM invoice_templates WHERE is_default = TRUE ORDER BY updated_at DESC LIMIT 1');
    if (result.rows.length === 0) {
      return res.json({ template: DEFAULT_TEMPLATE_CONFIG });
    }

    const merged = await fetchMergedTemplate(result.rows[0].template_id);
    res.json({ template: merged });
  } catch (error) {
    console.error('Failed to fetch default invoice template:', error);
    res.status(500).json({ message: 'Failed to fetch default invoice template' });
  }
});

router.get('/', authMiddleware, async (_req, res) => {
  try {
    const result = await db.query(
      `
        SELECT template_id, template_name, company_name, layout_type, paper_size, orientation,
               show_gst, show_discount, show_qr, is_default, created_at, updated_at
        FROM invoice_templates
        ORDER BY is_default DESC, updated_at DESC, template_id DESC
      `
    );
    res.json({ templates: result.rows });
  } catch (error) {
    console.error('Failed to list invoice templates:', error);
    res.status(500).json({ message: 'Failed to list invoice templates' });
  }
});

router.get('/:id', authMiddleware, async (req, res) => {
  try {
    const templateId = Number(req.params.id);
    const merged = await fetchMergedTemplate(templateId);
    if (!merged) {
      return res.status(404).json({ message: 'Template not found' });
    }

    res.json({ template: merged, cssVariables: buildCssVariables(merged) });
  } catch (error) {
    console.error('Failed to fetch invoice template:', error);
    res.status(500).json({ message: 'Failed to fetch invoice template' });
  }
});

router.post('/save', authMiddleware, requireSuperAdmin, upload.single('logo'), async (req, res) => {
  try {
    const logoPath = req.file ? `/uploads/logos/${req.file.filename}` : null;
    const templateId = await saveTemplateTransaction({ payload: req.body, adminId: req.currentAdmin.id, logoPath });
    const merged = await fetchMergedTemplate(templateId);
    res.status(201).json({ message: 'Template saved successfully', template: merged });
  } catch (error) {
    console.error('Failed to save invoice template:', error);
    res.status(500).json({ message: error.message || 'Failed to save invoice template', stack: error.stack });
  }
});

router.post('/:id/duplicate', authMiddleware, requireSuperAdmin, async (req, res) => {
  try {
    const templateId = Number(req.params.id);
    const merged = await fetchMergedTemplate(templateId);
    if (!merged) {
      return res.status(404).json({ message: 'Template not found' });
    }

    const duplicateId = await saveTemplateTransaction({
      payload: {
        template_name: `${merged.template_name} Copy`,
        company_name: merged.company_name,
        company_logo: merged.company_logo,
        primary_color: merged.primary_color,
        font_family: merged.font_family,
        layout_type: merged.layout_type,
        paper_size: merged.paper_size,
        orientation: merged.orientation,
        show_gst: merged.show_gst,
        show_discount: merged.show_discount,
        show_qr: merged.show_qr,
        footer_text: merged.footer_text,
        layout_settings: merged.layout_settings,
        color_settings: merged.color_settings,
        template_config: merged.template_config,
      },
      adminId: req.currentAdmin.id,
    });

    const duplicate = await fetchMergedTemplate(duplicateId);
    res.status(201).json({ message: 'Template duplicated successfully', template: duplicate });
  } catch (error) {
    console.error('Failed to duplicate invoice template:', error);
    res.status(500).json({ message: 'Failed to duplicate invoice template' });
  }
});

router.post('/:id/default', authMiddleware, requireSuperAdmin, async (req, res) => {
  try {
    const templateId = Number(req.params.id);
    const exists = await db.query('SELECT template_id FROM invoice_templates WHERE template_id = $1', [templateId]);
    if (exists.rows.length === 0) {
      return res.status(404).json({ message: 'Template not found' });
    }

    await db.query('UPDATE invoice_templates SET is_default = FALSE');
    await db.query('UPDATE invoice_templates SET is_default = TRUE, updated_at = CURRENT_TIMESTAMP WHERE template_id = $1', [templateId]);
    const template = await fetchMergedTemplate(templateId);
    res.json({ message: 'Default template updated', template });
  } catch (error) {
    console.error('Failed to set default invoice template:', error);
    res.status(500).json({ message: 'Failed to set default invoice template' });
  }
});

router.post('/upload-logo', authMiddleware, requireSuperAdmin, upload.single('logo'), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({ message: 'Logo file is required' });
  }

  res.json({
    message: 'Logo uploaded successfully',
    logo_path: `/uploads/logos/${req.file.filename}`,
    original_name: req.file.originalname,
  });
});

router.post('/generate-pdf', authMiddleware, async (req, res) => {
  try {
    const templateId = req.body.template_id || req.body.templateId;
    let template = req.body.template;

    if (!template && templateId) {
      template = await fetchMergedTemplate(Number(templateId));
    }

    if (!template) {
      const defaultTemplate = await db.query('SELECT template_id FROM invoice_templates WHERE is_default = TRUE ORDER BY updated_at DESC LIMIT 1');
      if (defaultTemplate.rows.length > 0) {
        template = await fetchMergedTemplate(defaultTemplate.rows[0].template_id);
      }
    }

    if (!template) {
      template = DEFAULT_TEMPLATE_CONFIG;
    }

    let defaultTaxRate = 0;
    try {
      const gstRes = await db.query('SELECT gst_enabled, default_tax_rate FROM gst_settings LIMIT 1');
      if (gstRes.rows.length > 0 && gstRes.rows[0].gst_enabled) {
        defaultTaxRate = parseFloat(gstRes.rows[0].default_tax_rate || 5);
      }
    } catch (e) { console.warn('Could not fetch gst_settings:', e.message); }

    let invoicePayload = req.body.invoice || req.body;
    if (invoicePayload.items && Array.isArray(invoicePayload.items)) {
      invoicePayload.items = invoicePayload.items.map(item => {
        if (item.tax === undefined || item.tax === null || item.tax === '') {
          return { ...item, tax: defaultTaxRate };
        }
        return item;
      });
    }

    const pdfBuffer = await generateInvoicePdfBuffer({ invoice: invoicePayload, template });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename=invoice-${Date.now()}.pdf`);
    res.send(pdfBuffer);
  } catch (error) {
    console.error('Failed to generate invoice PDF:', error);
    res.status(500).json({ message: 'Failed to generate invoice PDF' });
  }
});

router.get('/:id/css', authMiddleware, async (req, res) => {
  try {
    const templateId = Number(req.params.id);
    const merged = await fetchMergedTemplate(templateId);
    if (!merged) {
      return res.status(404).json({ message: 'Template not found' });
    }

    res.json({ cssVariables: buildCssVariables(merged) });
  } catch (error) {
    console.error('Failed to fetch invoice CSS variables:', error);
    res.status(500).json({ message: 'Failed to fetch invoice CSS variables' });
  }
});

module.exports = router;