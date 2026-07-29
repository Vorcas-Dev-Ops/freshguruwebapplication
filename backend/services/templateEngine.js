const DEFAULT_TEMPLATE_CONFIG = {
  template_name: 'Fresh Guru GST Theme',
  company_name: 'Fresh Guru Farms',
  company_logo: '',
  primary_color: '#0a4a34',
  font_family: 'Inter',
  layout_type: 'GST Invoice',
  paper_size: 'A4',
  orientation: 'Portrait',
  show_gst: true,
  show_discount: true,
  show_qr: true,
  footer_text: 'Thank you for shopping with Fresh Guru',
  layout_settings: {
    margins: { top: 24, right: 24, bottom: 24, left: 24 },
    table_columns: { qty: true, unit: true, hsn: true, barcode: false, discount: true, tax: true },
    spacing: { row_gap: 'comfortable', section_gap: 'normal' },
    text_sizes: { base: 14, company_name: 28, heading: 16 },
    header_visibility: { logo: true, address: true, gstin: true, email: true, phone: true },
  },
  color_settings: {
    header_color: '#ecfdf5',
    border_color: '#dbe7df',
    table_color: '#d1fae5',
    tax_color: '#15803d',
    accent_color: '#0a4a34',
    footer_color: '#f8faf9',
  },
};

const safeJsonParse = (value, fallback) => {
  if (!value) return fallback;
  if (typeof value === 'object') return value;
  try {
    return JSON.parse(value);
  } catch {
    return fallback;
  }
};

const toBoolean = (value, fallback = false) => {
  if (value === undefined || value === null || value === '') return fallback;
  if (typeof value === 'boolean') return value;
  return ['true', '1', 'yes', 'on'].includes(String(value).toLowerCase());
};

const parseTemplatePayload = (body = {}) => ({
  template_name: body.template_name || body.templateName || DEFAULT_TEMPLATE_CONFIG.template_name,
  company_name: body.company_name || body.companyName || DEFAULT_TEMPLATE_CONFIG.company_name,
  company_logo: body.company_logo || body.companyLogo || '',
  primary_color: body.primary_color || body.primaryColor || DEFAULT_TEMPLATE_CONFIG.primary_color,
  font_family: body.font_family || body.fontFamily || DEFAULT_TEMPLATE_CONFIG.font_family,
  layout_type: body.layout_type || body.layoutType || DEFAULT_TEMPLATE_CONFIG.layout_type,
  paper_size: body.paper_size || body.paperSize || DEFAULT_TEMPLATE_CONFIG.paper_size,
  orientation: body.orientation || DEFAULT_TEMPLATE_CONFIG.orientation,
  show_gst: toBoolean(body.show_gst ?? body.showGst, DEFAULT_TEMPLATE_CONFIG.show_gst),
  show_discount: toBoolean(body.show_discount ?? body.showDiscount, DEFAULT_TEMPLATE_CONFIG.show_discount),
  show_qr: toBoolean(body.show_qr ?? body.showQr, DEFAULT_TEMPLATE_CONFIG.show_qr),
  footer_text: body.footer_text || body.footerText || DEFAULT_TEMPLATE_CONFIG.footer_text,
  is_default: toBoolean(body.is_default ?? body.isDefault, false),
  layout_settings: safeJsonParse(body.layout_settings || body.layoutSettings, DEFAULT_TEMPLATE_CONFIG.layout_settings),
  color_settings: safeJsonParse(body.color_settings || body.colorSettings, DEFAULT_TEMPLATE_CONFIG.color_settings),
  template_config: safeJsonParse(body.template_config || body.templateConfig, {}),
});

const buildTemplateTheme = (templateRow, layoutRow = {}, colorRow = {}) => {
  if (!templateRow) return null;

  const templateConfig = safeJsonParse(templateRow.template_config, {});
  const layoutSettings = layoutRow && layoutRow.id ? layoutRow : {
    margins: {},
    table_columns: {},
    spacing: {},
    text_sizes: {},
    header_visibility: {},
  };

  return {
    template_id: templateRow.template_id,
    template_name: templateRow.template_name,
    company_name: templateRow.company_name,
    company_logo: templateRow.company_logo,
    primary_color: templateRow.primary_color,
    font_family: templateRow.font_family,
    layout_type: templateRow.layout_type,
    paper_size: templateRow.paper_size,
    orientation: templateRow.orientation,
    show_gst: templateRow.show_gst,
    show_discount: templateRow.show_discount,
    show_qr: templateRow.show_qr,
    footer_text: templateRow.footer_text,
    created_by: templateRow.created_by,
    created_at: templateRow.created_at,
    updated_at: templateRow.updated_at,
    is_default: templateRow.is_default,
    template_config: templateConfig,
    layout_settings: {
      margins: safeJsonParse(layoutSettings.margins, {}),
      table_columns: safeJsonParse(layoutSettings.table_columns, {}),
      spacing: safeJsonParse(layoutSettings.spacing, {}),
      text_sizes: safeJsonParse(layoutSettings.text_sizes, {}),
      header_visibility: safeJsonParse(layoutSettings.header_visibility, {}),
    },
    color_settings: {
      header_color: colorRow.header_color || templateConfig.header_color,
      border_color: colorRow.border_color || templateConfig.border_color,
      table_color: colorRow.table_color || templateConfig.table_color,
      tax_color: colorRow.tax_color || templateConfig.tax_color,
      accent_color: colorRow.accent_color || templateConfig.accent_color,
      footer_color: colorRow.footer_color || templateConfig.footer_color,
    },
  };
};

const buildCssVariables = (template) => ({
  '--primary-color': template.primary_color,
  '--header-color': template.color_settings.header_color || template.primary_color,
  '--border-color': template.color_settings.border_color || '#dbe7df',
  '--table-color': template.color_settings.table_color || '#d1fae5',
  '--tax-color': template.color_settings.tax_color || template.primary_color,
  '--footer-color': template.color_settings.footer_color || '#f8faf9',
  '--font-family': template.font_family,
});

module.exports = {
  DEFAULT_TEMPLATE_CONFIG,
  buildCssVariables,
  buildTemplateTheme,
  parseTemplatePayload,
  safeJsonParse,
  toBoolean,
};