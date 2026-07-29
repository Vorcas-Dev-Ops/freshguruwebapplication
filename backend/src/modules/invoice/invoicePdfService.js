const puppeteer = require('puppeteer');

// Helper to convert number to words (Indian/International)
function convertNumberToWords(amount, format = 'Indian') {
  const roundedAmount = Math.round(amount * 100) / 100;
  const parts = String(roundedAmount).split('.');
  const integerPart = parseInt(parts[0], 10);
  const decimalPart = parts[1] ? parseInt(parts[1].padEnd(2, '0'), 10) : 0;

  function toWords(num) {
    const ones = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];
    
    if (num < 20) return ones[num];
    if (num < 100) return tens[Math.floor(num / 10)] + (num % 10 !== 0 ? ' ' + ones[num % 10] : '');
    
    if (format === 'Indian') {
      if (num < 1000) return ones[Math.floor(num / 100)] + ' Hundred' + (num % 100 !== 0 ? ' and ' + toWords(num % 100) : '');
      if (num < 100000) return toWords(Math.floor(num / 1000)) + ' Thousand' + (num % 1000 !== 0 ? ' ' + toWords(num % 1000) : '');
      if (num < 10000000) return toWords(Math.floor(num / 100000)) + ' Lakh' + (num % 100000 !== 0 ? ' ' + toWords(num % 100000) : '');
      return toWords(Math.floor(num / 10000000)) + ' Crore' + (num % 10000000 !== 0 ? ' ' + toWords(num % 10000000) : '');
    } else {
      if (num < 1000) return ones[Math.floor(num / 100)] + ' Hundred' + (num % 100 !== 0 ? ' and ' + toWords(num % 100) : '');
      if (num < 1000000) return toWords(Math.floor(num / 1000)) + ' Thousand' + (num % 1000 !== 0 ? ' ' + toWords(num % 1000) : '');
      if (num < 1000000000) return toWords(Math.floor(num / 1000000)) + ' Million' + (num % 1000000 !== 0 ? ' ' + toWords(num % 1000000) : '');
      return toWords(Math.floor(num / 1000000000)) + ' Billion' + (num % 1000000000 !== 0 ? ' ' + toWords(num % 1000000000) : '');
    }
  }

  const integerWords = toWords(integerPart) || 'Zero';
  const decimalWords = decimalPart ? toWords(decimalPart) : '';

  if (decimalPart) {
    return `${integerWords} Rupees and ${decimalWords} Paise Only`;
  }
  return `${integerWords} Rupees Only`;
}

// Generate the HTML for Puppeteer
const buildInvoiceHtml = (invoice, template) => {
  const items = invoice.items || [];
  const subtotal = items.reduce((sum, item) => sum + (Number(item.qty || item.quantity || 0) * Number(item.rate || item.price_at_order || 0)), 0);
  const discountTotal = items.reduce((sum, item) => sum + (Number(item.discount || 0)), 0);
  const taxableAmount = subtotal - discountTotal;
  const taxTotal = items.reduce((sum, item) => sum + (((Number(item.qty || item.quantity || 0) * Number(item.rate || item.price_at_order || 0)) - Number(item.discount || 0)) * (Number(item.tax || 5) / 100)), 0);
  const deliveryCharge = template.totals?.showDeliveryCharges ? (template.totals?.deliveryCharges || 12) : 0;
  const rawTotal = taxableAmount + taxTotal + deliveryCharge;
  const grandTotal = template.totals?.showRoundOff ? Math.round(rawTotal) : rawTotal;
  const savedAmount = discountTotal;

  const fontName = template.typography?.fontFamily || 'Inter';
  const primaryColor = template.colors?.primary || '#0a4a34';
  const borderCol = template.colors?.border || '#dbe7df';
  const headerBg = template.colors?.headerBg || '#f0fdf4';
  const tableHeader = template.colors?.tableHeader || '#ecfdf5';
  const footerBg = template.colors?.footer || '#f8faf9';
  const taxHighlight = template.colors?.gst || '#15803d';
  const discountHighlight = template.colors?.discount || '#b45309';

  const rowPadding = template.typography?.lineSpacing === 'compact' ? '4px' : template.typography?.lineSpacing === 'spacious' ? '12px' : '8px';
  const baseFontSize = template.typography?.textSize === 'small' ? '11px' : template.typography?.textSize === 'large' ? '14px' : '12px';
  const headingFontWeight = template.typography?.headingWeight === 'light' ? '300' : template.typography?.headingWeight === 'regular' ? '400' : template.typography?.headingWeight === 'semibold' ? '600' : template.typography?.headingWeight === 'extrabold' ? '900' : '700';

  const cleanLogoUrl = template.branding?.logoDataUrl || template.branding?.logoUrl || '';
  const upiId = template.payment?.upiId || 'freshguru@upi';
  const cleanUpi = encodeURIComponent(upiId);
  const cleanName = encodeURIComponent(template.branding?.companyName || 'Fresh Guru');
  const upiQrUrl = `https://api.qrserver.com/v1/create-qr-code/?size=120x120&data=upi://pay?pa=${cleanUpi}%26pn=${cleanName}%26am=${grandTotal}%26cu=INR`;

  const showHsn = template.table?.showHsn !== false;
  const showQty = template.table?.showQty !== false;
  const showRate = template.table?.showRate !== false;
  const showDiscount = template.table?.showDiscount !== false;
  const showTax = template.table?.showTax !== false;
  const showAmount = template.table?.showAmount !== false;
  const showSku = template.table?.showSku === true;
  const showBarcode = template.table?.showBarcode === true;

  let colSpanCount = 2; // index + name
  if (showSku) colSpanCount++;
  if (showBarcode) colSpanCount++;
  if (showHsn) colSpanCount++;
  if (showQty) colSpanCount++;
  if (showRate) colSpanCount++;
  if (showDiscount) colSpanCount++;
  if (showTax) colSpanCount++;

  const isThermal = template.print?.paperSize?.includes('Thermal');

  // HTML Page Layout styles
  return `
    <!DOCTYPE html>
    <html lang="en">
    <head>
      <meta charset="UTF-8">
      <title>Invoice - ${invoice.invoice_no || invoice.order_id || 'FG-INV'}</title>
      <link href="https://fonts.googleapis.com/css2?family=Inter:wght@300;400;600;700;900&family=Poppins:wght@300;400;600;700;900&family=Roboto:wght@300;400;600;700;900&family=Open+Sans:wght@300;400;600;700;900&display=swap" rel="stylesheet">
      <style>
        :root {
          --primary-color: ${primaryColor};
          --border-color: ${borderCol};
          --header-bg: ${headerBg};
          --table-header: ${tableHeader};
          --footer-bg: ${footerBg};
          --tax-color: ${taxHighlight};
          --discount-color: ${discountHighlight};
          --base-font: '${fontName}', sans-serif;
        }

        body {
          margin: 0;
          padding: ${isThermal ? '5mm' : '15mm'};
          font-family: var(--base-font);
          font-size: ${baseFontSize};
          color: #1f2937;
          background-color: #ffffff;
          line-height: 1.4;
          box-sizing: border-box;
        }

        .header-title {
          text-align: center;
          margin-bottom: 20px;
        }
        .header-title h2 {
          font-size: 22px;
          margin: 0;
          font-weight: 900;
          text-transform: uppercase;
          letter-spacing: 2px;
          color: var(--primary-color);
        }
        .header-title p {
          font-size: 10px;
          color: #6b7280;
          margin: 5px 0 0;
          font-style: italic;
        }

        .branding-card {
          border: 1px solid var(--border-color);
          border-radius: 8px;
          padding: 15px;
          margin-bottom: 20px;
          display: flex;
          justify-content: space-between;
          align-items: flex-start;
          background-color: var(--header-bg);
        }
        .branding-details h1 {
          font-size: 24px;
          margin: 0 0 5px;
          font-weight: ${headingFontWeight};
          color: var(--primary-color);
          line-height: 1.1;
        }
        .branding-details p {
          margin: 3px 0;
          font-size: 11px;
          color: #4b5563;
        }

        .logo-box {
          width: 70px;
          height: 70px;
          border-radius: 6px;
          border: 1px solid rgba(0,0,0,0.06);
          padding: 3px;
          display: flex;
          align-items: center;
          justify-content: center;
          background-color: #ffffff;
        }
        .logo-box img {
          max-width: 100%;
          max-height: 100%;
          object-contain: fit;
        }

        .meta-grid {
          display: grid;
          grid-template-cols: 1fr 1fr;
          gap: 15px;
          margin-bottom: 20px;
        }
        .meta-card {
          border: 1px solid var(--border-color);
          border-radius: 8px;
          padding: 12px;
          background-color: #fafbfc;
        }
        .meta-card h4 {
          margin: 0 0 8px;
          font-size: 10px;
          font-weight: 900;
          text-transform: uppercase;
          letter-spacing: 1px;
          color: var(--primary-color);
        }
        .meta-card p {
          margin: 4px 0;
          font-size: 11.5px;
        }

        table {
          width: 100%;
          border-collapse: collapse;
          border: 1px solid var(--border-color);
          margin-bottom: 20px;
        }
        th {
          background-color: var(--table-header);
          font-weight: 700;
          border: 1px solid var(--border-color);
          padding: ${rowPadding};
          text-align: center;
          font-size: 11.5px;
        }
        td {
          border: 1px solid var(--border-color);
          padding: ${rowPadding};
          text-align: center;
        }
        .text-left { text-align: left; }
        .text-right { text-align: right; }
        .font-mono { font-family: monospace; }
        .font-bold { font-weight: bold; }

        .summary-grid {
          display: grid;
          grid-template-cols: 1.2fr 0.8fr;
          gap: 20px;
          align-items: start;
        }
        .summary-left {
          display: flex;
          flex-col;
          gap: 10px;
        }
        .word-card {
          border: 1px solid var(--border-color);
          border-radius: 8px;
          padding: 10px;
          background-color: #fafbfc;
          font-size: 11px;
          margin-bottom: 12px;
        }
        .payment-qr-card {
          display: flex;
          gap: 15px;
          border: 1px solid var(--border-color);
          border-radius: 8px;
          padding: 12px;
          background-color: #ffffff;
        }
        .qr-img {
          width: 90px;
          height: 90px;
          border: 1px solid rgba(0,0,0,0.05);
          padding: 2px;
        }
        .payment-details p {
          margin: 3px 0;
          font-size: 11px;
        }

        .summary-right {
          border: 1px solid var(--border-color);
          border-radius: 8px;
          padding: 12px;
          background-color: #fafbfc;
          line-height: 2;
        }
        .summary-row {
          display: flex;
          justify-content: space-between;
          font-size: 11.5px;
        }
        .grand-total-row {
          display: flex;
          justify-content: space-between;
          border-top: 1px solid var(--border-color);
          padding-top: 8px;
          margin-top: 8px;
          font-size: 13.5px;
          font-weight: 900;
          color: var(--primary-color);
        }

        .footer-note {
          border-top: 1px solid var(--border-color);
          padding-top: 15px;
          margin-top: 30px;
          display: flex;
          justify-content: space-between;
          align-items: flex-end;
        }
        .footer-left {
          max-width: 60%;
          font-size: 11px;
        }
        .footer-right {
          text-align: right;
          font-size: 11px;
        }
        .sig-box {
          height: 50px;
          margin: 5px 0;
          display: flex;
          align-items: center;
          justify-content: flex-end;
        }
        .sig-box img {
          max-height: 100%;
        }

        /* Thermal receipt style override */
        .thermal-body {
          padding: 0;
          font-size: 10.5px;
        }
        .thermal-body .branding-card {
          background-color: transparent;
          border: none;
          flex-direction: column;
          align-items: center;
          text-align: center;
          padding: 0;
          margin-bottom: 12px;
        }
        .thermal-body .meta-grid {
          grid-template-cols: 1fr;
          gap: 5px;
          margin-bottom: 10px;
        }
        .thermal-body .meta-card {
          border: none;
          background-color: transparent;
          padding: 0;
        }
        .thermal-body table {
          border: none;
        }
        .thermal-body th, .thermal-body td {
          border-left: none;
          border-right: none;
          padding: 4px 2px;
        }
        .thermal-body .summary-grid {
          grid-template-cols: 1fr;
          gap: 10px;
        }
        .thermal-body .summary-right {
          border: none;
          background-color: transparent;
          padding: 0;
        }
        .thermal-body .footer-note {
          flex-direction: column;
          align-items: center;
          text-align: center;
        }
      </style>
    </head>
    <body class="${isThermal ? 'thermal-body' : ''}">

      <!-- Top Title -->
      <div class="header-title">
        <h2>${template.invoiceMode === 'delivery' ? 'Delivery Challan' : 'Tax Invoice'}</h2>
        ${template.branding?.tagline && template.header?.showTagline ? `<p>${template.branding.tagline}</p>` : ''}
      </div>

      <!-- Company Profile -->
      <div class="branding-card">
        <div class="branding-details">
          <h1>${template.branding?.companyName || 'Fresh Guru Wholesale'}</h1>
          ${template.header?.showAddress && template.branding?.address ? `<p>${template.branding.address}</p>` : ''}
          <p>
            ${template.header?.showPhone && template.branding?.phone ? `<span>Phone: <b>${template.branding.phone}</b></span>` : ''}
            ${template.header?.showEmail && template.branding?.email ? `<span style="margin-left: 10px">Email: ${template.branding.email}</span>` : ''}
          </p>
          ${template.header?.showGstin && template.branding?.gstin ? `<p>GSTIN: <span style="font-weight:bold; color: var(--tax-color)">${template.branding.gstin}</span></p>` : ''}
          ${template.header?.showWebsite && template.branding?.website ? `<p>Web: ${template.branding.website}</p>` : ''}
        </div>
        
        ${template.header?.showLogo && cleanLogoUrl ? `
          <div class="logo-box">
            <img src="${cleanLogoUrl}" alt="Logo">
          </div>
        ` : ''}
      </div>

      <!-- Billing Details -->
      <div class="meta-grid">
        <div class="meta-card">
          <h4>Billed To:</h4>
          <p class="font-bold">${invoice.customer_name || 'Walk-in Vendor'}</p>
          <p>${invoice.delivery_location || 'Not Specified'}</p>
          <p>Contact: ${invoice.customer_phone || '+91 99000 88000'}</p>
          <p>GSTIN: ${invoice.customer_gstin || '29BBBBB1111B2Z9'}</p>
        </div>
        <div class="meta-card">
          <h4>Invoice Details:</h4>
          <p><b>Invoice No:</b> <span class="font-mono font-bold">${invoice.invoice_no || invoice.order_id || 'FG-INV-001'}</span></p>
          <p><b>Billing Date:</b> ${invoice.date || new Date().toLocaleDateString('en-IN')}</p>
          <p><b>Billing Mode:</b> ${template.invoiceMode === 'wholesale' ? 'Wholesale Trade' : 'GST B2B Retail'}</p>
          <p><b>Status:</b> ${invoice.payment_status || 'Paid'}</p>
        </div>
      </div>

      <!-- Item Table -->
      <table>
        <thead>
          <tr>
            <th style="width: 5%">#</th>
            <th class="text-left" style="width: 35%">Description</th>
            ${showSku ? '<th style="width: 10%">SKU</th>' : ''}
            ${showBarcode ? '<th style="width: 10%">Barcode</th>' : ''}
            ${showHsn ? '<th style="width: 10%">HSN</th>' : ''}
            ${showQty ? '<th style="width: 8%">Qty</th>' : ''}
            ${showRate ? '<th class="text-right" style="width: 10%">Rate</th>' : ''}
            ${showDiscount ? '<th class="text-right" style="width: 10%">Disc.</th>' : ''}
            ${showTax ? '<th style="width: 10%">GST</th>' : ''}
            ${showAmount ? '<th class="text-right" style="width: 12%">Amount</th>' : ''}
          </tr>
        </thead>
        <tbody>
          ${items.map((item, idx) => {
            const qty = Number(item.qty || item.quantity || 0);
            const rate = Number(item.rate || item.price_at_order || 0);
            const discount = Number(item.discount || 0);
            const taxable = (qty * rate) - discount;
            const tax = Number(item.tax || 5);
            const itemTotal = taxable + (showTax ? (taxable * tax / 100) : 0);

            return `
              <tr>
                <td>${idx + 1}</td>
                <td class="text-left font-bold">${item.name || item.product_name || '-'}</td>
                ${showSku ? `<td>${item.sku || '-'}</td>` : ''}
                ${showBarcode ? `<td>${item.barcode || '-'}</td>` : ''}
                ${showHsn ? `<td class="font-mono">${item.hsn || item.hsn_code || '0808'}</td>` : ''}
                ${showQty ? `<td>${qty} ${item.unit || 'kg'}</td>` : ''}
                ${showRate ? `<td class="text-right font-mono">₹${rate.toFixed(2)}</td>` : ''}
                ${showDiscount ? `<td class="text-right font-mono" style="color: var(--discount-color)">-₹${discount.toFixed(2)}</td>` : ''}
                ${showTax ? `<td class="font-mono text-center" style="color: var(--tax-color)">${tax}%</td>` : ''}
                ${showAmount ? `<td class="text-right font-mono font-bold">₹${itemTotal.toFixed(2)}</td>` : ''}
              </tr>
            `;
          }).join('')}
          
          <!-- Totals Row -->
          <tr class="font-bold" style="background-color: var(--table-header)">
            <td colspan="${colSpanCount}" class="text-left">TOTAL</td>
            ${showDiscount ? `<td class="text-right font-mono" style="color: var(--discount-color)">₹${discountTotal.toFixed(2)}</td>` : ''}
            ${showTax ? `<td class="text-center font-mono" style="color: var(--tax-color)">₹${taxTotal.toFixed(2)}</td>` : ''}
            ${showAmount ? `<td class="text-right font-mono">₹${totalAmount.toFixed(2)}</td>` : ''}
          </tr>
        </tbody>
      </table>

      <!-- Dynamic Totals & QR Section -->
      <div class="summary-grid">
        <div class="summary-left">
          ${template.totals?.showGrouping ? `
            <div class="word-card">
              <span style="font-size: 9px; text-transform: uppercase; color: #9ca3af; display: block">Amount In Words:</span>
              <span class="font-bold" style="color: var(--primary-color)">${convertNumberToWords(grandTotal, template.amountInWords?.format)}</span>
            </div>
          ` : ''}

          <div class="payment-qr-card">
            ${template.payment?.showQr ? `
              <img src="${upiQrUrl}" class="qr-img" alt="UPI Pay QR">
            ` : ''}
            <div class="payment-details">
              <span style="font-size: 9px; text-transform: uppercase; color: #9ca3af; display: block">Bank Settlement details</span>
              <p><b>Bank:</b> ${template.payment?.bankName || 'HDFC Bank'}</p>
              <p><b>A/c No:</b> <span class="font-mono font-bold">${template.payment?.accountNumber || '12312312312'}</span></p>
              <p><b>IFSC Code:</b> <span class="font-mono font-bold">${template.payment?.ifscCode || 'HDFC000012'}</span></p>
              ${template.payment?.upiId ? `<p><b>UPI VPA:</b> <span class="font-mono">${template.payment.upiId}</span></p>` : ''}
            </div>
          </div>
        </div>

        <div class="summary-right">
          <div class="summary-row">
            <span>Subtotal:</span>
            <span class="font-mono font-bold">₹${subtotal.toFixed(2)}</span>
          </div>
          ${discountTotal > 0 ? `
            <div class="summary-row" style="color: var(--discount-color)">
              <span>Total Discount:</span>
              <span class="font-mono">-₹${discountTotal.toFixed(2)}</span>
            </div>
          ` : ''}
          ${taxTotal > 0 ? `
            <div class="summary-row" style="color: var(--tax-color)">
              <span>Tax Amount:</span>
              <span class="font-mono">₹${taxTotal.toFixed(2)}</span>
            </div>
          ` : ''}
          ${template.totals?.showDeliveryCharges ? `
            <div class="summary-row">
              <span>Delivery Charges:</span>
              <span class="font-mono font-bold">₹${deliveryCharge.toFixed(2)}</span>
            </div>
          ` : ''}
          <div class="grand-total-row">
            <span>Grand Total:</span>
            <span class="font-mono">₹${grandTotal.toFixed(2)}</span>
          </div>

          ${template.totals?.showSavedAmount && savedAmount > 0 ? `
            <div style="background-color: var(--header-bg); border: 1px solid var(--border-color); padding: 5px 10px; margin-top: 10px; border-radius: 4px; font-size: 11px; text-align: center; color: var(--tax-color); font-weight: bold">
              ✨ Total You Saved: ₹${savedAmount.toFixed(2)}
            </div>
          ` : ''}
        </div>
      </div>

      <!-- Footer section -->
      <div class="footer-note">
        <div class="footer-left">
          ${template.footer?.showTerms ? `
            <span style="font-size: 9px; text-transform: uppercase; color: #9ca3af; display: block; margin-bottom: 4px">Terms & Conditions</span>
            <div style="font-size: 9.5px; font-family: monospace; white-space: pre-line; color: #4b5563">
              ${template.footer?.terms || '1. Goods once sold are not returnable.'}
            </div>
          ` : ''}
        </div>
        <div class="footer-right">
          <span style="font-size: 11px">For <b>${template.branding?.companyName || 'Fresh Guru Wholesale'}</b></span>
          <div class="sig-box">
            ${template.footer?.signatureDataUrl ? `
              <img src="${template.footer.signatureDataUrl}" alt="Signature">
            ` : ''}
          </div>
          <div style="border-top: 1px solid #d1d5db; width: 150px; text-align: center; padding-top: 4px; font-weight: bold; margin-left: auto">
            ${template.footer?.signatureText || 'Authorized Signatory'}
          </div>
        </div>
      </div>

    </body>
    </html>
  `;
};

// Headless Puppeteer print operation
const generateInvoicePdfBuffer = async ({ invoice = {}, template }) => {
  const htmlContent = buildInvoiceHtml(invoice, template);
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    const page = await browser.newPage();
    await page.setContent(htmlContent, { waitUntil: 'networkidle0' });

    let pdfOptions = {
      printBackground: true,
    };

    const paperSize = template.print?.paperSize || 'A4';
    const orientation = template.print?.orientation || 'Portrait';

    if (paperSize.includes('Thermal Roll 80mm')) {
      pdfOptions.width = '80mm';
      pdfOptions.height = '220mm';
      pdfOptions.margin = { top: '5mm', right: '5mm', bottom: '5mm', left: '5mm' };
    } else if (paperSize.includes('Thermal Roll 58mm')) {
      pdfOptions.width = '58mm';
      pdfOptions.height = '180mm';
      pdfOptions.margin = { top: '3mm', right: '3mm', bottom: '3mm', left: '3mm' };
    } else {
      pdfOptions.format = paperSize === 'A5' ? 'A5' : 'A4';
      pdfOptions.landscape = orientation === 'Landscape';
      pdfOptions.margin = { top: '15mm', right: '15mm', bottom: '15mm', left: '15mm' };
    }

    const pdfBuffer = await page.pdf(pdfOptions);
    return pdfBuffer;
  } finally {
    await browser.close();
  }
};

module.exports = {
  generateInvoicePdfBuffer,
};
