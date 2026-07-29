const PDFDocument = require('pdfkit');
const path = require('path');
const fs = require('fs');

const paperSizeMap = {
  A4: [595.28, 841.89],
  A5: [419.53, 595.28],
};

const getPaperSize = (paperSize, orientation) => {
  if (paperSize === 'Thermal Roll') {
    return [226.77, 900];
  }

  const size = paperSizeMap[paperSize] || paperSizeMap.A4;
  return orientation === 'Landscape' ? [size[1], size[0]] : size;
};

const money = (value) => `₹${Number(value || 0).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

const resolveFont = (fontFamily) => {
  switch ((fontFamily || '').toLowerCase()) {
    case 'times new roman':
      return 'Times-Roman';
    case 'open sans':
    case 'poppins':
    case 'inter':
    case 'roboto':
    default:
      return 'Helvetica';
  }
};

const resolveLogoPath = (logoValue) => {
  if (!logoValue || typeof logoValue !== 'string') return null;
  if (logoValue.startsWith('data:image')) return logoValue;
  const normalized = logoValue.replace(/^\//, '');
  const absolutePath = path.join(__dirname, '..', normalized);
  return fs.existsSync(absolutePath) ? absolutePath : null;
};

const generateInvoicePdfBuffer = ({ invoice = {}, template }) =>
  new Promise((resolve, reject) => {
    const doc = new PDFDocument({
      size: getPaperSize(template.paper_size, template.orientation),
      margin: 24,
      layout: template.orientation === 'Landscape' ? 'landscape' : 'portrait',
      bufferPages: true,
    });

    const chunks = [];
    doc.on('data', (chunk) => chunks.push(chunk));
    doc.on('end', () => resolve(Buffer.concat(chunks)));
    doc.on('error', reject);

    const font = resolveFont(template.font_family);
    const primary = template.primary_color || '#0a4a34';
    const accent = template.color_settings?.accent_color || primary;

    doc.font(font);

    const logoPath = resolveLogoPath(template.company_logo);
    if (logoPath) {
      try {
        doc.image(logoPath, 24, 24, { fit: [64, 64] });
      } catch {
        // Logo rendering should not block PDF generation.
      }
    }

    doc.roundedRect(20, 20, doc.page.width - 40, 90, 16).fillAndStroke('#ffffff', template.color_settings?.border_color || '#dbe7df');
    doc.fillColor('#111827').fontSize(20).font(font).text(template.company_name, 32, 34);
    doc.fillColor('#6b7280').fontSize(10).text(template.footer_text || 'Fresh Guru invoice', 32, 58);
    doc.fillColor(primary).fontSize(11).text(template.layout_type, doc.page.width - 170, 36, { width: 140, align: 'right' });

    let y = 132;
    doc.fillColor('#111827').fontSize(12).text(`Invoice No: ${invoice.invoice_no || invoice.order_id || 'FG-INV-0001'}`, 24, y);
    doc.text(`Customer: ${invoice.customer_name || 'Walk-in Customer'}`, 24, y + 16);
    doc.text(`Date: ${invoice.date || new Date().toLocaleDateString('en-IN')}`, 24, y + 32);

    if (template.show_qr) {
      doc.roundedRect(doc.page.width - 104, y - 2, 80, 80, 12).strokeColor(template.color_settings?.border_color || '#dbe7df').stroke();
      doc.fillColor('#6b7280').fontSize(8).text('Scan & Pay QR', doc.page.width - 98, y + 28, { width: 68, align: 'center' });
    }

    y += 72;
    doc.moveTo(24, y).lineTo(doc.page.width - 24, y).strokeColor(template.color_settings?.border_color || '#dbe7df').stroke();
    y += 14;

    const columns = [
      { key: 'name', label: 'Item', width: 170 },
      ...(template.layout_settings?.table_columns?.hsn ? [{ key: 'hsn', label: 'HSN', width: 50 }] : []),
      ...(template.layout_settings?.table_columns?.qty !== false ? [{ key: 'qty', label: 'Qty', width: 45 }] : []),
      ...(template.layout_settings?.table_columns?.unit !== false ? [{ key: 'unit', label: 'Unit', width: 50 }] : []),
      { key: 'rate', label: 'Rate', width: 60 },
      ...(template.show_discount ? [{ key: 'discount', label: 'Discount', width: 68 }] : []),
      ...(template.show_gst ? [{ key: 'tax', label: 'GST', width: 52 }] : []),
      { key: 'amount', label: 'Amount', width: 70 },
    ];

    const startX = 24;
    let cursorX = startX;
    doc.fillColor(template.color_settings?.table_color || '#d1fae5').roundedRect(24, y, doc.page.width - 48, 22, 6).fill();
    doc.fillColor('#111827').fontSize(9).font(font).font('Helvetica-Bold');
    columns.forEach((column) => {
      doc.text(column.label, cursorX, y + 6, { width: column.width, align: 'left' });
      cursorX += column.width;
    });

    y += 30;
    doc.font(font).fontSize(9).fillColor('#111827');

    const items = Array.isArray(invoice.items) ? invoice.items : [];
    let subtotal = 0;
    let totalDiscount = 0;
    let totalTax = 0;

    items.forEach((item) => {
      const lineAmount = Number(item.qty || 0) * Number(item.rate || 0);
      const discount = Number(item.discount || 0);
      const taxable = lineAmount - discount;
      const taxAmount = template.show_gst ? (taxable * Number(item.tax || 0)) / 100 : 0;
      subtotal += taxable;
      totalDiscount += discount;
      totalTax += taxAmount;

      cursorX = startX;
      const rowHeight = 20;
      doc.fillColor('#111827');
      doc.text(item.name || '-', cursorX, y, { width: 170 });
      cursorX += 170;
      if (template.layout_settings?.table_columns?.hsn) {
        doc.text(item.hsn || '-', cursorX, y, { width: 50 });
        cursorX += 50;
      }
      if (template.layout_settings?.table_columns?.qty !== false) {
        doc.text(String(item.qty ?? ''), cursorX, y, { width: 45, align: 'right' });
        cursorX += 45;
      }
      if (template.layout_settings?.table_columns?.unit !== false) {
        doc.text(item.unit || '-', cursorX, y, { width: 50, align: 'right' });
        cursorX += 50;
      }
      doc.text(money(item.rate), cursorX, y, { width: 60, align: 'right' });
      cursorX += 60;
      if (template.show_discount) {
        doc.fillColor('#b45309').text(money(discount), cursorX, y, { width: 68, align: 'right' });
        cursorX += 68;
      }
      if (template.show_gst) {
        doc.fillColor(accent).text(`${Number(item.tax || 0)}%`, cursorX, y, { width: 52, align: 'right' });
        cursorX += 52;
      }
      doc.fillColor('#111827').text(money(taxable + taxAmount), cursorX, y, { width: 70, align: 'right' });
      y += rowHeight;
    });

    y += 12;
    doc.moveTo(24, y).lineTo(doc.page.width - 24, y).strokeColor(template.color_settings?.border_color || '#dbe7df').stroke();
    y += 14;

    const grandTotal = subtotal + totalTax;
    const rightX = doc.page.width - 160;
    doc.fillColor('#111827').fontSize(10).text(`Subtotal: ${money(subtotal)}`, rightX, y, { width: 136, align: 'right' });
    y += 14;
    if (template.show_discount) {
      doc.fillColor('#b45309').text(`Discount: ${money(totalDiscount)}`, rightX, y, { width: 136, align: 'right' });
      y += 14;
    }
    if (template.show_gst) {
      doc.fillColor(accent).text(`GST: ${money(totalTax)}`, rightX, y, { width: 136, align: 'right' });
      y += 14;
    }
    doc.fillColor(primary).fontSize(12).font('Helvetica-Bold').text(`Total: ${money(grandTotal)}`, rightX, y + 2, { width: 136, align: 'right' });

    y += 30;
    doc.font(font).fontSize(9).fillColor('#374151');
    if (template.footer_text) {
      doc.text(template.footer_text, 24, y, { width: doc.page.width - 48 });
      y += 16;
    }
    if (invoice.note) {
      doc.text(invoice.note, 24, y, { width: doc.page.width - 48 });
    }

    doc.end();
  });

module.exports = {
  generateInvoicePdfBuffer,
};