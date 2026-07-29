const puppeteer = require('puppeteer');
require('dotenv').config();

const generateInvoicePdfBuffer = async ({ invoice = {}, template }) => {
  const browser = await puppeteer.launch({
    headless: 'new',
    args: ['--no-sandbox', '--disable-setuid-sandbox'],
  });

  try {
    const page = await browser.newPage();
    const orderId = invoice.order_id || invoice.id || 'FG-ORD-582149';
    
    // Default to the Vite dev server for local, or production URL from env
    const frontendUrl = process.env.FRONTEND_URL || 'http://localhost:5173';
    const invoiceUrl = `${frontendUrl}/public-invoice/${orderId}`;
    
    // Navigate to the React public invoice viewer and wait for it to fully load
    await page.goto(invoiceUrl, { waitUntil: 'networkidle0', timeout: 30000 });
    
    let pdfOptions = {
      printBackground: true,
      preferCSSPageSize: true,
    };

    const paperSize = template?.print?.paperSize || 'A4';
    const orientation = template?.print?.orientation || 'Portrait';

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
