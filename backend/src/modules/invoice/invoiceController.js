const prisma = require('../../utils/prisma');
const pdfService = require('./invoicePdfService');

// Default factory template configuration in case none is in the database
const DEFAULT_TEMPLATE = {
  templateName: 'Fresh Guru GST Theme',
  layoutType: 'gst1',
  invoiceMode: 'gst-b2b',
  isDefault: true,
  branding: {
    companyName: 'Fresh Guru Wholesale PVT LTD',
    tagline: 'Fresh Fruits & Vegetables Delivered Daily',
    address: 'Plot 42, Logistics Park, Near Hebbal Flyover, Bangalore, Karnataka - 560001',
    gstin: '29AAAAA0000A1Z5',
    phone: '+91 98765 43210',
    email: 'ops@freshguru.in',
    website: 'www.freshguru.in',
    logoDataUrl: '',
    showCompanyName: true,
    showLogo: true,
  },
  colors: {
    primary: '#0a4a34',
    headerBg: '#f0fdf4',
    tableHeader: '#ecfdf5',
    border: '#dbe7df',
    footer: '#f8faf9',
    gst: '#15803d',
    discount: '#b45309',
  },
  typography: {
    fontFamily: 'Inter',
    textSize: 'medium',
    companyNameSize: 'large',
    headingWeight: 'bold',
    lineSpacing: 'comfortable',
    sectionSpacing: 'comfortable',
  },
  header: {
    showLogo: true,
    showAddress: true,
    showGstin: true,
    showEmail: true,
    showPhone: true,
    showWebsite: true,
    showTagline: true,
  },
  table: {
    borderStyle: 'solid',
    rowSpacing: 'compact',
    fontSize: 'medium',
    minRows: 5,
    showItemName: true,
    showHsn: true,
    showQty: true,
    showRate: true,
    showDiscount: true,
    showTax: true,
    showAmount: true,
    showBarcode: false,
    showSku: false,
  },
  totals: {
    showTotalQuantity: true,
    showDecimal: true,
    showReceivedAmount: false,
    showBalanceAmount: true,
    showPartyBalance: false,
    showTax: true,
    showSavedAmount: true,
    showGrouping: true,
    showRoundOff: true,
    showDeliveryCharges: false,
    deliveryCharges: 12,
  },
  amountInWords: {
    format: 'Indian',
  },
  footer: {
    showDescription: true,
    showTerms: true,
    showReceivedBy: true,
    showDeliveredBy: true,
    showSignature: true,
    showPaymentMode: true,
    showAcknowledgement: false,
    acknowledgementText: '',
    description: 'Fresh Fruits & Vegetables sourced directly from verified farming communities.',
    terms: '1. Goods once sold are not returnable.\n2. Subject to Bangalore jurisdiction.',
    signatureText: 'Authorized Signatory',
    signatureDataUrl: '',
    showAuthorizedSignatory: true,
    showDigitalSignature: false,
  },
  payment: {
    showQr: true,
    upiId: 'freshguru@upi',
    instructions: 'Scan & Pay QR',
    bankName: 'HDFC Bank Ltd',
    accountNumber: '1234567890',
    ifscCode: 'HDFC0000123',
    scanAndPay: true,
  },
  print: {
    paperSize: 'A4',
    orientation: 'Portrait',
    companyNameTextSize: 'large',
    invoiceTextSize: 'medium',
    topSpace: 0,
    duplicateCopy: false,
  },
};

const formatTemplateResponse = (t) => {
  if (!t) return DEFAULT_TEMPLATE;
  return {
    templateId: t.templateId,
    templateName: t.templateName,
    layout: { id: t.layoutType || 'gst1' },
    layoutType: t.layoutType,
    invoiceMode: t.invoiceMode,
    isDefault: t.isDefault,
    branding: t.companyBranding ? {
      companyName: t.companyBranding.companyName,
      tagline: t.companyBranding.tagline,
      address: t.companyBranding.address,
      gstin: t.companyBranding.gstin,
      phone: t.companyBranding.phone,
      email: t.companyBranding.email,
      website: t.companyBranding.website,
      logoDataUrl: t.companyBranding.logoUrl || '',
      showCompanyName: t.companyBranding.companyName ? true : false,
      showLogo: t.companyBranding.showLogo,
    } : DEFAULT_TEMPLATE.branding,
    colors: t.themeSettings ? {
      primary: t.themeSettings.primaryColor,
      headerBg: t.themeSettings.headerColor,
      tableHeader: t.themeSettings.tableHeaderColor,
      border: t.themeSettings.borderColor,
      footer: t.themeSettings.footerColor,
      gst: t.themeSettings.taxColor,
      discount: t.themeSettings.discountColor,
    } : DEFAULT_TEMPLATE.colors,
    typography: t.themeSettings ? {
      fontFamily: t.themeSettings.fontFamily,
      textSize: t.themeSettings.lineSpacing === 'compact' ? 'small' : t.themeSettings.lineSpacing === 'spacious' ? 'large' : 'medium',
      companyNameSize: t.themeSettings.headingWeight === 'light' ? 'small' : 'large',
      headingWeight: t.themeSettings.headingWeight,
      lineSpacing: t.themeSettings.lineSpacing,
      sectionSpacing: t.themeSettings.sectionSpacing,
    } : DEFAULT_TEMPLATE.typography,
    header: t.companyBranding ? {
      makeDefault: true,
      repeatHeader: true,
      showLogo: t.companyBranding.showLogo,
      showAddress: t.companyBranding.address ? true : false,
      showGstin: t.companyBranding.gstin ? true : false,
      showEmail: t.companyBranding.email ? true : false,
      showPhone: t.companyBranding.phone ? true : false,
      showWebsite: t.companyBranding.website ? true : false,
      showTagline: t.companyBranding.tagline ? true : false,
    } : DEFAULT_TEMPLATE.header,
    table: t.tableSettings ? {
      borderStyle: t.tableSettings.borderStyle,
      rowSpacing: t.tableSettings.rowSpacing,
      fontSize: t.tableSettings.fontSize,
      minRows: t.tableSettings.minRows,
      showItemName: t.tableSettings.showItemName,
      showHsn: t.tableSettings.showHsn,
      showQty: t.tableSettings.showQty,
      showRate: t.tableSettings.showRate,
      showDiscount: t.tableSettings.showDiscount,
      showTax: t.tableSettings.showTax,
      showAmount: t.tableSettings.showAmount,
      showBarcode: t.tableSettings.showBarcode,
      showSku: t.tableSettings.showSku,
    } : DEFAULT_TEMPLATE.table,
    totals: t.taxSettings ? {
      showTotalQuantity: t.taxSettings.showTotalQuantity,
      showDecimal: t.taxSettings.showDecimal,
      showReceivedAmount: t.taxSettings.showReceivedAmount,
      showBalanceAmount: t.taxSettings.showBalanceAmount,
      showPartyBalance: t.taxSettings.showPartyBalance,
      showTax: t.taxSettings.showTaxDetails,
      showSavedAmount: t.taxSettings.showSavedAmount,
      showGrouping: t.taxSettings.showGrouping,
      showRoundOff: t.taxSettings.showRoundOff,
      showDeliveryCharges: t.taxSettings.showDeliveryCharges,
      showLoyaltyPoints: t.taxSettings.showLoyaltyPoints,
    } : DEFAULT_TEMPLATE.totals,
    amountInWords: t.taxSettings ? {
      format: t.taxSettings.amountWordsFormat,
    } : DEFAULT_TEMPLATE.amountInWords,
    footer: t.companyBranding ? {
      showDescription: true,
      showTerms: true,
      showReceivedBy: true,
      showDeliveredBy: true,
      showSignature: true,
      showPaymentMode: t.companyBranding.scanAndPay,
      showAcknowledgement: t.companyBranding.showDigitalSignature,
      acknowledgementText: t.companyBranding.instructions || '',
      description: t.companyBranding.tagline || '',
      terms: 'Goods once sold are not returnable.',
      signatureText: t.companyBranding.signatureText,
      signatureDataUrl: t.companyBranding.signatureUrl || '',
      showAuthorizedSignatory: t.companyBranding.showAuthorizedSignatory,
      showDigitalSignature: t.companyBranding.showDigitalSignature,
    } : DEFAULT_TEMPLATE.footer,
    payment: t.companyBranding ? {
      showQr: t.companyBranding.scanAndPay,
      upiId: t.companyBranding.upiId,
      instructions: t.companyBranding.instructions,
      bankName: t.companyBranding.bankName,
      accountNumber: t.companyBranding.accountNumber,
      ifscCode: t.companyBranding.ifscCode,
      scanAndPay: t.companyBranding.scanAndPay,
    } : DEFAULT_TEMPLATE.payment,
    print: t.themeSettings ? {
      paperSize: t.layoutType === 'thermal' ? 'Thermal Roll 80mm' : 'A4',
      orientation: 'Portrait',
      topSpace: 0,
      duplicateCopy: false,
    } : DEFAULT_TEMPLATE.print,
    sample: {
      items: [
        { name: 'Fresh Apple Royal Gala', hsn: '08081000', unit: 'kg', qty: 10, rate: 180, discount: 50, tax: 5, sku: 'APP-GALA-01', barcode: '890103120012' },
        { name: 'Organic Spinach Bunches', hsn: '07090100', unit: 'bunch', qty: 25, rate: 24, discount: 10, tax: 0, sku: 'SPN-ORG-02', barcode: '890103120025' },
        { name: 'Fresh Tomato Hybrid Premium', hsn: '07020000', unit: 'kg', qty: 50, rate: 45, discount: 0, tax: 5, sku: 'TOM-HYB-03', barcode: '890103120038' },
      ],
    },
  };
};

const generateInvoicePdf = async (req, res) => {
  const { orderId, templateId, invoice: customInvoice, template: customTemplate } = req.body;

  try {
    let template = customTemplate;
    let invoice = customInvoice || req.body.invoice || req.body;

    // 1. Fetch template from DB if needed
    if (!template) {
      let dbTemplate;
      if (templateId) {
        dbTemplate = await prisma.invoiceTemplate.findUnique({
          where: { templateId: parseInt(templateId, 10) },
          include: {
            themeSettings: true,
            tableSettings: true,
            taxSettings: true,
            companyBranding: true,
          }
        });
      } else {
        dbTemplate = await prisma.invoiceTemplate.findFirst({
          where: { isDefault: true },
          include: {
            themeSettings: true,
            tableSettings: true,
            taxSettings: true,
            companyBranding: true,
          }
        });
      }
      template = formatTemplateResponse(dbTemplate);
    }

    // 2. Fetch order data from DB if orderId is provided
    if (orderId || req.body.order_id) {
      const oid = orderId || req.body.order_id;
      const order = await prisma.order.findFirst({
        where: {
          OR: [
            { id: parseInt(oid, 10) || -1 },
            { orderId: String(oid) }
          ]
        },
        include: {
          items: true
        }
      });

      if (order) {
        invoice = {
          invoice_no: `INV-2026-${order.id}`,
          order_id: order.orderId,
          customer_name: order.customerName,
          delivery_location: order.deliveryLocation,
          date: order.createdAt ? new Date(order.createdAt).toLocaleDateString('en-IN') : new Date().toLocaleDateString('en-IN'),
          payment_status: order.paymentStatus,
          payment_method: order.paymentMethod,
          items: order.items.map(item => ({
            name: item.productName || 'Fresh Item',
            qty: Number(item.quantity),
            unit: item.unit || 'kg',
            rate: Number(item.priceAtOrder),
            discount: 0,
            tax: 5,
          }))
        };
      }
    }

    // 3. Trigger Puppeteer to render PDF buffer
    const pdfBuffer = await pdfService.generateInvoicePdfBuffer({ invoice, template });

    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `inline; filename=invoice-${Date.now()}.pdf`);
    res.send(pdfBuffer);
  } catch (error) {
    console.error('Failed to generate Puppeteer PDF:', error);
    res.status(500).json({ message: 'Failed to generate Puppeteer PDF' });
  }
};

const getInvoiceTemplate = async (req, res) => {
  try {
    let dbTemplate = await prisma.invoiceTemplate.findFirst({
      where: { isDefault: true },
      include: {
        themeSettings: true,
        tableSettings: true,
        taxSettings: true,
        companyBranding: true,
      }
    });

    if (!dbTemplate) {
      return res.status(200).json(DEFAULT_TEMPLATE);
    }

    const template = formatTemplateResponse(dbTemplate);
    res.status(200).json(template);
  } catch (error) {
    console.error('Failed to get invoice template:', error);
    res.status(500).json({ message: 'Failed to fetch template' });
  }
};

const saveInvoiceTemplate = async (req, res) => {
  try {
    const t = req.body.template_config || req.body;
    const templateName = req.body.template_name || t.templateName || "Default Custom Template";
    const layoutType = req.body.layout_type || t.layout?.id || 'tally';
    
    const existing = await prisma.invoiceTemplate.findFirst({
      where: { isDefault: true }
    });

    const brandingData = {
      companyName: t.branding?.companyName || '',
      tagline: t.branding?.tagline || '',
      address: t.branding?.address || '',
      gstin: t.branding?.gstin || '',
      phone: t.branding?.phone || '',
      email: t.branding?.email || '',
      website: t.branding?.website || '',
      logoUrl: t.branding?.logoDataUrl || '',
      signatureUrl: t.footer?.signatureDataUrl || '',
      signatureText: t.footer?.signatureText || '',
      showAuthorizedSignatory: t.footer?.showAuthorizedSignatory ?? true,
      showDigitalSignature: t.footer?.showDigitalSignature ?? false,
      upiId: t.payment?.upiId || '',
      bankName: t.payment?.bankName || '',
      accountNumber: t.payment?.accountNumber || '',
      ifscCode: t.payment?.ifscCode || '',
      instructions: t.payment?.instructions || '',
      scanAndPay: t.payment?.scanAndPay ?? true,
      showLogo: t.header?.showLogo ?? true,
    };

    const themeData = {
      primaryColor: t.colors?.primary || '',
      borderColor: t.colors?.border || '',
      headerColor: t.colors?.headerBg || '',
      tableHeaderColor: t.colors?.tableHeader || '',
      footerColor: t.colors?.footer || '',
      taxColor: t.colors?.gst || '',
      discountColor: t.colors?.discount || '',
      fontFamily: t.typography?.fontFamily || '',
      headingWeight: t.typography?.headingWeight || '',
      lineSpacing: t.typography?.lineSpacing || '',
      sectionSpacing: t.typography?.sectionSpacing || '',
    };

    const tableData = {
      showItemName: t.table?.showItemName ?? true,
      showHsn: t.table?.showHsn ?? true,
      showQty: t.table?.showQty ?? true,
      showRate: t.table?.showRate ?? true,
      showDiscount: t.table?.showDiscount ?? true,
      showTax: t.table?.showTax ?? true,
      showAmount: t.table?.showAmount ?? true,
      showBarcode: t.table?.showBarcode ?? false,
      showSku: t.table?.showSku ?? false,
      borderStyle: t.table?.borderStyle || 'solid',
      rowSpacing: t.table?.rowSpacing || 'compact',
      fontSize: t.table?.fontSize || 'medium',
      minRows: t.table?.minRows || 5,
    };

    const taxData = {
      showTotalQuantity: t.totals?.showTotalQuantity ?? true,
      showDecimal: t.totals?.showDecimal ?? true,
      showReceivedAmount: t.totals?.showReceivedAmount ?? false,
      showBalanceAmount: t.totals?.showBalanceAmount ?? true,
      showPartyBalance: t.totals?.showPartyBalance ?? false,
      showTaxDetails: t.totals?.showTax ?? true,
      showSavedAmount: t.totals?.showSavedAmount ?? true,
      showGrouping: t.totals?.showGrouping ?? true,
      showRoundOff: t.totals?.showRoundOff ?? true,
      showDeliveryCharges: t.totals?.showDeliveryCharges ?? false,
      showLoyaltyPoints: t.totals?.showLoyaltyPoints ?? false,
      amountWordsFormat: t.amountInWords?.format || 'Indian',
    };

    if (existing) {
      await prisma.invoiceTemplate.update({
        where: { templateId: existing.templateId },
        data: {
          templateName: templateName,
          layoutType: layoutType,
          invoiceMode: t.invoiceMode || 'gst-b2b',
          isDefault: true,
          companyBranding: {
            upsert: {
              create: brandingData,
              update: brandingData
            }
          },
          themeSettings: {
            upsert: {
              create: themeData,
              update: themeData
            }
          },
          tableSettings: {
            upsert: {
              create: tableData,
              update: tableData
            }
          },
          taxSettings: {
            upsert: {
              create: taxData,
              update: taxData
            }
          }
        }
      });
    } else {
      await prisma.invoiceTemplate.create({
        data: {
          templateName: templateName,
          layoutType: layoutType,
          invoiceMode: t.invoiceMode || 'gst-b2b',
          isDefault: true,
          companyBranding: {
            create: brandingData
          },
          themeSettings: {
            create: themeData
          },
          tableSettings: {
            create: tableData
          },
          taxSettings: {
            create: taxData
          }
        }
      });
    }

    res.status(200).json({ success: true, message: 'Template saved successfully' });
  } catch (error) {
    console.error('Failed to save template:', error);
    res.status(500).json({ message: 'Failed to save template settings' });
  }
};

module.exports = {
  generateInvoicePdf,
  getInvoiceTemplate,
  saveInvoiceTemplate,
};

