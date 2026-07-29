const prisma = require('../../utils/prisma');

// Helper to construct a parsed template response from Prisma models
const formatTemplateResponse = (t) => {
  if (!t) return null;
  return {
    templateId: t.templateId,
    templateName: t.templateName,
    layoutType: t.layoutType,
    invoiceMode: t.invoiceMode,
    isDefault: t.isDefault,
    createdAt: t.createdAt,
    updatedAt: t.updatedAt,
    createdBy: t.createdBy,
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
    } : {},
    colors: t.themeSettings ? {
      primary: t.themeSettings.primaryColor,
      headerBg: t.themeSettings.headerColor,
      tableHeader: t.themeSettings.tableHeaderColor,
      border: t.themeSettings.borderColor,
      footer: t.themeSettings.footerColor,
      gst: t.themeSettings.taxColor,
      discount: t.themeSettings.discountColor,
    } : {},
    typography: t.themeSettings ? {
      fontFamily: t.themeSettings.fontFamily,
      textSize: t.themeSettings.lineSpacing === 'compact' ? 'small' : t.themeSettings.lineSpacing === 'spacious' ? 'large' : 'medium',
      companyNameSize: t.themeSettings.headingWeight === 'light' ? 'small' : 'large',
      headingWeight: t.themeSettings.headingWeight,
      lineSpacing: t.themeSettings.lineSpacing,
      sectionSpacing: t.themeSettings.sectionSpacing,
    } : {},
    header: t.companyBranding ? {
      showLogo: t.companyBranding.showLogo,
      showAddress: t.companyBranding.address ? true : false,
      showGstin: t.companyBranding.gstin ? true : false,
      showEmail: t.companyBranding.email ? true : false,
      showPhone: t.companyBranding.phone ? true : false,
      showWebsite: t.companyBranding.website ? true : false,
      showTagline: t.companyBranding.tagline ? true : false,
    } : {},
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
    } : {},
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
    } : {},
    amountInWords: t.taxSettings ? {
      format: t.taxSettings.amountWordsFormat,
    } : { format: 'Indian' },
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
    } : {},
    payment: t.companyBranding ? {
      showQr: t.companyBranding.scanAndPay,
      upiId: t.companyBranding.upiId,
      instructions: t.companyBranding.instructions,
      bankName: t.companyBranding.bankName,
      accountNumber: t.companyBranding.accountNumber,
      ifscCode: t.companyBranding.ifscCode,
      scanAndPay: t.companyBranding.scanAndPay,
    } : {},
    print: t.themeSettings ? {
      paperSize: t.layoutType === 'thermal' ? 'Thermal Roll 80mm' : 'A4',
      orientation: 'Portrait',
      topSpace: 0,
      duplicateCopy: false,
    } : {},
  };
};

const getTemplates = async (req, res) => {
  try {
    const list = await prisma.invoiceTemplate.findMany({
      include: {
        themeSettings: true,
        tableSettings: true,
        taxSettings: true,
        companyBranding: true,
      },
      orderBy: [
        { isDefault: 'desc' },
        { updatedAt: 'desc' }
      ]
    });
    res.json({ templates: list.map(formatTemplateResponse) });
  } catch (error) {
    console.error('Failed to list templates:', error);
    res.status(500).json({ message: 'Failed to list templates' });
  }
};

const getDefaultTemplate = async (req, res) => {
  try {
    const defaultTemp = await prisma.invoiceTemplate.findFirst({
      where: { isDefault: true },
      include: {
        themeSettings: true,
        tableSettings: true,
        taxSettings: true,
        companyBranding: true,
      }
    });

    if (!defaultTemp) {
      // Return factory default representation
      return res.json({ template: null });
    }

    res.json({ template: formatTemplateResponse(defaultTemp) });
  } catch (error) {
    console.error('Failed to fetch default template:', error);
    res.status(500).json({ message: 'Failed to fetch default template' });
  }
};

const getTemplateById = async (req, res) => {
  try {
    const id = parseInt(req.params.id, 10);
    const temp = await prisma.invoiceTemplate.findUnique({
      where: { templateId: id },
      include: {
        themeSettings: true,
        tableSettings: true,
        taxSettings: true,
        companyBranding: true,
      }
    });

    if (!temp) {
      return res.status(404).json({ message: 'Template not found' });
    }

    res.json({ template: formatTemplateResponse(temp) });
  } catch (error) {
    console.error('Failed to fetch template:', error);
    res.status(500).json({ message: 'Failed to fetch template' });
  }
};

const saveTemplate = async (req, res) => {
  const {
    templateId,
    templateName = 'Fresh Guru Template',
    layoutType = 'tally',
    invoiceMode = 'gst-b2b',
    isDefault = false,
    branding = {},
    colors = {},
    typography = {},
    header = {},
    table = {},
    totals = {},
    amountInWords = {},
    footer = {},
    payment = {},
    print = {},
  } = req.body;

  const adminId = req.admin.id;

  try {
    const result = await prisma.$transaction(async (tx) => {
      // If setting as default, remove isDefault from all other templates
      if (isDefault) {
        await tx.invoiceTemplate.updateMany({
          data: { isDefault: false }
        });
      }

      const templateData = {
        templateName,
        layoutType,
        invoiceMode,
        isDefault,
        createdBy: adminId,
      };

      let template;

      if (templateId) {
        template = await tx.invoiceTemplate.update({
          where: { templateId: parseInt(templateId, 10) },
          data: templateData
        });
      } else {
        template = await tx.invoiceTemplate.create({
          data: templateData
        });
      }

      const tid = template.templateId;

      // Theme settings upsert
      await tx.invoiceThemeSettings.upsert({
        where: { templateId: tid },
        update: {
          primaryColor: colors.primary || '#0a4a34',
          borderColor: colors.border || '#dbe7df',
          headerColor: colors.headerBg || '#f0fdf4',
          tableHeaderColor: colors.tableHeader || '#ecfdf5',
          footerColor: colors.footer || '#f8faf9',
          taxColor: colors.gst || '#15803d',
          discountColor: colors.discount || '#b45309',
          fontFamily: typography.fontFamily || 'Inter',
          headingWeight: typography.headingWeight || 'bold',
          lineSpacing: typography.lineSpacing || 'comfortable',
          sectionSpacing: typography.sectionSpacing || 'comfortable',
        },
        create: {
          templateId: tid,
          primaryColor: colors.primary || '#0a4a34',
          borderColor: colors.border || '#dbe7df',
          headerColor: colors.headerBg || '#f0fdf4',
          tableHeaderColor: colors.tableHeader || '#ecfdf5',
          footerColor: colors.footer || '#f8faf9',
          taxColor: colors.gst || '#15803d',
          discountColor: colors.discount || '#b45309',
          fontFamily: typography.fontFamily || 'Inter',
          headingWeight: typography.headingWeight || 'bold',
          lineSpacing: typography.lineSpacing || 'comfortable',
          sectionSpacing: typography.sectionSpacing || 'comfortable',
        }
      });

      // Table settings upsert
      await tx.invoiceTableSettings.upsert({
        where: { templateId: tid },
        update: {
          showItemName: table.showItemName ?? true,
          showHsn: table.showHsn ?? true,
          showQty: table.showQty ?? true,
          showRate: table.showRate ?? true,
          showDiscount: table.showDiscount ?? true,
          showTax: table.showTax ?? true,
          showAmount: table.showAmount ?? true,
          showBarcode: table.showBarcode ?? false,
          showSku: table.showSku ?? false,
          borderStyle: table.borderStyle || 'solid',
          rowSpacing: table.rowSpacing || 'compact',
          fontSize: table.fontSize || 'medium',
          minRows: parseInt(table.minRows, 10) || 5,
        },
        create: {
          templateId: tid,
          showItemName: table.showItemName ?? true,
          showHsn: table.showHsn ?? true,
          showQty: table.showQty ?? true,
          showRate: table.showRate ?? true,
          showDiscount: table.showDiscount ?? true,
          showTax: table.showTax ?? true,
          showAmount: table.showAmount ?? true,
          showBarcode: table.showBarcode ?? false,
          showSku: table.showSku ?? false,
          borderStyle: table.borderStyle || 'solid',
          rowSpacing: table.rowSpacing || 'compact',
          fontSize: table.fontSize || 'medium',
          minRows: parseInt(table.minRows, 10) || 5,
        }
      });

      // Tax settings upsert
      await tx.invoiceTaxSettings.upsert({
        where: { templateId: tid },
        update: {
          showTotalQuantity: totals.showTotalQuantity ?? true,
          showDecimal: totals.showDecimal ?? true,
          showReceivedAmount: totals.showReceivedAmount ?? false,
          showBalanceAmount: totals.showBalanceAmount ?? true,
          showPartyBalance: totals.showPartyBalance ?? false,
          showTaxDetails: totals.showTax ?? true,
          showSavedAmount: totals.showSavedAmount ?? true,
          showGrouping: totals.showGrouping ?? true,
          showRoundOff: totals.showRoundOff ?? true,
          showDeliveryCharges: totals.showDeliveryCharges ?? false,
          showLoyaltyPoints: totals.showLoyaltyPoints ?? false,
          amountWordsFormat: amountInWords.format || 'Indian',
        },
        create: {
          templateId: tid,
          showTotalQuantity: totals.showTotalQuantity ?? true,
          showDecimal: totals.showDecimal ?? true,
          showReceivedAmount: totals.showReceivedAmount ?? false,
          showBalanceAmount: totals.showBalanceAmount ?? true,
          showPartyBalance: totals.showPartyBalance ?? false,
          showTaxDetails: totals.showTax ?? true,
          showSavedAmount: totals.showSavedAmount ?? true,
          showGrouping: totals.showGrouping ?? true,
          showRoundOff: totals.showRoundOff ?? true,
          showDeliveryCharges: totals.showDeliveryCharges ?? false,
          showLoyaltyPoints: totals.showLoyaltyPoints ?? false,
          amountWordsFormat: amountInWords.format || 'Indian',
        }
      });

      // Branding settings upsert
      await tx.companyBrandingSettings.upsert({
        where: { templateId: tid },
        update: {
          companyName: branding.companyName || 'Fresh Guru Farms',
          tagline: branding.tagline || '',
          address: branding.address || '',
          gstin: branding.gstin || '',
          phone: branding.phone || '',
          email: branding.email || '',
          website: branding.website || '',
          logoUrl: branding.logoDataUrl || '',
          signatureUrl: footer.signatureDataUrl || '',
          signatureText: footer.signatureText || 'Authorized Signatory',
          showAuthorizedSignatory: footer.showAuthorizedSignatory ?? true,
          showDigitalSignature: footer.showDigitalSignature ?? false,
          upiId: payment.upiId || 'freshguru@upi',
          bankName: payment.bankName || 'HDFC Bank Ltd',
          accountNumber: payment.accountNumber || '',
          ifscCode: payment.ifscCode || '',
          instructions: payment.instructions || 'Scan & Pay QR',
          scanAndPay: payment.scanAndPay ?? true,
          showLogo: header.showLogo ?? true,
        },
        create: {
          templateId: tid,
          companyName: branding.companyName || 'Fresh Guru Farms',
          tagline: branding.tagline || '',
          address: branding.address || '',
          gstin: branding.gstin || '',
          phone: branding.phone || '',
          email: branding.email || '',
          website: branding.website || '',
          logoUrl: branding.logoDataUrl || '',
          signatureUrl: footer.signatureDataUrl || '',
          signatureText: footer.signatureText || 'Authorized Signatory',
          showAuthorizedSignatory: footer.showAuthorizedSignatory ?? true,
          showDigitalSignature: footer.showDigitalSignature ?? false,
          upiId: payment.upiId || 'freshguru@upi',
          bankName: payment.bankName || 'HDFC Bank Ltd',
          accountNumber: payment.accountNumber || '',
          ifscCode: payment.ifscCode || '',
          instructions: payment.instructions || 'Scan & Pay QR',
          scanAndPay: payment.scanAndPay ?? true,
          showLogo: header.showLogo ?? true,
        }
      });

      return tid;
    });

    const merged = await prisma.invoiceTemplate.findUnique({
      where: { templateId: result },
      include: {
        themeSettings: true,
        tableSettings: true,
        taxSettings: true,
        companyBranding: true,
      }
    });

    res.status(201).json({ message: 'Template saved successfully', template: formatTemplateResponse(merged) });
  } catch (error) {
    console.error('Failed to save template:', error);
    res.status(500).json({ message: 'Failed to save template settings' });
  }
};

const duplicateTemplate = async (req, res) => {
  const id = parseInt(req.params.id, 10);
  const adminId = req.admin.id;

  try {
    const existing = await prisma.invoiceTemplate.findUnique({
      where: { templateId: id },
      include: {
        themeSettings: true,
        tableSettings: true,
        taxSettings: true,
        companyBranding: true,
      }
    });

    if (!existing) {
      return res.status(404).json({ message: 'Source template not found' });
    }

    const duplicated = await prisma.$transaction(async (tx) => {
      const template = await tx.invoiceTemplate.create({
        data: {
          templateName: `${existing.templateName} Duplicate`,
          layoutType: existing.layoutType,
          invoiceMode: existing.invoiceMode,
          isDefault: false,
          createdBy: adminId,
        }
      });

      const tid = template.templateId;

      if (existing.themeSettings) {
        await tx.invoiceThemeSettings.create({
          data: {
            templateId: tid,
            primaryColor: existing.themeSettings.primaryColor,
            borderColor: existing.themeSettings.borderColor,
            headerColor: existing.themeSettings.headerColor,
            tableHeaderColor: existing.themeSettings.tableHeaderColor,
            footerColor: existing.themeSettings.footerColor,
            taxColor: existing.themeSettings.taxColor,
            discountColor: existing.themeSettings.discountColor,
            fontFamily: existing.themeSettings.fontFamily,
            headingWeight: existing.themeSettings.headingWeight,
            lineSpacing: existing.themeSettings.lineSpacing,
            sectionSpacing: existing.themeSettings.sectionSpacing,
          }
        });
      }

      if (existing.tableSettings) {
        await tx.invoiceTableSettings.create({
          data: {
            templateId: tid,
            showItemName: existing.tableSettings.showItemName,
            showHsn: existing.tableSettings.showHsn,
            showQty: existing.tableSettings.showQty,
            showRate: existing.tableSettings.showRate,
            showDiscount: existing.tableSettings.showDiscount,
            showTax: existing.tableSettings.showTax,
            showAmount: existing.tableSettings.showAmount,
            showBarcode: existing.tableSettings.showBarcode,
            showSku: existing.tableSettings.showSku,
            borderStyle: existing.tableSettings.borderStyle,
            rowSpacing: existing.tableSettings.rowSpacing,
            fontSize: existing.tableSettings.fontSize,
            minRows: existing.tableSettings.minRows,
          }
        });
      }

      if (existing.taxSettings) {
        await tx.invoiceTaxSettings.create({
          data: {
            templateId: tid,
            showTotalQuantity: existing.taxSettings.showTotalQuantity,
            showDecimal: existing.taxSettings.showDecimal,
            showReceivedAmount: existing.taxSettings.showReceivedAmount,
            showBalanceAmount: existing.taxSettings.showBalanceAmount,
            showPartyBalance: existing.taxSettings.showPartyBalance,
            showTaxDetails: existing.taxSettings.showTaxDetails,
            showSavedAmount: existing.taxSettings.showSavedAmount,
            showGrouping: existing.taxSettings.showGrouping,
            showRoundOff: existing.taxSettings.showRoundOff,
            showDeliveryCharges: existing.taxSettings.showDeliveryCharges,
            showLoyaltyPoints: existing.taxSettings.showLoyaltyPoints,
            amountWordsFormat: existing.taxSettings.amountWordsFormat,
          }
        });
      }

      if (existing.companyBranding) {
        await tx.companyBrandingSettings.create({
          data: {
            templateId: tid,
            companyName: existing.companyBranding.companyName,
            tagline: existing.companyBranding.tagline,
            address: existing.companyBranding.address,
            gstin: existing.companyBranding.gstin,
            phone: existing.companyBranding.phone,
            email: existing.companyBranding.email,
            website: existing.companyBranding.website,
            logoUrl: existing.companyBranding.logoUrl,
            signatureUrl: existing.companyBranding.signatureUrl,
            signatureText: existing.companyBranding.signatureText,
            showAuthorizedSignatory: existing.companyBranding.showAuthorizedSignatory,
            showDigitalSignature: existing.companyBranding.showDigitalSignature,
            upiId: existing.companyBranding.upiId,
            bankName: existing.companyBranding.bankName,
            accountNumber: existing.companyBranding.accountNumber,
            ifscCode: existing.companyBranding.ifscCode,
            instructions: existing.companyBranding.instructions,
            scanAndPay: existing.companyBranding.scanAndPay,
            showLogo: existing.companyBranding.showLogo,
          }
        });
      }

      return template;
    });

    const fullDuplicate = await prisma.invoiceTemplate.findUnique({
      where: { templateId: duplicated.templateId },
      include: {
        themeSettings: true,
        tableSettings: true,
        taxSettings: true,
        companyBranding: true,
      }
    });

    res.status(201).json({ message: 'Template duplicated successfully', template: formatTemplateResponse(fullDuplicate) });
  } catch (error) {
    console.error('Failed to duplicate template:', error);
    res.status(500).json({ message: 'Failed to duplicate template' });
  }
};

const setDefaultTemplateById = async (req, res) => {
  const id = parseInt(req.params.id, 10);

  try {
    await prisma.$transaction(async (tx) => {
      await tx.invoiceTemplate.updateMany({
        data: { isDefault: false }
      });

      await tx.invoiceTemplate.update({
        where: { templateId: id },
        data: { isDefault: true }
      });
    });

    res.json({ message: 'Default template updated successfully' });
  } catch (error) {
    console.error('Failed to set default template:', error);
    res.status(500).json({ message: 'Failed to set default template' });
  }
};

module.exports = {
  getTemplates,
  getDefaultTemplate,
  getTemplateById,
  saveTemplate,
  duplicateTemplate,
  setDefaultTemplateById,
};
