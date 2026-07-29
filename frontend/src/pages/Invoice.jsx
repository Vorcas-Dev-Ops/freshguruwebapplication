import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Printer, ArrowLeft, Download } from 'lucide-react';
import InvoiceTemplateViewer from '../components/InvoiceTemplateViewer';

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

const Invoice = () => {
  const { id } = useParams();
  const navigate = useNavigate();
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
            const itemsRes = await fetch(`${API_BASE}/orders/items/by-order/${foundOrder.order_id}`);
            if (itemsRes.ok) {
              const itemsData = await itemsRes.json();
              setItems(itemsData);
            }
          }
        }

        // Fetch template customization settings
        try {
          const token = localStorage.getItem('admin_token');
          const tRes = await fetch(`${API_BASE}/invoice/default`, {
            headers: { Authorization: `Bearer ${token}` }
          });
          if (tRes.ok) {
            const data = await tRes.json();
            let config = data?.template?.template_config;
            if (!config || Object.keys(config).length === 0) {
              config = data?.template || data;
            }
            if (config && config.layout) {
              setTemplate(config);
            }
          }
        } catch (tErr) {
          console.error('Failed to load custom invoice template, using default', tErr);
        }
      } catch (err) {
        console.error('Failed to fetch invoice data', err);
      } finally {
        setLoading(false);
      }
    };
    
    fetchInvoiceData();
  }, [id]);

  const [downloading, setDownloading] = useState(false);

  const handleDownload = async () => {
    try {
      setDownloading(true);
      const orderId = order?.order_id || order?.id || id;
      const response = await fetch(`${API_BASE}/invoice/generate/${orderId}`);
      if (!response.ok) throw new Error('Failed to generate invoice');
      
      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `Invoice-${orderId}.pdf`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    } catch (error) {
      console.error('Error downloading invoice:', error);
      alert('Failed to download invoice');
    } finally {
      setDownloading(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-screen bg-slate-50"><p className="font-black text-slate-400 uppercase tracking-widest animate-pulse">Loading Invoice...</p></div>;
  if (!order) return <div className="flex flex-col items-center justify-center h-screen bg-slate-50"><p className="font-black text-slate-900 text-2xl mb-4">Invoice Not Found</p><button onClick={() => navigate(-1)} className="text-emerald-600 font-bold uppercase tracking-widest underline">Go Back</button></div>;

  return (
    <div className="min-h-screen bg-slate-50 md:py-8 py-0 flex flex-col items-center">
      {/* Floating Action Bar (Hidden when printing) */}
      <div className="w-full max-w-[1000px] mb-6 print:hidden">
        <div className="bg-white px-6 py-4 rounded-[2rem] shadow-sm border border-slate-200 flex flex-wrap gap-4 items-center justify-between">
          <button onClick={() => navigate('/orders')} className="flex items-center gap-2 text-slate-505 hover:text-slate-900 font-bold text-sm transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back to History
          </button>
          <div className="flex gap-3">
            <button onClick={handleDownload} disabled={downloading} className={`flex items-center gap-2 px-5 py-2.5 ${downloading ? 'bg-emerald-400 cursor-not-allowed' : 'bg-emerald-600 hover:bg-emerald-700'} text-white rounded-xl text-[11px] font-black uppercase tracking-widest transition-colors shadow-lg shadow-emerald-650/20 active:scale-95`}>
              <Download className={`w-4 h-4 ${downloading ? 'animate-bounce' : ''}`} /> {downloading ? 'Downloading...' : 'Download Invoice'}
            </button>
          </div>
        </div>
      </div>

      <div className="w-full max-w-[1000px] bg-white md:shadow-2xl md:rounded-[2rem] rounded-none overflow-hidden print:shadow-none print:rounded-none relative p-2 md:p-8">
        <InvoiceTemplateViewer 
          template={template || defaultSections('gst1')} 
          order={order} 
          items={items} 
        />
      </div>
    </div>
  );
};

export default Invoice;
