import React, { useState, useEffect } from 'react';
import { useParams } from 'react-router-dom';
import InvoiceTemplateViewer from '../components/InvoiceTemplateViewer';

const API_BASE = window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1' 
  ? 'http://localhost:5055/api' 
  : `http://${window.location.hostname}:5055/api`;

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

const PublicInvoice = () => {
  const { id } = useParams();
  const [order, setOrder] = useState(null);
  const [items, setItems] = useState([]);
  const [template, setTemplate] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchInvoiceData = async () => {
      try {
        const orderIdFormatted = id.startsWith('FG-ORD-') ? id : `FG-ORD-${id}`;
        // Fetch specific order details
        const res = await fetch(`${API_BASE}/orders`);
        if (res.ok) {
          const data = await res.json();
          const foundOrder = data.find(o => 
            String(o.order_id) === String(orderIdFormatted) || 
            String(o.id) === String(orderIdFormatted) || 
            String(o.order_id) === String(id) || 
            String(o.id) === String(id)
          );
          
          if (foundOrder) {
            setOrder(foundOrder);
            
            // Fetch items
            try {
              const itemsRes = await fetch(`${API_BASE}/orders/items/by-order/${foundOrder.order_id}`);
              if (itemsRes.ok) {
                const itemsData = await itemsRes.json();
                setItems(itemsData);
              } else {
                window.debugError = `Items Status: ${itemsRes.status}`;
              }
            } catch (e) {
              window.debugError = `Items Fetch Error: ${e.message}`;
            }
          }
        }

        // Fetch template customization settings (attempt without auth, otherwise use default)
        try {
          const tRes = await fetch(`${API_BASE}/invoice/default`);
          if (tRes.ok) {
            const data = await tRes.json();
            let config = data?.template?.template_config;
            if (!config || Object.keys(config).length === 0) {
              config = data?.template || data;
            }
            if (config && config.layout) {
              setTemplate(config);
            }
          } else {
             setTemplate(defaultSections('gst1'));
          }
        } catch (tErr) {
          setTemplate(defaultSections('gst1'));
        }
      } catch (err) {
        console.error('Failed to fetch invoice data', err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchInvoiceData();
  }, [id]);

  if (loading) return <div className="flex items-center justify-center h-screen bg-slate-50"><p className="font-black text-slate-400 uppercase tracking-widest animate-pulse">Loading Invoice...</p></div>;
  if (!order) return <div className="flex flex-col items-center justify-center h-screen bg-slate-50"><p className="font-black text-slate-900 text-2xl mb-4">Invoice Not Found</p></div>;

  return (
    <div className="min-h-screen bg-slate-50 md:py-8 py-0 flex flex-col items-center overflow-x-hidden print:min-h-0 print:py-0 print:bg-white print:block">
      <div className="w-full max-w-[1000px] bg-white md:rounded-lg md:shadow-lg overflow-x-auto print:shadow-none print:max-w-none print:w-auto print:overflow-visible print:m-0 print:p-0">
        <InvoiceTemplateViewer 
          template={template || defaultSections('gst1')} 
          order={order} 
          items={items}
          previewMode="desktop" 
        />
      </div>
    </div>
  );
};

export default PublicInvoice;
