import React, { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Banknote,
  Building2,
  Check,
  ChevronDown,
  ChevronRight,
  Copy,
  FileDown,
  FileText,
  FileUp,
  FilePlus,
  Image as ImageIcon,
  LayoutGrid,
  Monitor,
  Palette,
  Printer,
  QrCode,
  RotateCcw,
  Save,
  Settings2,
  Smartphone,
  SlidersHorizontal,
  Type,
  Upload,
  ZoomIn,
  ZoomOut,
  Info,
  Trash2,
  Eye,
  Lock,
  Sparkles,
  RefreshCw,
  FileCheck
} from 'lucide-react';
import InvoiceTemplateViewer from '../components/InvoiceTemplateViewer';
import ConfirmModal from '../components/ConfirmModal';

const STORAGE_KEY = 'fresh-guru-invoice-designer-v3';

// 6 Selectable templates
const INVOICE_TYPES = [
  { id: 'tally', label: 'Tally Theme', shortLabel: 'Tally Theme', description: 'Classic Tally ERP double-border billing style', layoutId: 'tally' },
  { id: 'landscape1', label: 'Landscape Theme 1', shortLabel: 'Landscape 1', description: 'Wide format for structured listings', layoutId: 'landscape1' },
  { id: 'landscape2', label: 'Landscape Theme 2', shortLabel: 'Landscape 2', description: 'Alternative wide layout with compact columns', layoutId: 'landscape2' },
  { id: 'gst1', label: 'GST Theme 1 (Standard Green)', shortLabel: 'GST Theme 1', description: 'Emerald standard B2B invoice', layoutId: 'gst1' },
  { id: 'gst2', label: 'GST Theme 2 (Compact Slate)', shortLabel: 'GST Theme 2', description: 'Minimalist two-column header design', layoutId: 'gst2' },
  { id: 'gst3', label: 'GST Theme 3 (Clean Teal)', shortLabel: 'GST Theme 3', description: 'Teal styled commercial layout', layoutId: 'gst3' },
];

const TOP_TABS = [
  { id: 'layout', label: 'CHANGE LAYOUT' },
  { id: 'colors', label: 'CHANGE COLORS' },
  { id: 'typography', label: 'TYPOGRAPHY' },
  { id: 'advanced', label: 'ADVANCED SETTINGS' },
];

const FONT_OPTIONS = ['Inter', 'Poppins', 'Roboto', 'Open Sans'];

const COLOR_PRESETS = [
  { name: 'Fresh Guru (Green)', colors: { primary: '#0a4a34', headerBg: '#f0fdf4', tableHeader: '#ecfdf5', border: '#dbe7df', footer: '#f8faf9', gst: '#15803d', discount: '#b45309' } },
  { name: 'Forest Ledger (Dark Green)', colors: { primary: '#14532d', headerBg: '#f0fdf4', tableHeader: '#dcfce7', border: '#d1fae5', footer: '#f8faf5', gst: '#16a34a', discount: '#d97706' } },
  { name: 'Clean Slate (Teal)', colors: { primary: '#0f766e', headerBg: '#f0fdfa', tableHeader: '#ccfbf1', border: '#d5f1ed', footer: '#f7fffd', gst: '#0f766e', discount: '#ca8a04' } },
  { name: 'Tally Retro (Gray)', colors: { primary: '#1f2937', headerBg: '#f3f4f6', tableHeader: '#e5e7eb', border: '#9ca3af', footer: '#f9fafb', gst: '#374151', discount: '#9a3412' } },
  { name: 'Royal Indigo', colors: { primary: '#1e3a8a', headerBg: '#eff6ff', tableHeader: '#dbeafe', border: '#bfdbfe', footer: '#fafaff', gst: '#1d4ed8', discount: '#c2410c' } },
];

// Helper to convert number to Indian/Western words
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

const defaultSections = (typeId) => {
  let colors = {
    primary: '#0a4a34', headerBg: '#f0fdf4', tableHeader: '#ecfdf5', border: '#dbe7df', footer: '#f8faf9', gst: '#15803d', discount: '#b45309'
  };
  let typography = {
    fontFamily: 'Inter', textSize: 'medium', companyNameSize: 'large', headingWeight: 'bold', lineSpacing: 'comfortable', sectionSpacing: 'comfortable',
  };
  let table = {
    borderStyle: 'solid', rowSpacing: 'compact', fontSize: 'medium', minRows: 5, showItemName: true, showHsn: true, showQty: true, showRate: true, showDiscount: true, showTax: true, showAmount: true, showBarcode: false, showSku: false,
  };

  if (typeId === 'tally') {
    colors = { primary: '#1f2937', headerBg: '#f3f4f6', tableHeader: '#e5e7eb', border: '#9ca3af', footer: '#f9fafb', gst: '#374151', discount: '#9a3412' };
    typography.fontFamily = 'Open Sans';
    table.borderStyle = 'double';
  } else if (typeId === 'landscape1') {
    colors = { primary: '#1e3a8a', headerBg: '#eff6ff', tableHeader: '#dbeafe', border: '#bfdbfe', footer: '#fafaff', gst: '#1d4ed8', discount: '#c2410c' };
    typography.fontFamily = 'Roboto';
    typography.lineSpacing = 'spacious';
  } else if (typeId === 'landscape2') {
    colors = { primary: '#0f766e', headerBg: '#f0fdfa', tableHeader: '#ccfbf1', border: '#d5f1ed', footer: '#f7fffd', gst: '#0f766e', discount: '#ca8a04' };
    table.borderStyle = 'dashed';
  } else if (typeId === 'gst2') {
    colors = { primary: '#14532d', headerBg: '#f0fdf4', tableHeader: '#dcfce7', border: '#d1fae5', footer: '#f8faf5', gst: '#16a34a', discount: '#d97706' };
    typography.fontFamily = 'Poppins';
  } else if (typeId === 'gst3') {
    colors = { primary: '#0f766e', headerBg: '#f0fdfa', tableHeader: '#ccfbf1', border: '#d5f1ed', footer: '#f7fffd', gst: '#0f766e', discount: '#ca8a04' };
  }

  return {
  layout: { id: typeId },
  invoiceMode: 'gst-b2b', // gst-b2b, gst-b2c, delivery, thermal, wholesale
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
  colors,
  typography,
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
  table,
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
    format: 'Indian', // Indian, International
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
    qrType: 'upi', // upi, bank, dynamic
  },
  print: {
    paperSize: 'A4', // A4, A5, Thermal Roll 80mm, Thermal Roll 58mm
    orientation: 'Portrait', // Portrait, Landscape
    companyNameTextSize: 'large',
    invoiceTextSize: 'medium',
    topSpace: 0, // extra space on top of PDF in px
    duplicateCopy: false,
  },
  sample: {
    items: [
      { name: 'Fresh Apple Royal Gala', hsn: '08081000', unit: 'kg', qty: 10, rate: 180, discount: 50, tax: 5, sku: 'APP-GALA-01', barcode: '890103120012' },
      { name: 'Organic Spinach Bunches', hsn: '07090100', unit: 'bunch', qty: 25, rate: 24, discount: 10, tax: 0, sku: 'SPN-ORG-02', barcode: '890103120025' },
      { name: 'Fresh Tomato Hybrid Premium', hsn: '07020000', unit: 'kg', qty: 50, rate: 45, discount: 0, tax: 5, sku: 'TOM-HYB-03', barcode: '890103120038' },
    ],
  },
  };
};

function createDefaultTemplates() {
  return INVOICE_TYPES.reduce((acc, type) => {
    acc[type.id] = defaultSections(type.id);
    return acc;
  }, {});
}

function safeClone(value) {
  return JSON.parse(JSON.stringify(value));
}

function loadState() {
  if (typeof window === 'undefined') {
    return { templates: createDefaultTemplates(), savedTemplates: [], activeInvoiceType: 'gst1' };
  }
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return { templates: createDefaultTemplates(), savedTemplates: [], activeInvoiceType: 'gst1' };
    const parsed = JSON.parse(raw);
    const templates = createDefaultTemplates();
    Object.entries(parsed.templates || {}).forEach(([key, template]) => {
      if (templates[key]) {
        templates[key] = {
          ...templates[key],
          ...template,
          // Deep merge child structures
          branding: { ...templates[key].branding, ...(template.branding || {}) },
          colors: { ...templates[key].colors, ...(template.colors || {}) },
          typography: { ...templates[key].typography, ...(template.typography || {}) },
          header: { ...templates[key].header, ...(template.header || {}) },
          table: { ...templates[key].table, ...(template.table || {}) },
          totals: { ...templates[key].totals, ...(template.totals || {}) },
          amountInWords: { ...templates[key].amountInWords, ...(template.amountInWords || {}) },
          footer: { ...templates[key].footer, ...(template.footer || {}) },
          payment: { ...templates[key].payment, ...(template.payment || {}) },
          print: { ...templates[key].print, ...(template.print || {}) },
        };
      }
    });
    return { 
      templates, 
      savedTemplates: parsed.savedTemplates || [], 
      activeInvoiceType: parsed.activeInvoiceType || 'gst1' 
    };
  } catch {
    return { templates: createDefaultTemplates(), savedTemplates: [], activeInvoiceType: 'gst1' };
  }
}

// Simulated QR generator based on UPI params
function getUpiQrUrl(upiId, amount, name) {
  const cleanUpi = encodeURIComponent(upiId);
  const cleanName = encodeURIComponent(name);
  return `https://api.qrserver.com/v1/create-qr-code/?size=150x150&data=upi://pay?pa=${cleanUpi}%26pn=${cleanName}%26am=${amount}%26cu=INR`;
}

// Flat Settings Checkbox Component in Fresh Guru Green
function SettingCheckbox({ label, checked, onChange, hasInfo, infoText, children }) {
  const [showInfo, setShowInfo] = useState(false);
  return (
    <div className="py-2">
      <div className="flex items-start justify-between gap-3 group">
        <label className="flex items-center gap-3 cursor-pointer select-none">
          <div className="relative flex items-center justify-center mt-0.5">
            <input 
              type="checkbox" 
              checked={checked} 
              onChange={(e) => onChange(e.target.checked)}
              className="peer appearance-none w-[18px] h-[18px] bg-white border border-slate-300 rounded checked:bg-[#0a4a34] checked:border-[#0a4a34] transition-all cursor-pointer focus:ring-2 focus:ring-emerald-500/20"
            />
            <Check className="absolute w-3.5 h-3.5 text-white opacity-0 peer-checked:opacity-100 pointer-events-none" strokeWidth={3} />
          </div>
          <span className="text-[13px] text-slate-700 font-medium group-hover:text-slate-900 transition-colors">{label}</span>
        </label>
        {hasInfo && (
          <button 
            type="button" 
            onClick={() => setShowInfo(!showInfo)} 
            className="text-slate-400 hover:text-[#0a4a34] transition-colors p-0.5"
            title="Show info"
          >
            <Info className="w-3.5 h-3.5" />
          </button>
        )}
      </div>
      {showInfo && infoText && (
        <div className="mt-1.5 ml-7 text-[11px] text-[#0a4a34] bg-emerald-50/50 border border-emerald-100 p-2 rounded">
          {infoText}
        </div>
      )}
      {checked && children && (
        <div className="mt-2.5 ml-7 relative">
          {children}
        </div>
      )}
    </div>
  );
}

function SectionHeading({ title }) {
  return (
    <h3 className="text-[13px] font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-2 mb-3 mt-6 select-none flex items-center gap-2">
      <span className="w-1.5 h-3.5 bg-[#0a4a34] rounded-sm"></span>
      {title}
    </h3>
  );
}

export default function InvoiceCustomization({ nested = false }) {
  const navigate = useNavigate();
  const [templates, setTemplates] = useState(createDefaultTemplates());
  const [activeInvoiceType, setActiveInvoiceType] = useState('gst1');
  const [activeTab, setActiveTab] = useState('layout');
  const [previewMode, setPreviewMode] = useState('desktop'); // desktop, mobile, print
  const [zoom, setZoom] = useState(0.85);
  const [dragOverLogo, setDragOverLogo] = useState(false);
  const [dragOverSig, setDragOverSig] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [loading, setLoading] = useState(true);
  const [showResetModal, setShowResetModal] = useState(false);

  const fileInputRef = useRef(null);
  const sigInputRef = useRef(null);

  const currentTemplate = templates[activeInvoiceType] || templates.gst1;

  useEffect(() => {
    const fetchTemplate = async () => {
      try {
        const token = localStorage.getItem('admin_token');
        const res = await fetch('http://localhost:5055/api/invoice/default', {
          headers: { Authorization: `Bearer ${token}` }
        });
        if (res.ok) {
          const resData = await res.json();
          let data = resData.template?.template_config;
          // Fallback if template_config is empty
          if (!data || Object.keys(data).length === 0) data = resData.template || resData;
          
          const activeId = data.layout?.id || 'gst1';
          setActiveInvoiceType(activeId);
          setTemplates(prev => {
            const cur = prev[activeId] || defaultSections(activeId);
            return {
              ...prev,
              [activeId]: {
                ...cur,
                ...data,
                branding: { ...cur.branding, ...(data.branding || {}) },
                colors: { ...cur.colors, ...(data.colors || {}) },
                typography: { ...cur.typography, ...(data.typography || {}) },
                header: { ...cur.header, ...(data.header || {}) },
                table: { ...cur.table, ...(data.table || {}) },
                totals: { ...cur.totals, ...(data.totals || {}) },
                amountInWords: { ...cur.amountInWords, ...(data.amountInWords || {}) },
                footer: { ...cur.footer, ...(data.footer || {}) },
                payment: { ...cur.payment, ...(data.payment || {}) },
                print: { ...cur.print, ...(data.print || {}) },
              }
            };
          });
        }
      } catch (err) {
        console.error('Failed to load template', err);
      } finally {
        setLoading(false);
      }
    };
    fetchTemplate();
  }, []);

  const updateCurrentTemplate = (updater) => {
    setTemplates((prev) => {
      const cur = prev[activeInvoiceType] || safeClone(defaultSections(activeInvoiceType));
      const next = typeof updater === 'function' ? updater(cur) : { ...cur, ...updater };
      return { ...prev, [activeInvoiceType]: next };
    });
  };

  const updateSection = (section, values) => {
    updateCurrentTemplate((cur) => ({ ...cur, [section]: { ...(cur[section] || {}), ...values } }));
  };

  const updateField = (section, field, value) => {
    updateSection(section, { [field]: value });
  };

  const handleLogoUpload = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => updateField('branding', 'logoDataUrl', String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleSigUpload = (file) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => updateField('footer', 'signatureDataUrl', String(reader.result || ''));
    reader.readAsDataURL(file);
  };

  const handleSave = async () => {
    try {
      const token = localStorage.getItem('admin_token');
      const payload = {
        template_name: currentTemplate.layout?.id || 'gst1',
        layout_type: currentTemplate.layout?.id || 'gst1',
        company_name: currentTemplate.branding?.companyName || 'Fresh Guru Farms',
        company_logo: currentTemplate.branding?.logoUrl || '',
        primary_color: currentTemplate.colors?.primary || '#0a4a34',
        font_family: currentTemplate.typography?.fontFamily || 'Inter',
        show_gst: currentTemplate.table?.showTax !== false,
        show_discount: currentTemplate.table?.showDiscount !== false,
        show_qr: currentTemplate.footer?.showQr !== false,
        footer_text: currentTemplate.footer?.thankYouText || 'Thank you for shopping with Fresh Guru',
        is_default: true,
        layout_settings: {
          table_columns: currentTemplate.table || {}
        },
        color_settings: {
          accent_color: currentTemplate.colors?.primary,
          border_color: currentTemplate.colors?.border,
          header_color: currentTemplate.colors?.headerBg,
          table_color: currentTemplate.colors?.tableHeader,
          tax_color: currentTemplate.colors?.gst,
          footer_color: currentTemplate.colors?.footer
        },
        template_config: currentTemplate
      };

      const res = await fetch('http://localhost:5055/api/invoice/save', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setSaveSuccess(true);
      } else {
        const errText = await res.text();
        console.error('Save failed:', res.status, errText);
        alert('Failed to save template: ' + errText);
      }
    } catch (e) {
      console.error(e);
      alert('Error saving template');
    }
  };

  const confirmReset = () => setShowResetModal(true);

  const handleReset = () => {
    setTemplates((prev) => ({ ...prev, [activeInvoiceType]: defaultSections(activeInvoiceType) }));
    setShowResetModal(false);
  };

  const handleDuplicate = () => {
    const copyName = window.prompt('Enter name for the duplicated layout:', `${activeInvoiceType}_copy`);
    if (!copyName) return;
    alert(`Layout duplicated successfully as: ${copyName}`);
  };

  const handleExport = () => {
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(currentTemplate, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    downloadAnchor.setAttribute("download", `fresh_guru_${activeInvoiceType}_settings.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  };

  const handleImport = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const parsed = JSON.parse(String(event.target?.result));
        if (parsed.branding && parsed.colors) {
          updateCurrentTemplate(parsed);
          alert('Template settings imported successfully!');
        } else {
          alert('Invalid layout settings file.');
        }
      } catch (err) {
        alert('Failed to parse JSON file.');
      }
    };
    reader.readAsText(file);
  };

  // Preview helper values
  const items = currentTemplate.sample.items;
  const subtotal = items.reduce((sum, item) => sum + (item.qty * item.rate), 0);
  const discountTotal = items.reduce((sum, item) => sum + (item.discount || 0), 0);
  const taxableAmount = subtotal - discountTotal;
  const taxTotal = items.reduce((sum, item) => sum + (((item.qty * item.rate) - (item.discount || 0)) * (item.tax || 0)) / 100, 0);
  const deliveryCharge = currentTemplate.totals.showDeliveryCharges ? (currentTemplate.totals.deliveryCharges || 0) : 0;
  const totalAmount = taxableAmount + taxTotal + deliveryCharge;
  const grandTotal = currentTemplate.totals.showRoundOff ? Math.round(totalAmount) : totalAmount;
  const savedAmount = discountTotal;

  // Render Left settings panels dynamically based on activeTab
  const renderLeftPanel = () => {
    switch (activeTab) {
      case 'layout':
        return (
          <div className="space-y-6">
            <div className="flex items-center gap-2 overflow-x-auto pb-4 pt-1 [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
              {INVOICE_TYPES.map((type) => {
                const selected = activeInvoiceType === type.id;
                return (
                  <button
                    key={type.id}
                    onClick={() => setActiveInvoiceType(type.id)}
                    className={`flex-shrink-0 w-[90px] flex flex-col items-center justify-between border rounded p-1.5 transition-all text-left ${
                      selected 
                        ? 'border-[#039be5] bg-blue-50/20 shadow-sm' 
                        : 'border-slate-200 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="w-full aspect-[3/4] bg-slate-50 border border-slate-100 rounded-sm p-1 flex flex-col justify-between mb-1.5">
                      <div className="flex justify-between items-start">
                        <div className="w-4 h-1 bg-slate-300 rounded-[1px]" />
                        <div className="w-6 h-1 bg-slate-300 rounded-[1px]" />
                      </div>
                      <div className="space-y-[2px] my-1">
                        <div className="h-[2px] bg-slate-200 rounded-[1px] w-full" />
                        <div className="h-[2px] bg-slate-200 rounded-[1px] w-4/5" />
                        <div className="h-[4px] bg-slate-200 rounded-[1px] w-full mt-1" />
                      </div>
                      <div className="flex justify-between items-end">
                        <div className="w-5 h-1 bg-slate-300 rounded-[1px]" />
                        <div className="w-3 h-2 bg-slate-300 rounded-[1px]" />
                      </div>
                    </div>
                    <div className="w-full text-center">
                      <span className={`text-[9px] block truncate uppercase tracking-widest ${selected ? 'text-slate-800 font-bold' : 'text-slate-500'}`}>
                        {type.shortLabel}
                      </span>
                    </div>
                  </button>
                );
              })}
              <div className="flex-shrink-0 w-8 flex justify-center text-slate-400">
                 <ChevronRight className="w-5 h-5" />
              </div>
            </div>

            <SectionHeading title="Print Company Info / Header" />
            <div className="space-y-1.5 pl-1">
              <SettingCheckbox 
                label="Make Regular Printer Default" 
                checked={currentTemplate.header.makeDefault} 
                onChange={(v) => updateField('header', 'makeDefault', v)} 
                hasInfo 
                infoText="Automatically bypass browser settings and trigger the default print queue."
              />
              <SettingCheckbox 
                label="Print repeat header in all pages" 
                checked={currentTemplate.header.repeatHeader} 
                onChange={(v) => updateField('header', 'repeatHeader', v)} 
                hasInfo 
                infoText="Force the company header to render at the top of multi-page invoices."
              />
              
              <SettingCheckbox 
                label="Company Name" 
                checked={currentTemplate.branding.showCompanyName} 
                onChange={(v) => updateField('branding', 'showCompanyName', v)}
              >
                <input 
                  type="text" 
                  value={currentTemplate.branding.companyName} 
                  onChange={(e) => updateField('branding', 'companyName', e.target.value)} 
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-[13px] text-slate-800 focus:border-[#039be5] outline-none mt-1" 
                />
              </SettingCheckbox>

              <SettingCheckbox 
                label="Company Logo (Change)" 
                checked={currentTemplate.header.showLogo} 
                onChange={(v) => updateField('header', 'showLogo', v)}
                hasInfo
              >
                <div 
                  className={`border border-slate-300 border-dashed rounded px-2.5 py-2 text-center cursor-pointer transition-colors mt-1 ${
                    dragOverLogo ? 'border-[#039be5] bg-blue-50/20' : 'bg-white hover:border-[#039be5]'
                  }`}
                  onDragOver={(e) => { e.preventDefault(); setDragOverLogo(true); }}
                  onDragLeave={() => setDragOverLogo(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOverLogo(false);
                    handleLogoUpload(e.dataTransfer.files?.[0]);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleLogoUpload(e.target.files?.[0])} />
                  {currentTemplate.branding.logoDataUrl ? (
                    <div className="flex items-center gap-2 justify-center">
                      <img src={currentTemplate.branding.logoDataUrl} alt="Logo" className="h-6 object-contain" />
                      <span className="text-[11px] text-slate-500">Logo selected</span>
                    </div>
                  ) : (
                    <span className="text-[11px] text-slate-500 font-medium">Click or drag image here</span>
                  )}
                </div>
              </SettingCheckbox>

              <SettingCheckbox 
                label="Address" 
                checked={currentTemplate.header.showAddress} 
                onChange={(v) => updateField('header', 'showAddress', v)}
              >
                <input 
                  type="text" 
                  value={currentTemplate.branding.address} 
                  onChange={(e) => updateField('branding', 'address', e.target.value)} 
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-[13px] text-slate-800 focus:border-[#039be5] outline-none mt-1" 
                />
              </SettingCheckbox>

              <SettingCheckbox 
                label="Email" 
                checked={currentTemplate.header.showEmail} 
                onChange={(v) => updateField('header', 'showEmail', v)}
              >
                <input 
                  type="email" 
                  value={currentTemplate.branding.email} 
                  onChange={(e) => updateField('branding', 'email', e.target.value)} 
                  className="w-full border border-slate-300 rounded px-2.5 py-1.5 text-[13px] text-slate-800 focus:border-[#039be5] outline-none mt-1" 
                />
              </SettingCheckbox>
            </div>
          </div>
        );

      case 'colors':
        return (
          <div className="space-y-6">
            <SectionHeading title="Color Presets" />
            <div className="grid grid-cols-1 gap-2.5">
              {COLOR_PRESETS.map((preset) => {
                const active = currentTemplate.colors.primary === preset.colors.primary;
                return (
                  <button
                    key={preset.name}
                    onClick={() => updateSection('colors', preset.colors)}
                    className={`flex items-center justify-between p-3 border rounded-xl text-left transition-all ${
                      active 
                        ? 'border-[#0a4a34] bg-emerald-50/20 ring-1 ring-emerald-500/10' 
                        : 'border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/50'
                    }`}
                  >
                    <span className="text-[12px] font-bold text-slate-700">{preset.name}</span>
                    <div className="flex gap-1.5">
                      <div className="w-3.5 h-3.5 rounded-full border border-slate-300" style={{ backgroundColor: preset.colors.primary }} />
                      <div className="w-3.5 h-3.5 rounded-full border border-slate-300" style={{ backgroundColor: preset.colors.tableHeader }} />
                      <div className="w-3.5 h-3.5 rounded-full border border-slate-300" style={{ backgroundColor: preset.colors.border }} />
                    </div>
                  </button>
                );
              })}
            </div>

            <SectionHeading title="Invoice Theme Engine" />
            <div className="space-y-3 pl-1">
              {[
                { key: 'primary', label: 'Primary Brand Color', desc: 'Main title, borders & layout header text' },
                { key: 'headerBg', label: 'Top Banner Background', desc: 'Header panel filling background' },
                { key: 'tableHeader', label: 'Table Header Color', desc: 'Item table headers filling' },
                { key: 'border', label: 'Layout Grid Border Color', desc: 'Grid lines and cell dividers' },
                { key: 'footer', label: 'Footer Background Color', desc: 'Signature and terms panel block' },
                { key: 'gst', label: 'Tax Highlight Color', desc: 'Tax and GSTIN emphasis indicators' },
                { key: 'discount', label: 'Discount Accent Color', desc: 'Savings and discount highlighting' },
              ].map((c) => (
                <div key={c.key} className="flex items-center justify-between border-b border-slate-50 pb-2.5">
                  <div className="pr-4">
                    <label className="text-[12px] font-bold text-slate-800 block">{c.label}</label>
                    <span className="text-[10px] text-slate-400 block mt-0.5">{c.desc}</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <input 
                      type="text" 
                      value={currentTemplate.colors[c.key]} 
                      onChange={(e) => updateField('colors', c.key, e.target.value)}
                      className="border border-slate-300 rounded px-2 py-1 text-[11px] font-mono w-[72px] text-center outline-none focus:border-[#0a4a34]"
                    />
                    <div className="w-8 h-8 rounded-lg border border-slate-300 overflow-hidden relative cursor-pointer flex-shrink-0 shadow-sm">
                      <input 
                        type="color" 
                        value={currentTemplate.colors[c.key]} 
                        onChange={(e) => updateField('colors', c.key, e.target.value)}
                        className="absolute inset-0 opacity-0 cursor-pointer w-full h-full scale-150"
                      />
                      <div className="w-full h-full" style={{ backgroundColor: currentTemplate.colors[c.key] }} />
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );

      case 'typography':
        return (
          <div className="space-y-6">
            <SectionHeading title="Branding Font" />
            <div className="space-y-3.5 pl-1">
              <div>
                <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Font Family</label>
                <select 
                  value={currentTemplate.typography.fontFamily} 
                  onChange={(e) => updateField('typography', 'fontFamily', e.target.value)}
                  className="w-full border border-slate-300 rounded-lg p-2.5 text-[13px] text-slate-800 outline-none focus:border-[#0a4a34] bg-white"
                >
                  {FONT_OPTIONS.map(f => <option key={f} value={f}>{f}</option>)}
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Heading Font Weight</label>
                <select 
                  value={currentTemplate.typography.headingWeight} 
                  onChange={(e) => updateField('typography', 'headingWeight', e.target.value)}
                  className="w-full border border-slate-300 rounded-lg p-2.5 text-[13px] text-slate-800 outline-none focus:border-[#0a4a34] bg-white"
                >
                  <option value="light">Light (300)</option>
                  <option value="regular">Regular (400)</option>
                  <option value="semibold">Semibold (600)</option>
                  <option value="bold">Bold (700)</option>
                  <option value="extrabold">Extra Bold (900)</option>
                </select>
              </div>
            </div>

            <SectionHeading title="Text Sizes & Spacing" />
            <div className="space-y-3.5 pl-1">
              <div>
                <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Company Name Text Size</label>
                <div className="flex gap-2">
                  {['small', 'medium', 'large', 'xl'].map((sz) => (
                    <button
                      key={sz}
                      onClick={() => updateField('typography', 'companyNameSize', sz)}
                      className={`flex-1 py-1.5 text-[11px] font-bold uppercase rounded border transition-all ${
                        currentTemplate.typography.companyNameSize === sz 
                          ? 'bg-[#0a4a34] text-white border-[#0a4a34]' 
                          : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Normal Invoice Text Size</label>
                <div className="flex gap-2">
                  {['small', 'medium', 'large'].map((sz) => (
                    <button
                      key={sz}
                      onClick={() => updateField('typography', 'textSize', sz)}
                      className={`flex-1 py-1.5 text-[11px] font-bold uppercase rounded border transition-all ${
                        currentTemplate.typography.textSize === sz 
                          ? 'bg-[#0a4a34] text-white border-[#0a4a34]' 
                          : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {sz}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Row Spacing Layout</label>
                <div className="flex gap-2">
                  {['compact', 'comfortable', 'spacious'].map((sp) => (
                    <button
                      key={sp}
                      onClick={() => updateField('typography', 'lineSpacing', sp)}
                      className={`flex-1 py-1.5 text-[11px] font-bold uppercase rounded border transition-all ${
                        currentTemplate.typography.lineSpacing === sp 
                          ? 'bg-[#0a4a34] text-white border-[#0a4a34]' 
                          : 'bg-white text-slate-600 border-slate-200 hover:border-slate-300'
                      }`}
                    >
                      {sp}
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        );


      case 'advanced':
        return (
          <div className="space-y-6">
            {/* Template Actions */}
            <div className="bg-slate-50 border border-slate-200/60 rounded-xl p-3.5 flex justify-center">
              <button onClick={handleSave} className="flex items-center justify-center gap-2 px-6 py-2 bg-[#0a4a34] text-white rounded-lg text-[11px] font-black uppercase tracking-wider hover:bg-emerald-950 transition-colors shadow-sm">
                <Save className="w-3.5 h-3.5" /> Save Template
              </button>
            </div>

            {/* Sub Section 1: Branding Header */}
            <SectionHeading title="Company Info / Branding" />
            <div className="space-y-1 pl-1">
              <SettingCheckbox label="Enable Company Name" checked={currentTemplate.branding.showCompanyName} onChange={(v) => updateField('branding', 'showCompanyName', v)}>
                <input type="text" value={currentTemplate.branding.companyName} onChange={(e) => updateField('branding', 'companyName', e.target.value)} className="w-full border border-slate-300 rounded-lg p-2.5 text-[13px] text-slate-800 focus:border-[#0a4a34] outline-none" />
              </SettingCheckbox>

              <SettingCheckbox label="Drag & Drop Logo Upload" checked={currentTemplate.header.showLogo} onChange={(v) => updateField('header', 'showLogo', v)}>
                <div 
                  className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-colors ${
                    dragOverLogo ? 'border-[#0a4a34] bg-emerald-50/20' : 'border-slate-200 hover:border-slate-300 bg-white'
                  }`}
                  onDragOver={(e) => { e.preventDefault(); setDragOverLogo(true); }}
                  onDragLeave={() => setDragOverLogo(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setDragOverLogo(false);
                    handleLogoUpload(e.dataTransfer.files?.[0]);
                  }}
                  onClick={() => fileInputRef.current?.click()}
                >
                  <input ref={fileInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleLogoUpload(e.target.files?.[0])} />
                  {currentTemplate.branding.logoDataUrl ? (
                    <div className="flex flex-col items-center gap-2">
                      <img src={currentTemplate.branding.logoDataUrl} alt="Logo" className="h-12 object-contain" />
                      <button 
                        type="button" 
                        onClick={(e) => {
                          e.stopPropagation();
                          updateField('branding', 'logoDataUrl', '');
                        }}
                        className="text-red-500 hover:text-red-700 text-[11px] font-bold"
                      >
                        Remove Logo
                      </button>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center gap-1.5 text-slate-400">
                      <Upload className="w-6 h-6 text-slate-400" />
                      <span className="text-[11px] font-bold text-slate-600">DRAG IMAGE HERE OR BROWSE</span>
                      <span className="text-[10px] text-slate-400">PNG, JPG up to 1MB</span>
                    </div>
                  )}
                </div>
              </SettingCheckbox>

              <SettingCheckbox label="Address" checked={currentTemplate.header.showAddress} onChange={(v) => updateField('header', 'showAddress', v)}>
                <textarea value={currentTemplate.branding.address} onChange={(e) => updateField('branding', 'address', e.target.value)} className="w-full border border-slate-300 rounded-lg p-2.5 text-[13px] text-slate-850 focus:border-[#0a4a34] outline-none min-h-[60px]" />
              </SettingCheckbox>

              <SettingCheckbox label="Email" checked={currentTemplate.header.showEmail} onChange={(v) => updateField('header', 'showEmail', v)}>
                <input type="email" value={currentTemplate.branding.email} onChange={(e) => updateField('branding', 'email', e.target.value)} className="w-full border border-slate-300 rounded-lg p-2.5 text-[13px] text-slate-800 focus:border-[#0a4a34] outline-none" />
              </SettingCheckbox>

              <SettingCheckbox label="Phone Number" checked={currentTemplate.header.showPhone} onChange={(v) => updateField('header', 'showPhone', v)}>
                <input type="text" value={currentTemplate.branding.phone} onChange={(e) => updateField('branding', 'phone', e.target.value)} className="w-full border border-slate-300 rounded-lg p-2.5 text-[13px] text-slate-800 focus:border-[#0a4a34] outline-none" />
              </SettingCheckbox>

              <SettingCheckbox label="GSTIN Number" checked={currentTemplate.header.showGstin} onChange={(v) => updateField('header', 'showGstin', v)}>
                <input type="text" value={currentTemplate.branding.gstin} onChange={(e) => updateField('branding', 'gstin', e.target.value)} className="w-full border border-slate-300 rounded-lg p-2.5 text-[13px] text-slate-800 focus:border-[#0a4a34] outline-none" />
              </SettingCheckbox>

              <SettingCheckbox label="Tagline" checked={currentTemplate.header.showTagline} onChange={(v) => updateField('header', 'showTagline', v)}>
                <input type="text" value={currentTemplate.branding.tagline} onChange={(e) => updateField('branding', 'tagline', e.target.value)} className="w-full border border-slate-300 rounded-lg p-2.5 text-[13px] text-slate-800 focus:border-[#0a4a34] outline-none" />
              </SettingCheckbox>

              <SettingCheckbox label="Corporate Website" checked={currentTemplate.header.showWebsite} onChange={(v) => updateField('header', 'showWebsite', v)}>
                <input type="text" value={currentTemplate.branding.website} onChange={(e) => updateField('branding', 'website', e.target.value)} className="w-full border border-slate-300 rounded-lg p-2.5 text-[13px] text-slate-800 focus:border-[#0a4a34] outline-none" />
              </SettingCheckbox>
            </div>

            {/* Sub Section 2: Item Table Section */}
            <SectionHeading title="Item Table Customization" />
            <div className="space-y-3 pl-1">
              <div>
                <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Table Border Style</label>
                <select 
                  value={currentTemplate.table.borderStyle} 
                  onChange={(e) => updateField('table', 'borderStyle', e.target.value)}
                  className="w-full border border-slate-300 rounded-lg p-2.5 text-[13px] text-slate-800 outline-none focus:border-[#0a4a34] bg-white"
                >
                  <option value="solid">Solid Lines</option>
                  <option value="dashed">Dashed Lines</option>
                  <option value="double">Double Lines (ERP Tally style)</option>
                  <option value="none">No Grid Borders</option>
                </select>
              </div>

              <div>
                <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Minimum Rows Filler</label>
                <div className="flex items-center gap-3">
                  <input 
                    type="number" 
                    value={currentTemplate.table.minRows}
                    onChange={(e) => updateField('table', 'minRows', parseInt(e.target.value, 10) || 1)}
                    className="border border-slate-300 rounded-lg p-2.5 text-[13px] outline-none focus:border-[#0a4a34] w-24 bg-white"
                    min="1"
                    max="15"
                  />
                  <span className="text-[11px] text-slate-400 uppercase font-black">lines</span>
                </div>
              </div>

              <div className="pt-2">
                <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-2">Column Visibility Checklist</label>
                <div className="grid grid-cols-2 gap-1.5">
                  <SettingCheckbox label="Item Name" checked={currentTemplate.table.showItemName} onChange={(v) => updateField('table', 'showItemName', v)} />
                  <SettingCheckbox label="HSN/SAC" checked={currentTemplate.table.showHsn} onChange={(v) => updateField('table', 'showHsn', v)} />
                  <SettingCheckbox label="Quantity / Unit" checked={currentTemplate.table.showQty} onChange={(v) => updateField('table', 'showQty', v)} />
                  <SettingCheckbox label="Price / Unit" checked={currentTemplate.table.showRate} onChange={(v) => updateField('table', 'showRate', v)} />
                  <SettingCheckbox label="Discount" checked={currentTemplate.table.showDiscount} onChange={(v) => updateField('table', 'showDiscount', v)} />
                  <SettingCheckbox label="GST / CGST / SGST" checked={currentTemplate.table.showTax} onChange={(v) => updateField('table', 'showTax', v)} />
                  <SettingCheckbox label="Amount Column" checked={currentTemplate.table.showAmount} onChange={(v) => updateField('table', 'showAmount', v)} />
                  <SettingCheckbox label="Barcode" checked={currentTemplate.table.showBarcode} onChange={(v) => updateField('table', 'showBarcode', v)} />
                  <SettingCheckbox label="SKU Identifier" checked={currentTemplate.table.showSku} onChange={(v) => updateField('table', 'showSku', v)} />
                </div>
              </div>
            </div>

            {/* Sub Section 3: Totals & Taxes */}
            <SectionHeading title="Totals & Taxes Section" />
            <div className="space-y-1 pl-1">
              <SettingCheckbox label="Total Item Quantity summary" checked={currentTemplate.totals.showTotalQuantity} onChange={(v) => updateField('totals', 'showTotalQuantity', v)} />
              <SettingCheckbox label="Tax details & GSTIN breakdown" checked={currentTemplate.totals.showTax} onChange={(v) => updateField('totals', 'showTax', v)} />
              <SettingCheckbox label="You Saved (Total Savings Accent)" checked={currentTemplate.totals.showSavedAmount} onChange={(v) => updateField('totals', 'showSavedAmount', v)} />
              <SettingCheckbox label="Print Amount with Grouping (Indian format)" checked={currentTemplate.totals.showGrouping} onChange={(v) => updateField('totals', 'showGrouping', v)} />
              <SettingCheckbox label="Auto Round-Off" checked={currentTemplate.totals.showRoundOff} onChange={(v) => updateField('totals', 'showRoundOff', v)} />
              <SettingCheckbox label="Enable Delivery Charges" checked={currentTemplate.totals.showDeliveryCharges} onChange={(v) => updateField('totals', 'showDeliveryCharges', v)}>
                <input 
                  type="number" 
                  value={currentTemplate.totals.deliveryCharges}
                  onChange={(e) => updateField('totals', 'deliveryCharges', parseFloat(e.target.value) || 0)}
                  className="w-full border border-slate-300 rounded-lg p-2.5 text-[13px] text-slate-800 focus:border-[#0a4a34] outline-none font-mono"
                  placeholder="Charges in ₹"
                />
              </SettingCheckbox>
              <SettingCheckbox label="Loyalty Points Earned" checked={currentTemplate.totals.showLoyaltyPoints} onChange={(v) => updateField('totals', 'showLoyaltyPoints', v)}>
                <input 
                  type="number" 
                  value={currentTemplate.totals.loyaltyPoints}
                  onChange={(e) => updateField('totals', 'loyaltyPoints', parseInt(e.target.value, 10) || 0)}
                  className="w-full border border-slate-300 rounded-lg p-2.5 text-[13px] text-slate-800 focus:border-[#0a4a34] outline-none font-mono"
                  placeholder="Points"
                />
              </SettingCheckbox>

              <SettingCheckbox label="Show Received Amount" checked={currentTemplate.totals.showReceivedAmount} onChange={(v) => updateField('totals', 'showReceivedAmount', v)}>
                <input 
                  type="number" 
                  value={currentTemplate.totals.receivedAmount}
                  onChange={(e) => updateField('totals', 'receivedAmount', parseFloat(e.target.value) || 0)}
                  className="w-full border border-slate-300 rounded-lg p-2.5 text-[13px] text-slate-800 focus:border-[#0a4a34] outline-none font-mono"
                  placeholder="Received in ₹"
                />
              </SettingCheckbox>

              <SettingCheckbox label="Show Balance Amount" checked={currentTemplate.totals.showBalanceAmount} onChange={(v) => updateField('totals', 'showBalanceAmount', v)} />
              <SettingCheckbox label="Current Balance of Party" checked={currentTemplate.totals.showPartyBalance} onChange={(v) => updateField('totals', 'showPartyBalance', v)} />
            </div>

            {/* Sub Section 4: Amount in Words */}
            <SectionHeading title="Amount in Words Options" />
            <div className="space-y-3.5 pl-1">
              <div>
                <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Words Format</label>
                <select 
                  value={currentTemplate.amountInWords.format} 
                  onChange={(e) => updateField('amountInWords', 'format', e.target.value)}
                  className="w-full border border-slate-300 rounded-lg p-2.5 text-[13px] text-slate-800 outline-none focus:border-[#0a4a34] bg-white"
                >
                  <option value="Indian">Indian Format (Rupees, Lakhs)</option>
                  <option value="International">International Format (Rupees, Millions)</option>
                </select>
              </div>
              <div className="bg-slate-50 border border-slate-100 p-3 rounded-lg">
                <span className="text-[9px] font-black uppercase text-slate-400 tracking-wider block">Live Example Output</span>
                <span className="text-[12px] font-bold text-slate-700 block mt-1 leading-snug">
                  {convertNumberToWords(grandTotal, currentTemplate.amountInWords.format)}
                </span>
              </div>
            </div>

            {/* Sub Section 5: Footer & Terms */}
            <SectionHeading title="Footer Section Customizer" />
            <div className="space-y-1 pl-1">
              <SettingCheckbox label="Print Description" checked={currentTemplate.footer.showDescription} onChange={(v) => updateField('footer', 'showDescription', v)}>
                <textarea value={currentTemplate.footer.description} onChange={(e) => updateField('footer', 'description', e.target.value)} className="w-full border border-slate-300 rounded-lg p-2.5 text-[13px] focus:border-[#0a4a34] outline-none min-h-[60px]" />
              </SettingCheckbox>

              <SettingCheckbox label="Print Terms & Conditions" checked={currentTemplate.footer.showTerms} onChange={(v) => updateField('footer', 'showTerms', v)}>
                <textarea value={currentTemplate.footer.terms} onChange={(e) => updateField('footer', 'terms', e.target.value)} className="w-full border border-slate-300 rounded-lg p-2.5 text-[13px] focus:border-[#0a4a34] outline-none min-h-[80px] font-mono leading-relaxed" />
              </SettingCheckbox>

              <SettingCheckbox label="Print Acknowledgement Text" checked={currentTemplate.footer.showAcknowledgement} onChange={(v) => updateField('footer', 'showAcknowledgement', v)}>
                <textarea value={currentTemplate.footer.acknowledgementText} onChange={(e) => updateField('footer', 'acknowledgementText', e.target.value)} className="w-full border border-slate-300 rounded-lg p-2.5 text-[13px] focus:border-[#0a4a34] outline-none min-h-[70px] font-mono text-[11px] leading-normal" />
              </SettingCheckbox>

              <SettingCheckbox label="Print Received By details" checked={currentTemplate.footer.showReceivedBy} onChange={(v) => updateField('footer', 'showReceivedBy', v)} />
              <SettingCheckbox label="Print Delivered By details" checked={currentTemplate.footer.showDeliveredBy} onChange={(v) => updateField('footer', 'showDeliveredBy', v)} />
              <SettingCheckbox label="Payment Mode" checked={currentTemplate.footer.showPaymentMode} onChange={(v) => updateField('footer', 'showPaymentMode', v)} />
            </div>

            {/* Sub Section 6: Signature Settings */}
            <SectionHeading title="Signature Settings" />
            <div className="space-y-1 pl-1">
              <SettingCheckbox label="Authorized Signatory Label" checked={currentTemplate.footer.showSignature} onChange={(v) => updateField('footer', 'showSignature', v)}>
                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Signatory Label Text</label>
                    <input type="text" value={currentTemplate.footer.signatureText} onChange={(e) => updateField('footer', 'signatureText', e.target.value)} className="w-full border border-slate-300 rounded-lg p-2.5 text-[13px] text-slate-800 focus:border-[#0a4a34] outline-none" />
                  </div>
                  
                  {/* Signature upload */}
                  <div>
                    <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Upload Signature Image</label>
                    <div 
                      className={`border-2 border-dashed rounded-xl p-4 text-center cursor-pointer transition-colors ${
                        dragOverSig ? 'border-[#0a4a34] bg-emerald-50/20' : 'border-slate-200 hover:border-slate-300 bg-white'
                      }`}
                      onDragOver={(e) => { e.preventDefault(); setDragOverSig(true); }}
                      onDragLeave={() => setDragOverSig(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setDragOverSig(false);
                        handleSigUpload(e.dataTransfer.files?.[0]);
                      }}
                      onClick={() => sigInputRef.current?.click()}
                    >
                      <input ref={sigInputRef} type="file" accept="image/*" className="hidden" onChange={(e) => handleSigUpload(e.target.files?.[0])} />
                      {currentTemplate.footer.signatureDataUrl ? (
                        <div className="flex flex-col items-center gap-2">
                          <img src={currentTemplate.footer.signatureDataUrl} alt="Signature" className="h-10 object-contain max-w-full" />
                          <button 
                            type="button" 
                            onClick={(e) => {
                              e.stopPropagation();
                              updateField('footer', 'signatureDataUrl', '');
                            }}
                            className="text-red-500 hover:text-red-700 text-[11px] font-bold"
                          >
                            Remove Signature
                          </button>
                        </div>
                      ) : (
                        <div className="flex flex-col items-center gap-1.5 text-slate-400">
                          <Upload className="w-6 h-6 text-slate-400" />
                          <span className="text-[11px] font-bold text-slate-600">DRAG SIGNATURE OR BROWSE</span>
                          <span className="text-[10px] text-slate-400">transparent image works best</span>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </SettingCheckbox>
              <SettingCheckbox label="Show Digital Sign Matrix Tag" checked={currentTemplate.footer.showDigitalSignature} onChange={(v) => updateField('footer', 'showDigitalSignature', v)} />
            </div>

            {/* Sub Section 7: Payment & QR Section */}
            <SectionHeading title="Payment & QR Section" />
            <div className="space-y-1 pl-1">
              <SettingCheckbox label="Scan & Pay UPI QR" checked={currentTemplate.payment.showQr} onChange={(v) => updateField('payment', 'showQr', v)}>
                <div className="space-y-3.5">
                  <div>
                    <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1.5">UPI ID VPA</label>
                    <input type="text" value={currentTemplate.payment.upiId} onChange={(e) => updateField('payment', 'upiId', e.target.value)} className="w-full border border-slate-300 rounded-lg p-2.5 text-[13px] text-slate-800 focus:border-[#0a4a34] outline-none font-mono" placeholder="username@upi" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Payment Instructions Label</label>
                    <input type="text" value={currentTemplate.payment.instructions} onChange={(e) => updateField('payment', 'instructions', e.target.value)} className="w-full border border-slate-300 rounded-lg p-2.5 text-[13px] text-slate-800 focus:border-[#0a4a34] outline-none" />
                  </div>
                </div>
              </SettingCheckbox>

              <SettingCheckbox label="Print Bank Account Details" checked={currentTemplate.payment.scanAndPay} onChange={(v) => updateField('payment', 'scanAndPay', v)}>
                <div className="space-y-3">
                  <div>
                    <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Bank Name</label>
                    <input type="text" value={currentTemplate.payment.bankName} onChange={(e) => updateField('payment', 'bankName', e.target.value)} className="w-full border border-slate-300 rounded-lg p-2.5 text-[13px] text-slate-800 focus:border-[#0a4a34] outline-none" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Account Number</label>
                    <input type="text" value={currentTemplate.payment.accountNumber} onChange={(e) => updateField('payment', 'accountNumber', e.target.value)} className="w-full border border-slate-300 rounded-lg p-2.5 text-[13px] text-slate-800 focus:border-[#0a4a34] outline-none font-mono" />
                  </div>
                  <div>
                    <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1.5">IFSC Code</label>
                    <input type="text" value={currentTemplate.payment.ifscCode} onChange={(e) => updateField('payment', 'ifscCode', e.target.value)} className="w-full border border-slate-300 rounded-lg p-2.5 text-[13px] text-slate-800 focus:border-[#0a4a34] outline-none font-mono" />
                  </div>
                </div>
              </SettingCheckbox>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  // Rendering the visual invoice simulation
  const renderPreviewLayout = () => {
    return <InvoiceTemplateViewer template={currentTemplate} items={items} previewMode={previewMode} />;
  };

  return (
    <div className={`flex w-full bg-white ${nested ? 'h-[calc(100vh-140px)]' : 'h-screen'} overflow-hidden rounded-[24px] border border-slate-200/80 shadow-md`}>
      {/* Settings Panel - Left Side */}
      <div className="w-[450px] h-full overflow-y-auto border-r border-slate-200/80 flex-shrink-0 flex flex-col bg-white select-none">
        {/* Sticky Header with Save Alert */}
        <div className="sticky top-0 bg-white z-20 border-b border-slate-100 shadow-xs">
          <div className="flex justify-between items-center px-4 py-3 border-b border-slate-100 bg-slate-50/50">
            <h1 className="font-black text-[13px] text-slate-800 uppercase tracking-widest flex items-center gap-2">
              <Settings2 className="w-4 h-4 text-emerald-600" />
              Invoice Designer
            </h1>
            <div className="relative flex items-center gap-2">
              <button 
                onClick={() => navigate('/create-invoice')}
                className="text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 px-3 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all shadow-sm flex items-center gap-1.5"
              >
                <FilePlus className="w-3.5 h-3.5" /> Create Invoice
              </button>
              <button 
                onClick={handleSave}
                className={`text-white px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest transition-all shadow-sm flex items-center gap-1.5 ${
                  saveSuccess ? 'bg-emerald-600' : 'bg-[#0a4a34] hover:bg-emerald-950'
                }`}
              >
                {saveSuccess ? (
                  <>
                    <FileCheck className="w-3.5 h-3.5" /> Saved
                  </>
                ) : (
                  <>
                    <Save className="w-3.5 h-3.5" /> Save & Apply
                  </>
                )}
              </button>
            </div>
          </div>
          <div className="flex border-b border-slate-200 pt-2 px-4 gap-1.5 overflow-x-auto [&::-webkit-scrollbar]:hidden [-ms-overflow-style:none] [scrollbar-width:none]">
            {TOP_TABS.map((tab) => {
              const active = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id)}
                  className={`py-3 px-3.5 text-[11px] font-black uppercase tracking-wider transition-colors border-b-[3px] flex-shrink-0 ${
                    active 
                      ? 'text-[#039be5] border-[#e91e63] bg-transparent' 
                      : 'text-slate-500 border-transparent hover:text-slate-700'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>
        </div>

        {/* Content Area */}
        <div className="flex-1 px-6 py-5 pb-24 overflow-y-auto scrollbar-thin">
          {renderLeftPanel()}
        </div>
      </div>

      {/* Preview Area - Right Side */}
      <div className="flex-1 bg-slate-100/60 h-full overflow-y-auto p-8 relative flex flex-col items-center">
        {/* Floating Zoom Controls */}
        <div className="fixed bottom-8 right-12 flex items-center gap-2 bg-white/90 backdrop-blur-md p-1.5 rounded-2xl border border-slate-200 shadow-xl z-50">
          <button 
            onClick={() => setZoom(Math.max(0.5, zoom - 0.05))} 
            className="p-2 hover:bg-slate-100 rounded-xl text-slate-600 transition-colors"
            title="Zoom Out"
          >
            <ZoomOut className="w-4 h-4" />
          </button>
          <span className="text-[11px] font-mono font-bold text-slate-700 px-1 min-w-[3ch] text-center">
            {Math.round(zoom * 100)}%
          </span>
          <button 
            onClick={() => setZoom(Math.min(1.2, zoom + 0.05))} 
            className="p-2 hover:bg-slate-100 rounded-xl text-slate-600 transition-colors"
            title="Zoom In"
          >
            <ZoomIn className="w-4 h-4" />
          </button>
        </div>

        {/* Live Simulator Content Area */}
        <div className="w-full flex justify-center items-start pb-20">
          <div 
            className="transition-all select-text bg-white shadow-sm" 
            style={{ 
              transform: `scale(${zoom})`, 
              transformOrigin: 'top center',
              width: previewMode === 'mobile' ? '400px' : (currentTemplate.print.orientation === 'Landscape' || activeInvoiceType.startsWith('landscape') ? '1120px' : '800px')
            }}
          >
            {renderPreviewLayout()}
          </div>
        </div>
      </div>

      {/* Themed Confirm Modal */}
      <ConfirmModal 
        isOpen={showResetModal}
        onClose={() => setShowResetModal(false)}
        onConfirm={handleReset}
        title="Reset Template to Defaults"
        message="Are you sure you want to reset this template to factory defaults? Any customization will be permanently lost."
      />
    </div>
  );
}
