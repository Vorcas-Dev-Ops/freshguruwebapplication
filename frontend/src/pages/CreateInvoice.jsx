import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Save, User, Calendar, Receipt, IndianRupee, Trash2, Printer, Package, ChevronDown, Phone, MapPin } from 'lucide-react';
import InvoiceTemplateViewer from '../components/InvoiceTemplateViewer';
import PrintInvoiceModal from '../components/PrintInvoiceModal';

export default function CreateInvoice() {
  const navigate = useNavigate();
  const [template, setTemplate] = useState(null);
  const [inventoryProducts, setInventoryProducts] = useState([]);
  
  const [form, setForm] = useState({
    customer_name: '',
    partner_phone: '',
    delivery_location: '',
    invoice_date: new Date().toISOString().slice(0, 10),
    invoice_number: `INV-${Math.floor(Math.random() * 90000) + 10000}`,
    received_amount: '',
  });

  const [items, setItems] = useState([
    { id: 1, name: '', qty: 10, price: 0, tax: 5 }
  ]);

  const [saving, setSaving] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [createdOrderId, setCreatedOrderId] = useState(null);

  useEffect(() => {
    fetchTemplate();
    fetchInventory();
  }, []);

  const fetchTemplate = async () => {
    try {
      const res = await fetch('http://localhost:5055/api/invoice/default', {
        headers: { Authorization: `Bearer ${localStorage.getItem('admin_token')}` }
      });
      if (res.ok) {
        const resData = await res.json();
        let data = resData.template?.template_config || resData.template || resData;
        setTemplate(data);
      } else {
        throw new Error('Fallback to default');
      }
    } catch (e) {
      console.error('Error fetching template:', e);
      // Fallback template so the UI doesn't spin forever
      setTemplate({
        layout: { id: 'gst1' }, invoiceMode: 'gst-b2b',
        branding: { companyName: 'Your Company', showCompanyName: true },
        colors: { primary: '#0a4a34', headerBg: '#f0fdf4', tableHeader: '#ecfdf5', border: '#dbe7df', footer: '#f8faf9', gst: '#15803d', discount: '#b45309' },
        typography: { fontFamily: 'Inter', textSize: 'medium', companyNameSize: 'large', headingWeight: 'bold', lineSpacing: 'comfortable', sectionSpacing: 'comfortable' },
        header: { makeDefault: true, repeatHeader: true, showLogo: true, showAddress: true, showGstin: true, showEmail: true, showPhone: true, showWebsite: true, showTagline: true },
        table: { borderStyle: 'solid', rowSpacing: 'compact', fontSize: 'medium', minRows: 5, showItemName: true, showHsn: true, showQty: true, showRate: true, showDiscount: true, showTax: true, showAmount: true },
        totals: { showTotalQuantity: true, showDecimal: true, showBalanceAmount: true, showTax: true, showSavedAmount: true, showGrouping: true, showRoundOff: true, showDeliveryCharges: false, showLoyaltyPoints: false },
        footer: { showDescription: true, showTerms: true, showReceivedBy: true, showDeliveredBy: true, showSignature: true, signatureText: 'Authorized Signatory', showAuthorizedSignatory: true },
        payment: { showQr: false, scanAndPay: false },
        print: { paperSize: 'A4', orientation: 'Portrait', duplicateCopy: false },
      });
    }
  };

  const fetchInventory = async () => {
    try {
      const res = await fetch('http://localhost:5055/api/inventory/products');
      if (res.ok) {
        const data = await res.json();
        setInventoryProducts(data);
      }
    } catch (e) {
      console.error('Error fetching inventory:', e);
    }
  };

  const handleFormChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value });
  };

  const handleItemChange = (id, field, value) => {
    setItems(items.map(i => {
      if (i.id === id) {
        const updated = { ...i, [field]: value };
        // If product was selected, auto-fill price
        if (field === 'name') {
          const matchedProduct = inventoryProducts.find(p => p.name === value);
          if (matchedProduct) {
            updated.price = parseFloat(matchedProduct.retail_price || 0);
          }
        }
        return updated;
      }
      return i;
    }));
  };

  const addItem = () => {
    setItems([...items, { id: Date.now(), name: '', qty: 10, price: 0, tax: 5 }]);
  };

  const removeItem = (id) => {
    setItems(items.filter(i => i.id !== id));
  };

  const calculateSubtotal = () => items.reduce((sum, item) => sum + (item.qty * item.price), 0);
  const calculateTax = () => items.reduce((sum, item) => sum + ((item.qty * item.price) * item.tax) / 100, 0);
  const calculateTotal = () => calculateSubtotal() + calculateTax();

  const handleSave = async () => {
    setSaving(true);
    try {
      const payload = {
        order_id: form.invoice_number,
        customer_name: form.customer_name,
        total_amount: calculateTotal(),
        status: 'Delivered',
        zone: 'Direct_Invoice',
        payment_status: parseFloat(form.received_amount) >= calculateTotal() ? 'Paid' : 'Credit',
        partner_phone: form.partner_phone,
        delivery_location: form.delivery_location,
        items: items.map(i => ({
          name: i.name,
          quantity: i.qty,
          price: i.price,
          unit: 'pcs'
        }))
      };

      const res = await fetch('http://localhost:5058/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setCreatedOrderId(form.invoice_number);
        setShowPrintModal(true);
      } else {
        alert('Failed to save order.');
      }
    } catch (e) {
      console.error('Failed to create invoice:', e);
    }
    setSaving(false);
  };

  const orderMock = {
    order_id: form.invoice_number,
    created_at: form.invoice_date,
    customer_name: form.customer_name || 'Customer Name',
    partner_phone: form.partner_phone,
    delivery_location: form.delivery_location,
    payment_status: parseFloat(form.received_amount) >= calculateTotal() ? 'Paid' : 'Credit',
  };

  const itemsMock = items.map(i => ({
    name: i.name || 'Item Name',
    quantity: i.qty,
    price_at_order: i.price,
    tax: i.tax
  }));

  return (
    <div className="flex w-full bg-white h-screen overflow-hidden rounded-[24px] border border-slate-200/80 shadow-md">
      {/* Form Panel - Left Side */}
      <div className="w-[450px] h-full overflow-y-auto border-r border-slate-200/80 flex-shrink-0 flex flex-col bg-white">
        {/* Sticky Header with Save Alert */}
        <div className="sticky top-0 bg-white z-20 border-b border-slate-100 shadow-xs">
          <div className="flex justify-between items-center px-4 py-3 border-b border-slate-100 bg-slate-50/50">
            <h1 className="font-black text-[13px] text-slate-800 uppercase tracking-widest flex items-center gap-2">
              <Receipt className="w-4 h-4 text-[#0a4a34]" />
              Create Invoice
            </h1>
            <button 
              onClick={handleSave} 
              disabled={saving || !form.customer_name}
              className="bg-[#0a4a34] hover:bg-emerald-950 text-white px-4 py-1.5 rounded-lg text-[10px] font-black uppercase tracking-widest flex items-center gap-2 transition-all shadow-sm disabled:opacity-50"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : 'Save & Print'}
            </button>
          </div>
        </div>

        {/* Content */}
        <div className="p-4 space-y-6 bg-white">
          {/* Invoice Details Card */}
          <div className="space-y-3">
             <h3 className="text-[13px] font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-2 mb-3 mt-2 select-none flex items-center gap-2">
               <span className="w-1.5 h-3.5 bg-[#0a4a34] rounded-sm"></span>
               Invoice Details
             </h3>
             <div className="space-y-3.5 pl-1">
                <div>
                  <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Invoice Number</label>
                  <input type="text" name="invoice_number" value={form.invoice_number} onChange={handleFormChange} className="w-full border border-slate-300 rounded-lg p-2.5 text-[13px] bg-slate-50 text-slate-500 font-mono outline-none" readOnly />
                </div>
                <div>
                  <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Invoice Date</label>
                  <div className="relative">
                    <Calendar className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                    <input type="date" name="invoice_date" value={form.invoice_date} onChange={handleFormChange} className="w-full border border-slate-300 rounded-lg p-2.5 pl-10 text-[13px] outline-none focus:border-[#0a4a34] transition-colors" />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Bill To (Customer Name) *</label>
                  <div className="relative">
                    <User className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                    <input type="text" name="customer_name" placeholder="Enter Customer Name" value={form.customer_name} onChange={handleFormChange} className="w-full border border-slate-300 rounded-lg p-2.5 pl-10 text-[13px] outline-none focus:border-[#0a4a34] transition-colors" />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Phone Number</label>
                  <div className="relative">
                    <Phone className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                    <input type="text" name="partner_phone" placeholder="Enter Phone Number" value={form.partner_phone} onChange={handleFormChange} className="w-full border border-slate-300 rounded-lg p-2.5 pl-10 text-[13px] outline-none focus:border-[#0a4a34] transition-colors" />
                  </div>
                </div>
                <div>
                  <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Billing / Shipping Address</label>
                  <div className="relative">
                    <MapPin className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                    <textarea name="delivery_location" placeholder="Enter Full Address" value={form.delivery_location} onChange={handleFormChange} rows="2" className="w-full border border-slate-300 rounded-lg p-2.5 pl-10 text-[13px] outline-none focus:border-[#0a4a34] transition-colors resize-none" />
                  </div>
                </div>
             </div>
          </div>

          {/* Items List */}
          <div className="space-y-3">
             <div className="flex items-center justify-between border-b border-slate-100 pb-2 mb-3 mt-6">
               <h3 className="text-[13px] font-bold text-slate-800 uppercase tracking-wider select-none flex items-center gap-2">
                 <span className="w-1.5 h-3.5 bg-[#0a4a34] rounded-sm"></span>
                 Items List
               </h3>
               <button onClick={addItem} className="text-[11px] font-bold text-[#0a4a34] flex items-center gap-1 hover:text-emerald-700">
                 <Plus className="w-3.5 h-3.5" /> Add Item
               </button>
             </div>
             
             <div className="space-y-4 pl-1">
               {items.map((item, index) => (
                 <div key={item.id} className="flex items-start gap-3 p-3 border border-slate-200 rounded-xl bg-slate-50/50 group hover:border-[#0a4a34] transition-colors">
                   <div className="flex-1 space-y-3">
                     <div className="relative">
                       <label className="block text-[10px] font-bold text-slate-500 mb-1">Item Name</label>
                       <div className="relative">
                         <select
                           value={item.name}
                           onChange={(e) => handleItemChange(item.id, 'name', e.target.value)}
                           className="w-full border border-slate-300 rounded-lg p-2 pr-8 text-[12px] outline-none focus:border-[#0a4a34] appearance-none bg-white"
                         >
                           <option value="" disabled>Select Product...</option>
                           {inventoryProducts.map(p => (
                             <option key={p.id} value={p.name}>{p.name}</option>
                           ))}
                         </select>
                         <ChevronDown className="absolute right-2 top-2.5 w-3 h-3 text-slate-400 pointer-events-none" />
                       </div>
                     </div>
                     <div className="flex gap-3">
                       <div className="flex-1">
                         <label className="block text-[10px] font-bold text-slate-500 mb-1">Qty</label>
                         <input type="number" value={item.qty} onChange={(e) => handleItemChange(item.id, 'qty', parseInt(e.target.value) || 0)} className="w-full border border-slate-300 rounded-lg p-2 text-[12px] outline-none focus:border-[#0a4a34] text-center" min="1" />
                       </div>
                       <div className="flex-1">
                         <label className="block text-[10px] font-bold text-slate-500 mb-1">Price/Unit</label>
                         <input type="number" value={item.price} onChange={(e) => handleItemChange(item.id, 'price', parseFloat(e.target.value) || 0)} className="w-full border border-slate-300 rounded-lg p-2 text-[12px] outline-none focus:border-[#0a4a34] text-right" min="0" />
                       </div>
                     </div>
                   </div>
                   <div className="pt-[18px]">
                     <button onClick={() => removeItem(item.id)} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors">
                       <Trash2 className="w-4 h-4" />
                     </button>
                   </div>
                 </div>
               ))}
               {items.length === 0 && (
                 <button onClick={addItem} className="w-full py-6 border-2 border-dashed border-slate-200 rounded-xl flex flex-col items-center justify-center text-slate-400 hover:text-[#0a4a34] hover:border-[#0a4a34] hover:bg-emerald-50/20 transition-all">
                   <Plus className="w-5 h-5 mb-1" />
                   <span className="text-[11px] font-bold uppercase tracking-wider">Add first item</span>
                 </button>
               )}
             </div>
          </div>

          {/* Calculations Card */}
          <div className="space-y-3">
             <h3 className="text-[13px] font-bold text-slate-800 uppercase tracking-wider border-b border-slate-100 pb-2 mb-3 mt-6 select-none flex items-center gap-2">
               <span className="w-1.5 h-3.5 bg-[#0a4a34] rounded-sm"></span>
               Calculations & Payment
             </h3>
             <div className="bg-slate-50 rounded-xl border border-slate-200 p-4 space-y-3">
                <div className="flex items-center justify-between">
                  <span className="text-[12px] text-slate-600 font-semibold">Subtotal</span>
                  <span className="text-[13px] font-mono font-bold text-slate-800">₹ {calculateSubtotal().toFixed(2)}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-[12px] text-slate-600 font-semibold">Tax (Estimated)</span>
                  <span className="text-[13px] font-mono font-bold text-slate-800">₹ {calculateTax().toFixed(2)}</span>
                </div>
                <div className="h-px bg-slate-200/60 my-2" />
                <div className="flex items-center justify-between">
                  <span className="text-[14px] text-slate-900 font-black">Total Amount</span>
                  <span className="text-[16px] font-mono font-black text-[#0a4a34]">₹ {calculateTotal().toFixed(2)}</span>
                </div>
                
                <div className="space-y-3 pt-3 border-t border-slate-200/60">
                  <div>
                    <label className="block text-[11px] font-black text-slate-400 uppercase tracking-widest mb-1.5">Amount Received</label>
                    <div className="relative">
                      <IndianRupee className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                      <input type="number" name="received_amount" value={form.received_amount} onChange={handleFormChange} placeholder="0.00" className="w-full border border-slate-300 rounded-lg p-2.5 pl-10 text-[13px] font-mono font-bold outline-none focus:border-[#0a4a34] text-right bg-white" />
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-4 p-3 bg-white border border-emerald-100/50 rounded-xl">
                    <span className="text-[12px] font-bold text-slate-600">Balance Due</span>
                    <span className="text-[14px] font-mono font-black text-red-600">
                      ₹ {Math.max(0, calculateTotal() - (parseFloat(form.received_amount) || 0)).toFixed(2)}
                    </span>
                  </div>
                </div>
             </div>
          </div>

        </div>
      </div>

      {/* Main Preview Area - Right Side */}
      <div className="flex-1 bg-slate-50 relative h-full overflow-hidden flex flex-col">
        <div className="absolute top-4 right-4 z-10 flex items-center gap-2 bg-white px-3 py-1.5 rounded-lg shadow-sm border border-slate-200">
           {template && (
             <span className="text-[10px] font-bold bg-emerald-100 text-[#0a4a34] px-2 py-0.5 rounded uppercase tracking-wider">
               {template.layout?.label || 'Live Preview'}
             </span>
           )}
        </div>
        
        <div className="flex-1 overflow-auto p-8 flex justify-center items-start print-preview-wrapper relative">
          {template ? (
            <div className="scale-[0.85] origin-top w-full flex justify-center pb-20">
              <InvoiceTemplateViewer 
                template={template} 
                order={orderMock} 
                items={itemsMock} 
              />
            </div>
          ) : (
            <div className="flex flex-col items-center justify-center h-full text-slate-400">
              <div className="w-8 h-8 border-4 border-slate-300 border-t-[#0a4a34] rounded-full animate-spin mb-4" />
              <p className="text-[12px] font-bold uppercase tracking-widest">Loading Template...</p>
            </div>
          )}
        </div>
      </div>

      {showPrintModal && (
        <PrintInvoiceModal 
          isOpen={showPrintModal} 
          onClose={() => {
            setShowPrintModal(false);
            navigate('/orders');
          }}
          orderId={createdOrderId}
          orderData={orderMock}
        />
      )}
    </div>
  );
}
