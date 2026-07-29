import React, { useState, useEffect } from 'react';
import { Printer } from 'lucide-react';

// Helper to convert number to Indian/Western words
export function convertNumberToWords(amount, format = 'Indian') {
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
      if (num < 100) return toWords(num);
      if (num < 1000) return ones[Math.floor(num / 100)] + ' Hundred' + (num % 100 !== 0 ? ' and ' + toWords(num % 100) : '');
      if (num < 100000) return toWords(Math.floor(num / 1000)) + ' Thousand' + (num % 1000 !== 0 ? ' ' + toWords(num % 1000) : '');
      if (num < 10000000) return toWords(Math.floor(num / 100000)) + ' Lakh' + (num % 100000 !== 0 ? ' ' + toWords(num % 100000) : '');
      return toWords(Math.floor(num / 10000000)) + ' Crore' + (num % 10000000 !== 0 ? ' ' + toWords(num % 10000000) : '');
    } else {
      if (num < 100) return toWords(num);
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

// Simulated QR generator based on UPI params
export function getUpiQrUrl(upiId, amount, name) {
  const cleanUpi = encodeURIComponent(upiId);
  const cleanName = encodeURIComponent(name);
  return `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=upi://pay?pa=${cleanUpi}%26pn=${cleanName}%26am=${amount}%26cu=INR`;
}

export default function InvoiceTemplateViewer({ template, order, items: rawItems, previewMode = 'desktop' }) {
  const [localPaperSize, setLocalPaperSize] = useState(template?.print?.paperSize || 'A4');
  const [localOrientation, setLocalOrientation] = useState(template?.print?.orientation || 'Portrait');

  useEffect(() => {
    setLocalPaperSize(template?.print?.paperSize || 'A4');
    setLocalOrientation(template?.print?.orientation || 'Portrait');
  }, [template?.print?.paperSize, template?.print?.orientation]);

  if (!template) return null;

  const layout = template.layout?.id || 'gst1';
  const fontClass = template.typography?.fontFamily === 'Poppins' ? 'font-poppins' 
                  : template.typography?.fontFamily === 'Roboto' ? 'font-roboto' 
                  : template.typography?.fontFamily === 'Open Sans' ? 'font-opensans' 
                  : 'font-inter';

  const textSzClass = template.typography?.textSize === 'small' ? 'text-[11px]' 
                    : template.typography?.textSize === 'large' ? 'text-[14px]' 
                    : 'text-[12px]';

  const headingWeight = template.typography?.headingWeight === 'light' ? 'font-light'
                      : template.typography?.headingWeight === 'regular' ? 'font-normal'
                      : template.typography?.headingWeight === 'semibold' ? 'font-semibold'
                      : template.typography?.headingWeight === 'extrabold' ? 'font-black'
                      : 'font-bold';

  const companyNameSize = template.typography?.companyNameSize === 'small' ? 'text-[18px]'
                        : template.typography?.companyNameSize === 'medium' ? 'text-[24px]'
                        : template.typography?.companyNameSize === 'xl' ? 'text-[36px]'
                        : 'text-[30px]';

  const lineSpacing = template.typography?.lineSpacing === 'compact' ? 'py-1'
                    : template.typography?.lineSpacing === 'spacious' ? 'py-3'
                    : 'py-2';

  const primaryColor = template.colors?.primary || '#0a4a34';
  const borderStyle = template.table?.borderStyle || 'solid';
  const borderClass = borderStyle === 'dashed' ? 'border-dashed' 
                    : borderStyle === 'double' ? 'border-double border-b-4' 
                    : borderStyle === 'none' ? 'border-none' 
                    : 'border-solid';

  const showHsn = template.table?.showHsn;
  const showQty = template.table?.showQty;
  const showRate = template.table?.showRate;
  const showDiscount = template.table?.showDiscount;
  const showTax = template.table?.showTax;
  const showAmount = template.table?.showAmount;
  const showSku = template.table?.showSku;
  const showBarcode = template.table?.showBarcode;

  // Adapt sample items if no real items passed
  const displayItems = (rawItems && rawItems.length > 0) ? rawItems : (template.sample?.items || []);

  // Compute values
  const normalizedItems = displayItems.map(item => {
    const name = item.product_name || item.name || '';
    const qty = Number(item.quantity !== undefined ? item.quantity : (item.qty !== undefined ? item.qty : 0));
    const rate = Number(item.price_at_order !== undefined ? item.price_at_order : (item.rate !== undefined ? item.rate : 0));
    const discount = Number(item.discount || 0);
    const tax = Number(item.tax !== undefined ? item.tax : 0);
    const hsn = item.hsn || '';
    const sku = item.sku || '';
    const barcode = item.barcode || '';
    const unit = item.unit || 'kg';
    return { name, qty, rate, discount, tax, hsn, sku, barcode, unit };
  });

  const subtotal = normalizedItems.reduce((sum, item) => sum + (item.qty * item.rate), 0);
  const discountTotal = normalizedItems.reduce((sum, item) => sum + (item.discount || 0), 0);
  const taxableAmount = subtotal - discountTotal;
  const taxTotal = normalizedItems.reduce((sum, item) => sum + (((item.qty * item.rate) - item.discount) * item.tax) / 100, 0);
  const deliveryCharge = template.totals?.showDeliveryCharges ? (template.totals.deliveryCharges || 0) : 0;
  const redeemedCoins = Number(order?.redeemed_coins || 0);
  const totalAmount = Math.max(0, taxableAmount + taxTotal + deliveryCharge - redeemedCoins);
  const grandTotal = template.totals?.showRoundOff ? Math.round(totalAmount) : totalAmount;
  const savedAmount = discountTotal;

  // HSN Breakdown
  const hsnBreakdown = {};
  normalizedItems.forEach(item => {
    const hsn = item.hsn || '1234';
    const taxable = (item.qty * item.rate) - item.discount;
    const taxRate = item.tax;
    const taxAmount = (taxable * taxRate) / 100;
    
    if (!hsnBreakdown[hsn]) {
      hsnBreakdown[hsn] = { hsn, taxable: 0, taxRate, taxAmount: 0 };
    }
    hsnBreakdown[hsn].taxable += taxable;
    hsnBreakdown[hsn].taxAmount += taxAmount;
  });
  const hsnList = Object.values(hsnBreakdown);
  const totalTaxableSum = hsnList.reduce((sum, h) => sum + h.taxable, 0);
  const totalTaxSum = hsnList.reduce((sum, h) => sum + h.taxAmount, 0);

  const paperSize = localPaperSize;
  const orientation = localOrientation;
  const isLandscapeOrientation = orientation === 'Landscape';
  const isLandscape = layout === 'landscape1' || layout === 'landscape2' || isLandscapeOrientation;
  const isTally = layout === 'tally';
  const isThermal = paperSize.toLowerCase().includes('thermal') || layout.startsWith('thermal');
  const isMobile = previewMode === 'mobile';

  let containerMaxWidth = 'max-w-[794px] w-full mx-auto';
  let pageCssSize = 'A4';

  if (isThermal) {
    containerMaxWidth = paperSize.includes('58mm') ? 'max-w-[219px] w-full mx-auto' : 'max-w-[302px] w-full mx-auto';
    pageCssSize = paperSize.includes('58mm') ? '58mm auto' : '80mm auto';
  } else if (paperSize === 'A5') {
    containerMaxWidth = isLandscapeOrientation ? 'max-w-[794px] w-full mx-auto' : 'max-w-[559px] w-full mx-auto';
    pageCssSize = isLandscapeOrientation ? 'A5 landscape' : 'A5';
  } else {
    containerMaxWidth = isLandscapeOrientation ? 'max-w-[1122px] w-full mx-auto' : 'max-w-[794px] w-full mx-auto';
    pageCssSize = isLandscapeOrientation ? 'A4 landscape' : 'A4';
  }

  if (isMobile) containerMaxWidth = 'w-full';

  const outerBorder = isTally ? 'border-[3px] border-black' : isThermal ? 'border border-dashed border-gray-455' : '';
  const innerPadding = isThermal ? 'p-3' : isTally ? 'p-5' : 'p-8';

  // Order meta fields fallback
  const displayOrder = order || {
    order_id: 'Inv. 101',
    created_at: new Date().toLocaleDateString('en-GB'),
    due_date: new Date(Date.now() + 15 * 86400000).toLocaleDateString('en-GB'),
    customer_name: 'Classic Enterprises',
    delivery_location: 'Mehta Textiles, Marathalli Road, Bangalore, Karnataka, 560034',
    partner_phone: '8888888888',
    payment_status: 'Paid',
    payment_method: 'UPI'
  };

  const invoiceNo = displayOrder.order_id || displayOrder.id || 'Inv. 101';
  const orderDateFormatted = displayOrder.created_at ? new Date(displayOrder.created_at).toLocaleDateString('en-GB') : new Date().toLocaleDateString('en-GB');
  const dueDateFormatted = displayOrder.due_date ? new Date(displayOrder.due_date).toLocaleDateString('en-GB') : new Date(Date.now() + 15 * 86400000).toLocaleDateString('en-GB');

  return (
    <div 
      className={`bg-white text-black transition-all relative mx-auto shadow-sm ${innerPadding} ${outerBorder} ${fontClass} ${textSzClass} ${containerMaxWidth} invoice-print-container`}
      style={{ 
        marginTop: `${template.print?.topSpace || 0}px`,
        fontFamily: fontClass === 'font-poppins' ? 'Poppins' : fontClass === 'font-roboto' ? 'Roboto' : fontClass === 'font-opensans' ? 'Open Sans' : 'Inter',
        minHeight: isThermal ? 'auto' : isLandscape ? '700px' : '1050px'
      }}
    >
      <style>{`
        .invoice-print-container {
          --theme-border: ${isTally ? '#000000' : (template.colors?.border || '#dbe7df')};
        }
        .invoice-print-container .border,
        .invoice-print-container .border-b,
        .invoice-print-container .border-r,
        .invoice-print-container .border-t,
        .invoice-print-container .border-l {
          border-color: var(--theme-border) !important;
        }
        @media print {
          @page {
            size: ${pageCssSize};
            margin: 0;
          }
          .invoice-print-container {
            min-height: auto !important;
            margin-top: 0px !important;
            padding: 10px 15px !important;
            box-shadow: none !important;
            border: none !important;
          }
          .invoice-print-container table {
            margin-top: 6px !important;
          }
          .invoice-print-container th, .invoice-print-container td {
            padding: 3px 5px !important;
          }
          .invoice-print-container h1 {
            font-size: 18px !important;
          }
          .invoice-print-container h2 {
            font-size: 13px !important;
          }
          .invoice-print-container p {
            margin-top: 1px !important;
            margin-bottom: 1px !important;
          }
          /* Ensure everything fits on a single page */
          html, body, #root, .min-h-screen {
            height: 100% !important;
            min-height: 0 !important;
            display: block !important;
            overflow: visible !important;
            margin: 0 !important;
            padding: 0 !important;
          }
          /* Attempt to scale it so it forces into one page if slightly too big */
          body {
            -webkit-print-color-adjust: exact !important;
            print-color-adjust: exact !important;
            zoom: 0.95;
          }
          .invoice-print-container {
            page-break-inside: auto;
          }
        }
      `}</style>
      {/* Paper watermarks/orientation badges */}
      <div className="absolute top-2 right-2 text-[10px] font-bold text-slate-500 bg-slate-100 px-2 py-1 rounded flex items-center gap-2 select-none print:hidden shadow-sm border border-slate-200 z-50">
        <Printer className="w-3 h-3" />
        <select 
          value={localPaperSize}
          onChange={(e) => setLocalPaperSize(e.target.value)}
          className="bg-transparent outline-none cursor-pointer hover:text-slate-800"
        >
          <option value="A4">A4</option>
          <option value="A5">A5</option>
          <option value="Thermal (80mm)">Thermal (80mm)</option>
          <option value="Thermal (58mm)">Thermal (58mm)</option>
        </select>
        <span className="text-slate-300">|</span>
        <select 
          value={localOrientation}
          onChange={(e) => setLocalOrientation(e.target.value)}
          className="bg-transparent outline-none cursor-pointer hover:text-slate-800"
        >
          <option value="Portrait">Portrait</option>
          <option value="Landscape">Landscape</option>
        </select>
      </div>

      {/* Invoice copies */}
      {template.print?.duplicateCopy && (
        <div className="text-center mb-4 border border-black py-1.5 text-[11px] font-black uppercase tracking-wider text-slate-650 bg-slate-50">
          Original for Buyer
        </div>
      )}

      {/* GST template titles */}
      <div className="text-center mb-4">
        <h2 className="text-[17px] font-bold uppercase tracking-wider text-black m-0">
          {template.invoiceMode === 'delivery' ? 'Delivery Challan' : 'Tax Invoice'}
        </h2>
      </div>

      {/* Boxed Unified Company / Customer / Shipping Info */}
      <div className={`border bg-white rounded-xs overflow-hidden ${isTally ? 'border-black border-2' : isThermal ? 'border-dashed border-gray-300' : 'border-black'}`}>
        {/* Row 1: Company Profile */}
        <div 
          className={`p-3.5 border-b flex items-center ${isThermal ? 'flex-col text-center border-dashed border-gray-300' : 'justify-between border-black'}`}
          style={{ backgroundColor: template.colors?.headerBg || '#ffffff' }}
        >
          <div className={`flex items-center gap-4 ${isThermal ? 'flex-col' : ''}`}>
            {template.header?.showLogo && template.branding?.logoDataUrl && (
              <div className="w-24 h-24 border border-slate-200 p-1 flex items-center justify-center bg-slate-50 flex-shrink-0">
                <img src={template.branding?.logoDataUrl} alt="Logo" className="max-w-full max-h-full object-contain" />
              </div>
            )}
            {!template.branding?.logoDataUrl && template.header?.showLogo && (
              <div className="w-24 h-24 border border-dashed border-slate-300 p-1 flex items-center justify-center bg-slate-50 text-[10px] text-slate-400 flex-shrink-0 uppercase font-black">
                Image
              </div>
            )}
            <div>
              {template.branding?.showCompanyName && (
                <h1 
                  className={`${companyNameSize} ${headingWeight} tracking-tight leading-tight m-0 uppercase text-black ${isThermal ? 'text-[16px]' : ''}`} 
                  style={{ color: primaryColor }}
                >
                  {template.branding?.companyName}
                </h1>
              )}
              {template.header?.showPhone && <p className="mt-1.5 mb-0 text-[12px] text-slate-800">Phone: <b>{template.branding?.phone}</b></p>}
            </div>
          </div>
          {!isThermal && (
            <div className="text-right text-[11px] text-slate-500 font-medium">
              {template.header?.showEmail && <p className="m-0">Email: {template.branding?.email}</p>}
              {template.header?.showWebsite && <p className="m-0 mt-0.5">Web: {template.branding?.website}</p>}
            </div>
          )}
        </div>

        {isThermal ? (
          <div className="p-3 leading-relaxed text-center text-[10px]">
            <p className="font-bold text-[12px] mb-1">Invoice No.: {invoiceNo}</p>
            <p className="m-0">Date: {orderDateFormatted}</p>
            <p className="m-0 mt-2 font-bold text-black uppercase">To: {displayOrder.customer_name}</p>
          </div>
        ) : (
          <>
            {/* Row 2: Customer / Invoice details */}
            <div className={`grid border-b border-black ${isMobile ? 'grid-cols-1' : (isLandscape ? 'grid-cols-3' : 'grid-cols-12')}`}>
              <div className={`p-3 border-r border-black leading-relaxed ${isMobile ? 'col-span-1 border-b border-black' : (isLandscape ? 'col-span-1' : 'col-span-7')}`}>
                <h4 className="text-[10px] font-black uppercase text-slate-400 m-0 mb-1.5 tracking-wider" style={{ color: primaryColor }}>Bill To:</h4>
                <p className="font-black text-black uppercase m-0 text-[12.5px]">{displayOrder.customer_name || displayOrder.partner}</p>
                {template.header?.showAddress && <p className="text-slate-600 m-0 mt-0.5">{displayOrder.delivery_location || displayOrder.location || template.branding?.address}</p>}
                <p className="text-slate-600 m-0 mt-0.5">Contact No.: {displayOrder.partner_phone || displayOrder.phone || template.branding?.phone}</p>
              </div>
              {isLandscape && (
                <div className={`p-3 border-r border-black leading-relaxed ${isMobile ? 'col-span-1 border-b border-black' : 'col-span-1'}`}>
                  <h4 className="text-[10px] font-black uppercase text-slate-400 m-0 mb-1 tracking-wider" style={{ color: primaryColor }}>Ship To:</h4>
                  <p className="text-slate-600 m-0">{displayOrder.delivery_location || displayOrder.location || template.branding?.address}</p>
                </div>
              )}
              <div className={`p-3 leading-relaxed font-mono ${isMobile ? 'col-span-1' : (isLandscape ? 'col-span-1' : 'col-span-5')}`}>
                <h4 className="text-[10px] font-black uppercase text-slate-400 m-0 mb-1.5 tracking-wider not-mono" style={{ color: primaryColor }}>Invoice Details:</h4>
                <p className="m-0">Invoice No.: <span className="font-bold">{invoiceNo}</span></p>
                <p className="m-0">Date: {orderDateFormatted}</p>
                <p className="m-0">Due Date: {dueDateFormatted}</p>
              </div>
            </div>

            {/* Row 3: Ship To */}
            {!isLandscape && (
              <div className="p-3 leading-relaxed">
                <h4 className="text-[10px] font-black uppercase text-slate-400 m-0 mb-1 tracking-wider" style={{ color: primaryColor }}>Ship To:</h4>
                <p className="text-slate-600 m-0">{displayOrder.delivery_location || displayOrder.location || template.branding?.address}</p>
              </div>
            )}
          </>
        )}
      </div>

      <div className={isMobile ? 'overflow-x-auto w-full' : ''}>
        <table className={`w-full border-collapse mt-4 ${isThermal ? 'text-[10px]' : ''} ${isMobile ? 'min-w-[600px]' : ''}`} style={{ border: `1px solid ${template.colors?.border || '#dbe7df'}` }}>
          <thead>
            <tr 
              className={`font-bold border-b text-center text-slate-700 ${isTally ? 'border-b-2 border-black text-black' : ''} ${isThermal ? 'border-dashed border-gray-300' : ''}`} 
            style={{ 
              borderColor: isTally ? 'black' : template.colors?.border,
              backgroundColor: template.colors?.tableHeader || '#f8fafc'
            }}
          >
            <th className="p-2 border-r w-8" style={{ borderColor: isTally ? 'black' : template.colors?.border }}>#</th>
            {template.table?.showItemName && <th className="p-2 border-r text-left" style={{ borderColor: isTally ? 'black' : template.colors?.border }}>Item name</th>}
            {showSku && !isThermal && <th className="p-2 border-r" style={{ borderColor: isTally ? 'black' : template.colors?.border }}>SKU</th>}
            {showBarcode && !isThermal && <th className="p-2 border-r" style={{ borderColor: isTally ? 'black' : template.colors?.border }}>Barcode</th>}
            {showHsn && !isThermal && <th className="p-2 border-r" style={{ borderColor: isTally ? 'black' : template.colors?.border }}>HSN/SAC</th>}
            {showQty && <th className="p-2 border-r" style={{ borderColor: isTally ? 'black' : template.colors?.border }}>Quantity</th>}
            {showRate && !isThermal && <th className="p-2 border-r text-right" style={{ borderColor: isTally ? 'black' : template.colors?.border }}>Price/unit</th>}
            {showDiscount && !isThermal && <th className="p-2 border-r text-right" style={{ borderColor: isTally ? 'black' : template.colors?.border }}>Discount</th>}
            {showTax && !isThermal && <th className="p-2 border-r text-center" style={{ borderColor: isTally ? 'black' : template.colors?.border }}>GST</th>}
            {showAmount && <th className="p-2 text-right">Amount</th>}
          </tr>
        </thead>
        <tbody>
          {normalizedItems.map((item, idx) => {
            const itemTaxable = (item.qty * item.rate) - item.discount;
            const itemTax = (itemTaxable * item.tax) / 100;
            const itemTotal = itemTaxable + itemTax;
            return (
              <tr key={idx} className={`border-b ${borderClass} ${isThermal ? 'border-dashed border-gray-300' : ''}`} style={{ borderColor: isTally ? 'black' : template.colors?.border }}>
                <td className={`p-2 border-r text-center ${lineSpacing}`} style={{ borderColor: isTally ? 'black' : template.colors?.border }}>{idx + 1}</td>
                {template.table?.showItemName && <td className={`p-2 border-r text-left font-bold text-slate-900 ${lineSpacing}`} style={{ borderColor: isTally ? 'black' : template.colors?.border }}>{item.name}</td>}
                {showSku && !isThermal && <td className={`p-2 border-r text-center font-mono ${lineSpacing}`} style={{ borderColor: isTally ? 'black' : template.colors?.border }}>{item.sku}</td>}
                {showBarcode && !isThermal && <td className={`p-2 border-r text-center font-mono ${lineSpacing}`} style={{ borderColor: isTally ? 'black' : template.colors?.border }}>{item.barcode}</td>}
                {showHsn && !isThermal && <td className={`p-2 border-r text-center font-mono ${lineSpacing}`} style={{ borderColor: isTally ? 'black' : template.colors?.border }}>{item.hsn}</td>}
                {showQty && <td className={`p-2 border-r text-center ${lineSpacing}`} style={{ borderColor: isTally ? 'black' : template.colors?.border }}>{item.qty} {item.unit}</td>}
                {showRate && !isThermal && <td className={`p-2 border-r text-right font-mono ${lineSpacing}`} style={{ borderColor: isTally ? 'black' : template.colors?.border }}>₹ {item.rate.toFixed(2)}</td>}
                {showDiscount && !isThermal && <td className={`p-2 border-r text-right font-mono ${lineSpacing}`} style={{ borderColor: isTally ? 'black' : template.colors?.border, color: isTally ? 'inherit' : template.colors?.discount }}>₹ {item.discount.toFixed(2)}</td>}
                {showTax && !isThermal && (
                  <td className={`p-2 border-r text-center font-mono ${lineSpacing}`} style={{ borderColor: isTally ? 'black' : template.colors?.border, color: isTally ? 'inherit' : template.colors?.gst }}>
                    ₹ {itemTax.toFixed(2)} ({item.tax}%)
                  </td>
                )}
                {showAmount && <td className={`p-2 text-right font-mono font-bold ${lineSpacing}`}>₹ {itemTotal.toFixed(2)}</td>}
              </tr>
            );
          })}

          {/* Empty filler rows if minRows is set */}
          {!isThermal && Array.from({ length: Math.max(0, (template.table?.minRows || 0) - normalizedItems.length) }).map((_, idx) => (
            <tr key={`filler-${idx}`} className={`border-b ${borderClass} opacity-20`} style={{ borderColor: isTally ? 'black' : template.colors?.border }}>
              <td className="p-2 border-r text-center" style={{ borderColor: isTally ? 'black' : template.colors?.border }}>{normalizedItems.length + idx + 1}</td>
              {template.table?.showItemName && <td className="p-2 border-r" style={{ borderColor: isTally ? 'black' : template.colors?.border }}>&nbsp;</td>}
              {showSku && <td className="p-2 border-r" style={{ borderColor: isTally ? 'black' : template.colors?.border }}></td>}
              {showBarcode && <td className="p-2 border-r" style={{ borderColor: isTally ? 'black' : template.colors?.border }}></td>}
              {showHsn && <td className="p-2 border-r" style={{ borderColor: isTally ? 'black' : template.colors?.border }}></td>}
              {showQty && <td className="p-2 border-r" style={{ borderColor: isTally ? 'black' : template.colors?.border }}></td>}
              {showRate && <td className="p-2 border-r" style={{ borderColor: isTally ? 'black' : template.colors?.border }}></td>}
              {showDiscount && <td className="p-2 border-r" style={{ borderColor: isTally ? 'black' : template.colors?.border }}></td>}
              {showTax && <td className="p-2 border-r" style={{ borderColor: isTally ? 'black' : template.colors?.border }}></td>}
              {showAmount && <td className="p-2"></td>}
            </tr>
          ))}

          {/* Total Row */}
          <tr className={`font-bold border-b bg-slate-50 ${isTally ? 'border-b-2 border-black border-t-2 text-black' : ''} ${isThermal ? 'border-dashed border-gray-300 bg-white' : ''}`} style={{ borderColor: isTally ? 'black' : template.colors?.border }}>
            <td colSpan={template.table?.showItemName ? 2 : 1} className="p-2 border-r text-left" style={{ borderColor: isTally ? 'black' : template.colors?.border }}>TOTAL</td>
            {showSku && !isThermal && <td className="p-2 border-r" style={{ borderColor: isTally ? 'black' : template.colors?.border }}></td>}
            {showBarcode && !isThermal && <td className="p-2 border-r" style={{ borderColor: isTally ? 'black' : template.colors?.border }}></td>}
            {showHsn && !isThermal && <td className="p-2 border-r" style={{ borderColor: isTally ? 'black' : template.colors?.border }}></td>}
            {showQty && <td className="p-2 border-r text-center font-bold" style={{ borderColor: isTally ? 'black' : template.colors?.border }}>{normalizedItems.reduce((s, i) => s + i.qty, 0)}</td>}
            {showRate && !isThermal && <td className="p-2 border-r" style={{ borderColor: isTally ? 'black' : template.colors?.border }}></td>}
            {showDiscount && !isThermal && <td className="p-2 border-r text-right font-mono" style={{ borderColor: isTally ? 'black' : template.colors?.border, color: isTally ? 'inherit' : template.colors?.discount }}>₹ {discountTotal.toFixed(2)}</td>}
            {showTax && !isThermal && <td className="p-2 border-r text-center font-mono" style={{ borderColor: isTally ? 'black' : template.colors?.border, color: isTally ? 'inherit' : template.colors?.gst }}>₹ {taxTotal.toFixed(2)}</td>}
            {showAmount && <td className="p-2 text-right font-mono">₹ {totalAmount.toFixed(2)}</td>}
          </tr>
        </tbody>
      </table>
      </div>

      {/* Invoice Summary & Tax Details Split */}
      <div className={`grid gap-5 mt-4 items-start ${isMobile || isThermal ? 'grid-cols-1' : (isLandscape ? 'grid-cols-12' : 'grid-cols-12')}`}>
        {/* Left Block: Tax details, Description, Bank & QR */}
        <div className={`${isMobile || isThermal ? 'col-span-1' : 'col-span-7'} space-y-4`}>
          {/* Tax Summary Table */}
          {template.totals?.showTax && (
            <div className="border border-black overflow-hidden bg-white text-[11px]">
              <div className="bg-slate-50 p-2 font-bold border-b border-black">Tax Summary:</div>
              <div className={isMobile ? 'overflow-x-auto w-full' : ''}>
                <table className={`w-full text-center text-[10px] border-none m-0 border-collapse ${isMobile ? 'min-w-[450px]' : ''}`}>
                  <thead>
                    <tr className="bg-slate-50 border-b border-black font-bold">
                    <th className="p-1.5 border-r border-black">HSN/SAC</th>
                    <th className="p-1.5 border-r border-black text-right">Taxable amount(₹)</th>
                    <th className="p-1.5 border-r border-black" colSpan={2}>CGST</th>
                    <th className="p-1.5 border-r border-black" colSpan={2}>SGST</th>
                    <th className="p-1.5 text-right">Total Tax Amount(₹)</th>
                  </tr>
                  <tr className="bg-slate-50 border-b border-black font-bold text-[9px]">
                    <th className="p-1 border-r border-black"></th>
                    <th className="p-1 border-r border-black"></th>
                    <th className="p-1 border-r border-black text-center">Rate</th>
                    <th className="p-1 border-r border-black text-right">Amount</th>
                    <th className="p-1 border-r border-black text-center">Rate</th>
                    <th className="p-1 border-r border-black text-right">Amount</th>
                    <th className="p-1 text-right"></th>
                  </tr>
                </thead>
                <tbody>
                  {hsnList.map((h, i) => (
                    <tr key={i} className="border-b border-black font-mono">
                      <td className="p-1.5 border-r border-black text-center font-sans">{h.hsn}</td>
                      <td className="p-1.5 border-r border-black text-right">₹ {h.taxable.toFixed(2)}</td>
                      <td className="p-1.5 border-r border-black text-center font-sans">{(h.taxRate / 2).toFixed(1)}%</td>
                      <td className="p-1.5 border-r border-black text-right">₹ {(h.taxAmount / 2).toFixed(2)}</td>
                      <td className="p-1.5 border-r border-black text-center font-sans">{(h.taxRate / 2).toFixed(1)}%</td>
                      <td className="p-1.5 border-r border-black text-right">₹ {(h.taxAmount / 2).toFixed(2)}</td>
                      <td className="p-1.5 text-right font-bold">₹ {h.taxAmount.toFixed(2)}</td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 font-bold font-mono">
                    <td className="p-1.5 border-r border-black text-center font-sans">Total</td>
                    <td className="p-1.5 border-r border-black text-right">₹ {totalTaxableSum.toFixed(2)}</td>
                    <td className="p-1.5 border-r border-black text-center font-sans"></td>
                    <td className="p-1.5 border-r border-black text-right">₹ {(totalTaxSum / 2).toFixed(2)}</td>
                    <td className="p-1.5 border-r border-black text-center font-sans"></td>
                    <td className="p-1.5 border-r border-black text-right">₹ {(totalTaxSum / 2).toFixed(2)}</td>
                    <td className="p-1.5 text-right">₹ {totalTaxSum.toFixed(2)}</td>
                  </tr>
                </tbody>
              </table>
              </div>
            </div>
          )}

          {/* Description note */}
          {template.footer?.showDescription && (
            <div className="border border-black rounded-xs p-2 bg-white text-[11px] leading-relaxed">
              <span className="font-bold text-slate-400 block uppercase tracking-wider text-[9px] mb-0.5">Description:</span>
              <p className="m-0 text-slate-800 italic">{template.footer?.description || 'Sale Description'}</p>
            </div>
          )}

          {/* Payment Mode */}
          {template.footer?.showPaymentMode && (
            <div className="border border-black rounded-xs p-2 bg-white text-[11px] leading-relaxed mt-2">
              <span className="font-bold text-slate-400 uppercase tracking-wider text-[9px]">Payment Mode:</span> <span className="font-bold">{displayOrder.payment_method || 'UPI / Cash / Bank Transfer'}</span>
            </div>
          )}

          {/* Acknowledgement Text */}
          {template.footer?.showAcknowledgement && (
            <div className="border border-black rounded-xs p-2 bg-white text-[11px] leading-relaxed mt-2">
              <p className="m-0 text-slate-700 italic">{template.footer?.acknowledgementText}</p>
            </div>
          )}

          {/* Bank details & QR */}
          <div className={`border rounded-xs overflow-hidden bg-white text-[11px] ${isTally ? 'border-2 border-black' : isThermal ? 'border-dashed border-gray-300' : 'border-black'}`}>
            <div className={`bg-slate-50 p-2 font-bold border-b ${isTally ? 'border-black' : isThermal ? 'border-dashed border-gray-300' : 'border-black'}`}>Bank Details:</div>
            <div className={`p-3.5 flex ${isMobile ? 'flex-col items-center' : 'flex-col sm:flex-row items-center'} gap-4`}>
              {template.payment?.showQr && (
                <div className="w-[80px] h-[80px] border border-slate-100 flex-shrink-0 flex items-center justify-center p-1 bg-white">
                  <img 
                    src={getUpiQrUrl(template.payment?.upiId || '', grandTotal, template.branding?.companyName || 'Fresh Guru')} 
                    alt="QR" 
                    className="max-w-full max-h-full object-contain" 
                  />
                </div>
              )}
              <div className="leading-relaxed text-center sm:text-left">
                <p className="m-0">Bank Name: {template.payment?.bankName}</p>
                <p className="m-0">Bank Account No.: <span className="font-mono font-bold">{template.payment?.accountNumber}</span></p>
                <p className="m-0">Bank IFSC code: <span className="font-mono font-bold">{template.payment?.ifscCode}</span></p>
              </div>
            </div>
          </div>
        </div>

        {/* Right Block: Totals details */}
        <div className={`${isMobile || isThermal ? 'col-span-1' : 'col-span-5'} space-y-3.5`}>
          {/* Totals Box */}
          <div className={`border rounded-xs p-3.5 space-y-2 text-[12px] leading-relaxed ${isTally ? 'border-2 border-black bg-white' : isThermal ? 'border-dashed border-gray-300 bg-white' : 'border-black bg-slate-50/50'}`}>
            <div className="flex justify-between">
              <span>Sub Total :</span>
              <span className="font-mono font-bold">₹ {subtotal.toFixed(2)}</span>
            </div>
            {discountTotal > 0 && (
              <div className="flex justify-between text-amber-800" style={{ color: template.colors?.discount }}>
                <span>Discount :</span>
                <span className="font-mono font-bold">-₹ {discountTotal.toFixed(2)}</span>
              </div>
            )}
            {redeemedCoins > 0 && (
              <div className="flex justify-between text-amber-800" style={{ color: template.colors?.discount }}>
                <span>Coins Redeemed :</span>
                <span className="font-mono font-bold">-₹ {redeemedCoins.toFixed(2)}</span>
              </div>
            )}

            <div className="flex justify-between border-t border-black pt-2 font-black text-[13.5px]" style={{ color: primaryColor }}>
              <span>Total :</span>
              <span className="font-mono">₹ {grandTotal.toFixed(2)}</span>
            </div>
          </div>

          {/* Amount in words */}
          {template.totals?.showGrouping && (
            <div className={`border rounded-xs p-2.5 bg-white text-[11px] leading-normal ${isTally ? 'border-2 border-black' : isThermal ? 'border-dashed border-gray-300' : 'border-black'}`}>
              <span className="text-[10px] font-black uppercase text-slate-400 block tracking-wider mb-0.5">Invoice Amount In Words :</span>
              <span className="font-bold text-slate-800 leading-snug">
                {convertNumberToWords(grandTotal, template.amountInWords?.format)}
              </span>
            </div>
          )}

          {/* Received, Balance, You Saved */}
          <div className={`border rounded-xs p-3 bg-white text-[12px] space-y-2 ${isTally ? 'border-2 border-black' : isThermal ? 'border-dashed border-gray-300' : 'border-black'}`}>
            <div className="flex justify-between">
              <span>Received :</span>
              <span className="font-mono font-bold text-slate-800">₹ {(template.totals?.receivedAmount ?? 0).toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span>Balance :</span>
              <span className="font-mono font-bold text-slate-800">
                ₹ {Math.max(0, grandTotal - (template.totals?.showReceivedAmount ? (template.totals?.receivedAmount ?? 0) : 0)).toFixed(2)}
              </span>
            </div>
            {template.totals?.showPartyBalance && (
              <div className="flex justify-between border-t border-slate-200 mt-1 pt-1 text-slate-650">
                <span>Party Prev. Balance :</span>
                <span className="font-mono">₹ 1,250.00</span>
              </div>
            )}
            {template.totals?.showLoyaltyPoints && (
              <div className="flex justify-between text-indigo-700 font-bold border-t border-slate-200 pt-1">
                <span>Loyalty Points :</span>
                <span>{template.totals?.loyaltyPoints || 0} Pts</span>
              </div>
            )}
            {template.totals?.showSavedAmount && savedAmount > 0 && (
              <div className="flex justify-between border-t pt-2 border-dashed border-slate-300 text-emerald-800 font-bold">
                <span>You Saved :</span>
                <span className="font-mono">₹ {savedAmount.toFixed(2)}</span>
              </div>
            )}
          </div>
        </div>

        {/* Terms and conditions & Signature */}
        <div className={`border rounded-xs p-3 bg-white text-[11px] leading-relaxed ${isMobile || isThermal ? 'col-span-1' : 'col-span-12'} ${isTally ? 'border-2 border-black' : isThermal ? 'border-dashed border-gray-300 text-center' : 'border-black'}`}>
          {template.footer?.showTerms && (
            <div className="mb-3.5">
              <span className="font-bold text-[9px] text-slate-400 uppercase tracking-widest block mb-1">Terms & Conditions:</span>
              <div className="font-mono whitespace-pre-line text-slate-600 leading-normal text-[10px]">{template.footer?.terms}</div>
            </div>
          )}

          <div className={`border-t pt-3 flex ${isMobile || isThermal ? 'flex-col items-center gap-6' : 'justify-between items-end gap-6'} ${isTally ? 'border-black' : isThermal ? 'border-dashed border-gray-300' : 'border-black'}`}>
            <div className={`flex gap-6 ${isMobile ? 'w-full justify-around' : 'flex-1'}`}>
              {template.footer?.showReceivedBy && (
                <div className="flex flex-col items-center">
                  <div className="h-12 border-b border-dashed border-slate-300 w-32 mb-1" />
                  <span className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Receiver's Sign</span>
                </div>
              )}
              {template.footer?.showDeliveredBy && (
                <div className="flex flex-col items-center">
                  <div className="h-12 border-b border-dashed border-slate-300 w-32 mb-1" />
                  <span className="text-[10px] font-black uppercase text-slate-500 tracking-wider">Delivered By</span>
                </div>
              )}
            </div>
            
            <div className="flex flex-col items-end">
              <span className="font-bold text-slate-700 text-[11px]">For: {template.branding?.companyName}:</span>
              <div className="h-12 flex items-center justify-center my-1">
                {template.footer?.showSignature && template.footer?.signatureDataUrl && (
                  <img src={template.footer?.signatureDataUrl} alt="Sign" className="max-h-full object-contain" />
                )}
              </div>
              <span className="border-t border-slate-300 pt-1 w-32 text-center text-[10px] font-black uppercase text-slate-500 tracking-wider">
                {template.footer?.signatureText}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
