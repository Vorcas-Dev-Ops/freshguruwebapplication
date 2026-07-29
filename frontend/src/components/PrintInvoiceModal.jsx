import React, { useState, useEffect } from 'react';
import { X, Printer, Download, Sparkles, AlertCircle } from 'lucide-react';
import InvoiceTemplateViewer from './InvoiceTemplateViewer';

const API_BASE = 'http://localhost:5055/api';

const defaultSections = (typeId) => ({
  layout: { id: typeId },
  invoiceMode: 'gst-b2b',
  branding: {
    companyName: 'Fresh Guru Wholesale PVT LTD',
    tagline: 'Fresh Fruits & Vegetables Delivered Daily',
    address: 'Plot 42, Logistics Park, Near Hebbal Flyover, Bangalore, Karnataka - 560001',
    gstin: '29AAAAA0000A1Z5',
    phone: '+91 98765 43210',
    email: 'ops@freshguru.in',
    website: 'www.freshguru.in',
    logoDataUrl: '',
    logoCrop: { zoom: 1 },
    showCompanyName: true,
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
    makeDefault: true,
    repeatHeader: true,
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
    receivedAmount: 0,
    showReceivedAmount: false,
    balanceAmount: 0,
    showBalanceAmount: true,
    showPartyBalance: false,
    showTax: true,
    showSavedAmount: true,
    showGrouping: true,
    showRoundOff: true,
    showDeliveryCharges: false,
    deliveryCharges: 0,
    showLoyaltyPoints: false,
    loyaltyPoints: 0,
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
    showPaymentMode: false,
    showAcknowledgement: false,
    acknowledgementText: 'I/We hereby certify that our registration certificate under the GST Act is in force on the date of this transaction.',
    description: 'Fresh Fruits & Vegetables sourced directly from verified farming communities.',
    terms: '1. Goods once sold are not returnable.\n2. Interest @ 18% p.a. will be charged for delayed payments.\n3. Subject to local jurisdiction.',
    signatureText: 'Authorized Signatory',
    signatureDataUrl: '',
    showAuthorizedSignatory: true,
    showDigitalSignature: false,
  },
  payment: {
    showQr: true,
    upiId: 'freshguru@upi',
    instructions: 'Scan & Pay QR',
    bankDetails: 'HDFC Bank A/C 1234567890 IFSC HDFC0000123',
    bankName: 'HDFC Bank Ltd',
    accountNumber: '1234567890',
    ifscCode: 'HDFC0000123',
    scanAndPay: true,
    qrType: 'upi',
  },
  print: {
    paperSize: 'A4',
    orientation: 'Portrait',
    companyNameTextSize: 'large',
    invoiceTextSize: 'medium',
    topSpace: 0,
    duplicateCopy: false,
  },
  sample: {
    items: [],
  },
});

export default function PrintInvoiceModal({ isOpen, onClose, orderId, orderData }) {
  const [template, setTemplate] = useState(null);
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [printConfig, setPrintConfig] = useState({
    paperSize: 'A4',
    orientation: 'Portrait'
  });

  useEffect(() => {
    if (!isOpen) return;

    const loadData = async () => {
      try {
        setLoading(true);
        setError(null);

        // 1. Fetch template customization settings
        const token = localStorage.getItem('admin_token');
        let fetchedTemplate = defaultSections('gst1');

        try {
          const tRes = await fetch(`${API_BASE}/invoice/default`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (tRes.ok) {
            const resData = await tRes.json();
            let data = resData.template?.template_config;
            if (!data || Object.keys(data).length === 0) {
              data = resData.template || resData;
            }
            if (data && data.layout) {
              fetchedTemplate = data;
            }
          }
        } catch (e) {
          console.error('Failed to load custom invoice template, using default', e);
        }
        setTemplate(fetchedTemplate);

        // 2. Fetch real items for the order if orderId is provided
        if (orderId) {
          const itemsRes = await fetch(`${API_BASE}/orders/items/by-order/${orderId}`);
          if (itemsRes.ok) {
            const itemsData = await itemsRes.json();
            setItems(itemsData);
          }
        } else if (orderData && orderData.items) {
          setItems(orderData.items);
        }
      } catch (err) {
        console.error('Error loading print invoice popup data:', err);
        setError('Failed to fetch invoice details.');
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [isOpen, orderId, orderData]);

  if (!isOpen) return null;

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 z-[9999] flex items-center justify-center p-0 sm:p-4 bg-slate-900/60 backdrop-blur-sm animate-in fade-in duration-200">
      {/* Dynamic Style Override to hide other parts of the site when printing */}
      <style>{`
        @media print {
          body * {
            visibility: hidden !important;
          }
          .invoice-print-section, .invoice-print-section * {
            visibility: visible !important;
          }
          .invoice-print-section {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            margin: 0 !important;
            padding: 0 !important;
            box-shadow: none !important;
            border: none !important;
            max-width: 100% !important;
          }
          .print-modal-chrome {
            display: none !important;
          }
        }
      `}</style>

      {/* Modal Container */}
      <div className="bg-slate-50 dark:bg-slate-900 w-full max-w-5xl h-full sm:h-[90vh] sm:rounded-[2.5rem] shadow-2xl flex flex-col overflow-hidden border border-slate-200/80 dark:border-slate-800 animate-in zoom-in-95 duration-200 print-modal-chrome">
        
        {/* Header Bar */}
        <div className="flex items-center justify-between px-8 py-5 bg-white dark:bg-slate-950 border-b border-slate-100 dark:border-slate-800 flex-shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-emerald-50 dark:bg-emerald-950/40 flex items-center justify-center">
              <Sparkles className="w-5 h-5 text-emerald-600 dark:text-emerald-500" />
            </div>
            <div>
              <h3 className="text-base font-black text-slate-900 dark:text-white uppercase tracking-wider">Invoice Print Preview</h3>
              <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Order ID: #{String(orderId).split('-').pop()}</p>
            </div>
          </div>
          
          <div className="flex items-center gap-3">
            <div className="flex items-center gap-2 border-r border-slate-200 dark:border-slate-700 pr-3 mr-1">
              <select 
                value={printConfig.paperSize}
                onChange={(e) => setPrintConfig({...printConfig, paperSize: e.target.value})}
                className="px-3 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl text-[11px] font-bold outline-none border border-slate-200 dark:border-slate-700 cursor-pointer"
              >
                <option value="A4">A4 (Standard)</option>
                <option value="A5">A5 (Half)</option>
                <option value="Thermal Roll 80mm">Thermal 80mm</option>
                <option value="Thermal Roll 58mm">Thermal 58mm</option>
              </select>
              <select 
                value={printConfig.orientation}
                onChange={(e) => setPrintConfig({...printConfig, orientation: e.target.value})}
                className="px-3 py-2 bg-slate-100 dark:bg-slate-800 rounded-xl text-[11px] font-bold outline-none border border-slate-200 dark:border-slate-700 cursor-pointer"
              >
                <option value="Portrait">Portrait</option>
                <option value="Landscape">Landscape</option>
              </select>
            </div>

            <button 
              onClick={handlePrint}
              className="flex items-center gap-2 px-4 py-2.5 bg-white border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all active:scale-95 shadow-sm"
            >
              <Download className="w-4 h-4" /> Download PDF
            </button>
            <button 
              onClick={handlePrint}
              className="flex items-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-lg shadow-emerald-900/10 active:scale-95"
            >
              <Printer className="w-4 h-4" /> Print Invoice
            </button>
            <button 
              onClick={onClose}
              className="p-2.5 bg-slate-50 dark:bg-slate-800 text-slate-400 hover:text-slate-900 dark:hover:text-white rounded-xl border border-slate-100 dark:border-slate-700 transition-all"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Content Viewer Body */}
        <div className="flex-1 overflow-y-auto p-8 flex justify-center items-start bg-slate-100/60 dark:bg-slate-900/20">
          {loading ? (
            <div className="min-h-[50vh] flex flex-col items-center justify-center gap-4">
              <div className="w-10 h-10 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin" />
              <p className="text-[11px] font-black text-slate-400 uppercase tracking-widest">Generating Custom Preview...</p>
            </div>
          ) : error ? (
            <div className="min-h-[50vh] flex flex-col items-center justify-center gap-3 text-red-500">
              <AlertCircle className="w-8 h-8" />
              <p className="text-[11px] font-black uppercase tracking-widest">{error}</p>
            </div>
          ) : (
            <div className="w-full shadow-lg border border-slate-200/50 bg-white invoice-print-section rounded-[1.5rem] overflow-hidden">
              <InvoiceTemplateViewer 
                template={{...template, print: { ...template.print, ...printConfig }}} 
                order={orderData} 
                items={items} 
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
