import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import PrintInvoiceModal from '../components/PrintInvoiceModal';
import { 
  ArrowLeft, 
  Printer, 
  Download,
  XCircle, 
  Calendar, 
  Package, 
  Truck, 
  CheckCircle2, 
  Clock, 
  Phone,
  MapPin,
  AlertCircle,
  Plus,
  Minus,
  Check,
  User,
  TrendingUp,
  ShieldCheck,
  X,
  ShoppingBag,
  CreditCard,
  Circle,
  UserCheck,
  UserPlus,
  Mail,
  ChevronDown,
  Lock,
  AlertTriangle,
  FileText,
  Maximize,
  Camera,
  QrCode
} from 'lucide-react';
import { io } from 'socket.io-client';

const OrderDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [order, setOrder] = useState(null);
  const [items, setItems] = useState([]);
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);
  const [products, setProducts] = useState([]);
  const [showProofModal, setShowProofModal] = useState(false);
  const [showPrintModal, setShowPrintModal] = useState(false);
  const [auditLogs, setAuditLogs] = useState([]);

  // Helper to fix localhost image URLs for cross-device testing
  const fixImgUrl = (url) => {
    if (!url) return '';
    if (typeof url !== 'string') return '';
    try {
      const u = new URL(url);
      if (u.hostname === 'localhost' || u.hostname === '10.0.2.2') {
        u.hostname = window.location.hostname;
      }
      return u.toString();
    } catch(e) {
      return url;
    }
  };

  const API_BASE = 'http://localhost:5055/api';

  const [taxSettings, setTaxSettings] = useState({
    gst_enabled: true,
    inclusive_pricing: false,
    cgst_split: true,
    igst_enabled: false,
    default_tax_rate: 0,
    default_hsn: '0702'
  });

  useEffect(() => {
    fetchOrderAndItems();
    fetchDrivers();
    fetchTaxSettings();
    fetchAuditLogs();

    const socket = io('http://localhost:5055');
    socket.emit('join_room', `order_${id}`);

    socket.on('order_updated', () => {
      fetchOrderAndItems();
      fetchAuditLogs();
    });
    socket.on('order_status_update', () => {
      fetchOrderAndItems();
      fetchAuditLogs();
    });

    return () => {
      socket.emit('leave_room', `order_${id}`);
      socket.disconnect();
    };
  }, [id]);

  const fetchAuditLogs = async () => {
    try {
      const res = await fetch(`${API_BASE}/orders/${id.replace('ORD-', '')}/logs`);
      if (res.ok) {
         setAuditLogs(await res.json());
      }
    } catch(err) {}
  };

  const fetchTaxSettings = async () => {
    try {
      const res = await fetch(`${API_BASE}/settings/tax`);
      if (res.ok) {
        const data = await res.json();
        if (data && data.id) {
          setTaxSettings({
            gst_enabled: data.gst_enabled,
            inclusive_pricing: data.inclusive_pricing,
            cgst_split: data.cgst_split,
            igst_enabled: data.igst_enabled,
            default_tax_rate: Number(data.default_tax_rate),
            default_hsn: data.default_hsn || '0702'
          });
        }
      }
    } catch (err) {
      console.error('Failed to fetch tax settings', err);
    }
  };

  const fetchOrderAndItems = async () => {
    try {
      setLoading(true);
      const orderRes = await fetch(`${API_BASE}/orders/${id}`);
      if (orderRes.ok) {
        const foundOrder = await orderRes.json();
        if (foundOrder) {
          setOrder({
            ...foundOrder,
            id: foundOrder.order_id,
            partner: foundOrder.customer_name,
            location: foundOrder.delivery_location,
            amount: parseFloat(foundOrder.total_amount),
            points: foundOrder.loyalty_points,
            status: foundOrder.status,
            driver: foundOrder.driver_id,
            driver_name: foundOrder.driver_name,
            slot: foundOrder.delivery_slot,
            date: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }),
            timeline: foundOrder.timeline || []
          });

          // Fetch products for stock verification
          try {
            const productsRes = await fetch(`${API_BASE}/inventory/products`);
            if (productsRes.ok) {
              const productsData = await productsRes.json();
              setProducts(productsData);
            }
          } catch (pErr) {
            console.error('Failed to fetch products for verification:', pErr);
          }

          // Fetch items for this order
          const itemsRes = await fetch(`${API_BASE}/orders/items/by-order/${foundOrder.order_id}`);
          if (itemsRes.ok) {
            const itemsData = await itemsRes.json();
            setItems(itemsData.map(i => ({ ...i, damagedQuantity: Number(i.damaged_quantity) || 0 })));
          }
        }
      }
    } catch (err) {
      console.error(err);
      showNotification('Failed to fetch order details', 'error');
    } finally {
      setLoading(false);
    }
  };

  const fetchDrivers = async () => {
    try {
      const response = await fetch(`${API_BASE}/drivers`);
      if (response.ok) {
        const data = await response.json();
        setDrivers(data);
      }
    } catch (err) {
      console.error(err);
    }
  };

  const updateOrderStatus = async (newStatus) => {
    try {
      const response = await fetch(`${API_BASE}/orders/${order.id}/status`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status: newStatus })
      });
      if (res.ok) {
        showNotification(`Order status updated to ${newStatus}`);
        fetchOrderAndItems();
      } else {
        showNotification('Failed to update status', 'error');
      }
    } catch (err) {
      console.error(err);
      showNotification('Failed to update status', 'error');
    }
  };

  const updateDeliverySlot = async (newSlot) => {
    try {
      const response = await fetch(`${API_BASE}/orders/${order.id}/delivery-slot`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slot: newSlot })
      });
      if (response.ok) {
        showNotification(`Delivery slot updated to ${newSlot}`);
        fetchOrderAndItems();
      } else {
        showNotification('Failed to update delivery slot', 'error');
      }
    } catch (err) {
      console.error(err);
      showNotification('Failed to update delivery slot', 'error');
    }
  };


  const updateDeliveryZone = async (newZone) => {
    try {
      const response = await fetch(`${API_BASE}/orders/${order.id}/zone`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ zone: newZone })
      });
      if (response.ok) {
        showNotification(`Delivery zone updated to ${newZone}`);
        fetchOrderAndItems();
      } else {
        showNotification('Failed to update delivery zone', 'error');
      }
    } catch (err) {
      console.error(err);
      showNotification('Failed to update delivery zone', 'error');
    }
  };

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const updateQuantity = async (itemId, delta) => {
    const item = items.find(i => i.id === itemId);
    const newQty = Math.max(0, parseFloat(item.quantity) + delta);
    
    try {
      const response = await fetch(`${API_BASE}/orders/items/${itemId}`, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ quantity: newQty })
      });
      if (response.ok) {
        setItems(prev => prev.map(i => i.id === itemId ? { ...i, quantity: newQty } : i));
        showNotification('Quantity updated');
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleReportDamage = (itemId) => {
    const qty = window.prompt("Enter damaged quantity:");
    if (qty !== null && !isNaN(qty) && qty !== "") {
      setItems(prev => prev.map(item => {
        if (item.id === itemId) {
          const parsed = parseFloat(qty);
          if (parsed > parseFloat(item.quantity)) {
             alert("Damaged quantity cannot exceed total quantity.");
             return item;
          }
          if (parsed < 0) return item;
          return { ...item, damagedQuantity: parsed };
        }
        return item;
      }));
    }
  };

  const assignDriver = async (driverId) => {
    if (!window.confirm('Assigning a driver will lock the order and no further items can be added. Do you want to proceed?')) {
      return;
    }
    try {
      const response = await fetch(`${API_BASE}/orders/bulk-assign`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ orderIds: [order.id], driverId })
      });
      if (response.ok) {
        showNotification('Driver assigned successfully');
        
        // Log the activity
        try {
          const driverName = drivers.find(d => d.id === driverId)?.name || driverId;
          await fetch('http://localhost:5055/api/logs/record', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${localStorage.getItem('admin_token')}` },
            body: JSON.stringify({
              action: `Assigned Driver: ${driverName}`,
              entity_name: `Order ${order.id}`,
              details: { orderId: order.id, driverId }
            })
          });
        } catch (err) { console.error('Failed to log', err); }

        fetchOrderAndItems();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleSendQR = () => {
    showNotification('Generating secure payment QR link...');
    setTimeout(() => {
      showNotification('Payment QR sent to customer via WhatsApp successfully!');
    }, 1200);
  };

  if (loading) {
    return (
      <div className="min-h-[60vh] flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-emerald-500/20 border-t-emerald-500 rounded-full animate-spin" />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="text-center py-20">
        <h2 className="text-2xl font-black text-slate-900">Order not found</h2>
        <button onClick={() => navigate('/orders')} className="mt-4 text-emerald-600 font-bold uppercase tracking-widest underline">Back to Delivery History</button>
      </div>
    );
  }

  const subtotal = items.reduce((acc, i) => acc + ((i.quantity - (i.damagedQuantity || 0)) * i.price_at_order), 0);
  const taxTotal = taxSettings.gst_enabled && !taxSettings.inclusive_pricing ? (subtotal * taxSettings.default_tax_rate) / 100 : 0;
  const grandTotal = subtotal + taxTotal;
  const adjustmentsTotal = items.reduce((acc, i) => acc + ((i.damagedQuantity || 0) * i.price_at_order), 0);
  const promoDiscount = 0; // Defaulting to 0 for now
  
  return (
    <div className="max-w-[1400px] mx-auto pb-20 animate-in fade-in duration-700">
      {notification && (
        <div className={`fixed top-12 left-1/2 -translate-x-1/2 z-[1000] px-8 py-4 rounded-2xl shadow-2xl animate-in slide-in-from-top-8 duration-300 flex items-center gap-3 font-black uppercase text-[10px] tracking-widest border ${
          notification.type === 'error' ? 'bg-red-50 text-red-600 border-red-100' : 'bg-[#0a4a34] text-white border-white/10'
        }`}>
          {notification.type === 'error' ? <AlertCircle className="w-4 h-4" /> : <ShieldCheck className="w-4 h-4" />}
          {notification.message}
        </div>
      )}

      {/* Header Bar */}
      <div className="flex items-center justify-between mb-8">
        <div>
          <div className="flex items-center gap-2 text-[12px] font-bold text-slate-500 dark:text-slate-400 mb-2">
            <span className="hover:text-slate-900 cursor-pointer transition-colors" onClick={() => navigate('/orders')}>Orders</span> 
            <span className="text-slate-300 dark:text-slate-600">&gt;</span> 
            <span className="text-slate-900 dark:text-white">Order #{String(order.order_id || order.id).split('-').pop()}</span>
          </div>
          <div className="flex items-center gap-4">
            <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tighter">Order #{String(order.order_id || order.id).split('-').pop()}</h2>
            <span className={`px-3 py-1 rounded-[4px] text-[10px] font-black uppercase tracking-widest border shadow-sm ${
              order.status === 'Pending' ? 'bg-amber-50 text-amber-600 border-amber-200' :
              order.status === 'Approved' ? 'bg-blue-50 text-blue-600 border-blue-200' : 
              order.status === 'Packed' ? 'bg-indigo-50 text-indigo-600 border-indigo-200' : 
              order.status === 'Ready for Dispatch' || order.status === 'Assigned' || order.status === 'Out for Delivery' ? 'bg-orange-50 text-orange-600 border-orange-200' :
              order.status === 'Rejected' || order.status === 'Cancelled' ? 'bg-red-50 text-red-600 border-red-200' :
              'bg-[#e6f4ea] text-[#1e8e3e] border-[#a8dab5]'
            }`}>
              {order.status}
            </span>
          </div>
        </div>
        <div className="flex items-center gap-3">
          {order.status === 'Delivered' && (
            <button 
              onClick={() => setShowPrintModal(true)}
              className="flex items-center gap-2 px-5 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[4px] text-[12px] font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 transition-all shadow-sm active:scale-95"
            >
              <Printer className="w-4 h-4" /> Print Invoice
            </button>
          )}
          <button 
             onClick={async () => {
               try {
                 const btn = document.getElementById('download-inv-btn');
                 if(btn) btn.innerHTML = 'Downloading...';
                 const response = await fetch(`${API_BASE}/invoice/generate/${order.id.replace('#','')}`);
                 if (!response.ok) throw new Error('Failed to generate invoice');
                 
                 const blob = await response.blob();
                 const url = window.URL.createObjectURL(blob);
                 const a = document.createElement('a');
                 a.href = url;
                 a.download = `Invoice-${order.id.replace('#','')}.pdf`;
                 document.body.appendChild(a);
                 a.click();
                 window.URL.revokeObjectURL(url);
                 document.body.removeChild(a);
                 if(btn) btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-download w-4 h-4"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg> Download Invoice';
               } catch (error) {
                 console.error('Error downloading invoice:', error);
                 showNotification('Failed to download invoice', 'error');
                 const btn = document.getElementById('download-inv-btn');
                 if(btn) btn.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-download w-4 h-4"><path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4"/><polyline points="7 10 12 15 17 10"/><line x1="12" x2="12" y1="15" y2="3"/></svg> Download Invoice';
               }
             }}
             id="download-inv-btn"
             className="flex items-center gap-2 px-5 py-2.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-[4px] text-[12px] font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 transition-all shadow-sm active:scale-95"
          >
             <Download className="w-4 h-4" /> Download Invoice
          </button>
        </div>
      </div>

      {/* Cancellation Banner */}
      {(order.status === 'Cancelled' || order.status === 'Rejected') && (
        <div className="mb-6 p-5 bg-red-50 dark:bg-red-950/20 border border-red-200 dark:border-red-900/30 rounded-[4px] flex items-center gap-4 shadow-sm">
          <div className="w-12 h-12 rounded-xl bg-red-100 dark:bg-red-900/50 flex items-center justify-center text-red-600 dark:text-red-400 shrink-0">
            <XCircle className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-[13px] font-black text-red-700 dark:text-red-400 uppercase tracking-widest mb-0.5">Order Cancelled</h3>
            <p className="text-[11px] font-bold text-red-600/80 dark:text-red-500/80 uppercase tracking-widest">
              Reason: {order.cancel_reason || 'Cancelled by Admin/Customer.'}
            </p>
          </div>
        </div>
      )}

      {/* Main Grid Layout */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        
        {/* Left Column */}
        <div className="lg:col-span-8 flex flex-col gap-6">
          
          {/* Customer & Logistics */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[4px] p-6 shadow-sm">
            <div className="flex items-center gap-3 mb-4 pb-4 border-b border-slate-100 dark:border-slate-800">
               <UserCheck className="w-5 h-5 text-[#0a4a34] dark:text-emerald-500" />
               <h3 className="text-[16px] font-black text-slate-900 dark:text-white">Customer & Logistics</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 pt-2">
               <div>
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Customer Details</h4>
                  <p className="text-[14px] font-bold text-slate-900 dark:text-white">{order.customer_name || 'Guest User'}</p>
                  <p className="text-[12px] font-bold text-slate-500 mt-1">ID: {order.customer_id || 'CS-N/A'}</p>
               </div>
               <div>
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Shipping Address</h4>
                  <p className="text-[12px] font-bold text-slate-700 dark:text-slate-300 leading-relaxed">
                     {order.delivery_location || 'Address not provided'}
                  </p>
               </div>
               <div>
                  <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Contact Information</h4>
                  <div className="flex items-center gap-2 text-[12px] font-bold text-slate-700 dark:text-slate-300 mb-2">
                     <Phone className="w-3.5 h-3.5 text-slate-400" /> 
                     {order.customer_phone || '+91 N/A'}
                  </div>
                  <div className="flex items-center gap-2 text-[12px] font-bold text-slate-700 dark:text-slate-300">
                     <Mail className="w-3.5 h-3.5 text-slate-400" /> 
                     {order.customer_email || 'N/A'}
                  </div>
               </div>
            </div>
          </div>

          {/* Order Items Table */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[4px] shadow-sm overflow-hidden">
            <div className="flex items-center justify-between px-6 py-4 bg-[#f0f4f8] dark:bg-slate-800/50 border-b border-slate-200 dark:border-slate-800">
               <div className="flex items-center gap-3">
                  <Package className="w-5 h-5 text-[#0a4a34] dark:text-emerald-500" />
                  <h3 className="text-[16px] font-black text-slate-900 dark:text-white">Order Items</h3>
               </div>
               <span className="text-[12px] font-bold text-slate-500">{items.length} Items Total</span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left">
                <thead className="text-[11px] font-bold text-slate-500 uppercase border-b border-slate-200 dark:border-slate-800 bg-[#f8fafc] dark:bg-slate-800/30">
                  <tr>
                    <th className="px-6 py-3 font-bold">Item Name</th>
                    <th className="px-4 py-3 font-bold text-center">Qty Ord.</th>
                    <th className="px-4 py-3 font-bold text-center">Unit Price</th>
                    <th className="px-4 py-3 font-bold text-center">Adj. Qty</th>
                    <th className="px-6 py-3 font-bold text-right">Subtotal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {items.map(item => {
                    const effectiveQty = item.quantity - (item.damagedQuantity || 0);
                    const lineTotal = effectiveQty * item.price_at_order;
                    const originalTotal = item.quantity * item.price_at_order;
                    const productMatch = products.find(p => p.name === item.product_name || p.id === item.product_id);
                    return (
                      <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-all">
                        <td className="px-6 py-4 flex items-center gap-4">
                           {productMatch && productMatch.image_url ? (
                             <img src={fixImgUrl(productMatch.image_url)} alt={item.product_name} className="w-10 h-10 rounded-md object-cover border border-slate-100 shadow-sm" />
                           ) : (
                             <div className="w-10 h-10 rounded-md bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-400 border border-slate-100 shadow-sm">
                               <Package className="w-5 h-5" />
                             </div>
                           )}
                           <div>
                             <p className="text-[13px] font-black text-slate-900 dark:text-white tracking-tight">{item.product_name}</p>
                           </div>
                        </td>
                        <td className="px-4 py-4 text-[13px] font-bold text-slate-700 dark:text-slate-300 text-center">
                          {item.quantity} {item.unit}
                        </td>
                        <td className="px-4 py-4 text-[13px] font-bold text-slate-700 dark:text-slate-300 text-center tabular-nums">
                          ₹{item.price_at_order}
                        </td>
                        <td className="px-4 py-4 text-[13px] font-bold text-center cursor-pointer hover:bg-slate-50" onClick={() => handleReportDamage(item.id)}>
                          {(item.damagedQuantity || 0) > 0 ? (
                             <div className="flex flex-col items-center">
                               <span className="text-slate-400 line-through text-[11px] mb-0.5">{item.quantity} {item.unit}</span>
                               <span className="text-red-600 font-black">{effectiveQty} {item.unit}</span>
                             </div>
                          ) : (
                             <span className="text-slate-700">{effectiveQty} {item.unit}</span>
                          )}
                        </td>
                        <td className="px-6 py-4 text-[13px] text-right tabular-nums">
                          {item.damagedQuantity > 0 ? (
                             <div className="flex flex-col items-end">
                                <span className="font-bold text-slate-400 line-through text-[11px]">₹{originalTotal.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
                                <span className="font-black text-slate-900 dark:text-white">₹{lineTotal.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
                                <span className="font-bold text-red-500 text-[10px] mt-0.5">-₹{(item.damagedQuantity * item.price_at_order).toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
                             </div>
                          ) : (
                             <span className="font-black text-slate-900 dark:text-white">₹{lineTotal.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
                          )}
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>

          {/* Damage Reports */}
          {(() => {
             const hasDamagePhoto = !!order.damaged_products_media;
             const damagedItems = items.filter(i => (i.damagedQuantity || 0) > 0);
             if (damagedItems.length === 0 && !hasDamagePhoto) return null;
             
             return (
               <div className="bg-[#fffcfc] border border-red-200 dark:border-red-900/30 rounded-[4px] p-6 shadow-sm">
                 <div className="flex items-center gap-3 mb-4">
                    <AlertTriangle className="w-5 h-5 text-red-600" />
                    <h3 className="text-[16px] font-black text-red-700">Damage Reports (Adjustments)</h3>
                 </div>
                 {order.issue_remarks && (
                    <div className="mb-6 p-4 bg-red-50 border border-red-100 rounded-[4px]">
                       <h4 className="text-[10px] font-black text-red-800 uppercase tracking-widest mb-2">Driver Remarks</h4>
                       <p className="text-[13px] font-medium text-red-900">"{order.issue_remarks}"</p>
                    </div>
                 )}
                 <div className="flex flex-wrap gap-4">
                    {damagedItems.map(item => {
                       const productMatch = products.find(p => p.name === item.product_name || p.id === item.product_id);
                       return (
                         <div key={item.id} className="flex bg-white border border-slate-200 rounded-[4px] overflow-hidden min-w-[280px] flex-1 max-w-[320px]">
                            {productMatch && productMatch.image_url ? (
                              <img src={fixImgUrl(productMatch.image_url)} className="w-[100px] h-full object-cover border-r border-slate-100" alt="Damage" />
                            ) : (
                              <div className="w-[100px] h-full bg-slate-100 flex items-center justify-center border-r border-slate-100"><Package className="text-slate-300 w-8 h-8" /></div>
                            )}
                            <div className="p-4 flex-1">
                               <h4 className="text-[12px] font-black text-slate-900">{item.product_name}</h4>
                               <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-3">SKU: {productMatch?.sku || 'N/A'}</p>
                               <div className="flex items-center gap-3">
                                  <span className="text-[14px] font-black text-red-600">-{item.damagedQuantity} {item.unit}</span>
                                  <span className="px-2 py-1 bg-[#fbe7e7] text-red-700 text-[9px] font-black uppercase tracking-widest rounded-[4px]">Quality Issue</span>
                               </div>
                            </div>
                         </div>
                       );
                    })}
                 </div>
                 {hasDamagePhoto && (() => {
                    let media = [];
                    let debugInfo = "";
                    try {
                      if (Array.isArray(order.damaged_products_media)) {
                        media = order.damaged_products_media;
                        debugInfo = "parsed as array";
                      } else if (typeof order.damaged_products_media === 'string') {
                        let str = order.damaged_products_media.trim();
                        if (str.startsWith('[')) {
                           try {
                             media = JSON.parse(str);
                           } catch (e) {
                             str = str.replace(/'/g, '"');
                             media = JSON.parse(str);
                           }
                           debugInfo = "parsed as json string";
                        } else {
                          media = str.split(',').map(s => s.trim()).filter(s => s);
                          debugInfo = "parsed as comma string";
                        }
                      }
                    } catch(e) {
                      debugInfo = "error: " + e.message;
                      console.error("Error parsing damage media", e);
                    }

                    if (media.length === 0) {
                      return (
                         <div className="mt-6 border-t border-red-100 pt-4 text-[10px] text-red-500 font-bold">
                           [Debug] hasDamagePhoto is true, but media length is 0. Type: {typeof order.damaged_products_media}, Value: {JSON.stringify(order.damaged_products_media)}. Debug: {debugInfo}
                         </div>
                      );
                    }

                    return (
                      <div className="mt-6 border-t border-red-100 pt-4">
                        <h4 className="text-[10px] font-black text-red-800 uppercase tracking-widest mb-3 flex items-center gap-2">
                          <Camera className="w-3.5 h-3.5" /> Driver Damage Reports (Adjustments)
                        </h4>
                        <div className="flex flex-wrap gap-4">
                           {media.map((url, idx) => {
                             let cleanUrl = typeof url === 'string' ? url.trim() : '';
                             if (!cleanUrl) return null;
                             cleanUrl = fixImgUrl(cleanUrl);
                             let isVideo = cleanUrl.match(/\.(mp4|webm|ogg|mov)$/i);
                             return (
                               <a key={idx} href={cleanUrl} target="_blank" rel="noreferrer" className="block w-[140px] h-[140px] border border-red-200 rounded-[6px] overflow-hidden hover:opacity-90 transition-opacity bg-white shadow-sm hover:shadow-md relative">
                                 {isVideo ? (
                                   <>
                                     <video src={cleanUrl} className="w-full h-full object-cover" muted playsInline />
                                     <div className="absolute inset-0 flex items-center justify-center bg-black/20">
                                       <div className="w-8 h-8 rounded-full bg-white/80 flex items-center justify-center">
                                         <div className="w-0 h-0 border-t-4 border-t-transparent border-l-6 border-l-slate-800 border-b-4 border-b-transparent ml-1"></div>
                                       </div>
                                     </div>
                                   </>
                                 ) : (
                                   <img src={cleanUrl} alt={`Damage Proof ${idx+1}`} className="w-full h-full object-cover" />
                                 )}
                               </a>
                             );
                           })}
                        </div>
                      </div>
                     );
                 })()}

                 {/* Financial Summary moved inside table container */}
                 <div className="flex justify-end bg-slate-50/50 dark:bg-slate-800/20 p-6 border-t border-slate-200 dark:border-slate-800">
                    <div className="w-full max-w-[320px]">
                       <div className="space-y-3">
                          <div className="flex justify-between items-center text-[13px]">
                             <span className="font-bold text-slate-500">Subtotal</span>
                             <span className="font-black text-slate-700 tabular-nums">₹{(subtotal + adjustmentsTotal).toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
                          </div>
                          {adjustmentsTotal > 0 && (
                            <div className="flex justify-between items-center text-[13px]">
                               <span className="font-bold text-red-600">Adjustments (Damages)</span>
                               <span className="font-black text-red-600 tabular-nums">-₹{adjustmentsTotal.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
                            </div>
                          )}
                          {taxTotal > 0 && (
                            <div className="flex justify-between items-center text-[13px]">
                               <span className="font-bold text-slate-500">Tax (GST {taxSettings.default_tax_rate}%)</span>
                               <span className="font-black text-slate-700 tabular-nums">₹{taxTotal.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
                            </div>
                          )}
                          {order.delivery_fee && (
                            <div className="flex justify-between items-center text-[13px]">
                               <span className="font-bold text-slate-500">Delivery Fee</span>
                               <span className="font-black text-slate-700 tabular-nums">₹{order.delivery_fee.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
                            </div>
                          )}
                          {promoDiscount > 0 && (
                            <div className="flex justify-between items-center text-[13px]">
                               <span className="font-bold text-emerald-600">Promo Discount</span>
                               <span className="font-black text-emerald-600 tabular-nums">-₹{promoDiscount.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
                            </div>
                          )}
                       </div>
                       <div className="mt-4 pt-4 border-t border-slate-200 dark:border-slate-700 flex justify-between items-center">
                          <span className="text-[14px] font-black text-slate-900 dark:text-white">Final Total</span>
                          <span className="text-[18px] font-black text-[#0a4a34] dark:text-emerald-500 tabular-nums">₹{(grandTotal + (order.delivery_fee||0) - promoDiscount).toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
                       </div>
                    </div>
                 </div>
               </div>
             );
          })()}
        </div>

        {/* Right Column */}
        <div className="lg:col-span-4 flex flex-col gap-6">
          
          {/* Order Timeline */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[4px] p-6 shadow-sm">
             <h3 className="text-[16px] font-black text-slate-900 dark:text-white mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">Order Timeline</h3>
             <div className="relative pl-4 space-y-6">
                <div className="absolute left-[23px] top-4 bottom-4 w-px bg-slate-200 dark:bg-slate-700" />
                {(() => {
                  const standardStatuses = [
                    { id: 'ORDER_CREATED', label: 'Order Placed', note: 'Via Android Mobile App' },
                    { id: 'DRIVER_ASSIGNED', label: 'Driver Assigned', note: `Assigned to: ${order.driver_name || 'Admin Assigned'}` },
                    { id: 'OUT_FOR_DELIVERY', label: 'Out for Delivery', note: 'Driver started the delivery' },
                    { id: 'DRIVER_NEAR_CUSTOMER', label: 'Reached Location', note: `Driver reached customer location` },
                    { id: 'DELIVERED', label: 'Delivered', note: (order.status?.toLowerCase() === 'delivered' ? `Completed by: ${order.driver_name || 'Unassigned'}` : '') }
                  ];
                  
                  const history = order.timeline || [];
                  let currentIdx = -1;
                  standardStatuses.forEach((st, idx) => {
                     if (history.find(h => h.status === st.id)) currentIdx = Math.max(currentIdx, idx);
                  });

                  if (order.status?.toLowerCase() === 'delivered') currentIdx = 4;

                  const steps = standardStatuses.map((st, idx) => {
                     const match = history.find(h => h.status === st.id);
                     return {
                        label: st.label,
                        time: match ? new Date(match.created_at).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' }) : '',
                        note: st.note,
                        done: !!match || idx <= currentIdx,
                        isCancelled: false
                     };
                  });

                  if (order.status?.toLowerCase() === 'cancelled') {
                     steps.push({ label: 'Order Cancelled', time: order.date, note: order.cancel_reason, done: true, isCancelled: true });
                  }

                  return steps.map((step, i) => (
                    <div key={i} className="relative z-10 flex gap-4">
                       <div className="mt-1">
                          {step.isCancelled ? (
                            <XCircle className="w-5 h-5 text-red-500 bg-white dark:bg-slate-900 rounded-full" />
                          ) : step.done ? (
                            <CheckCircle2 className="w-5 h-5 text-[#1e8e3e] bg-white dark:bg-slate-900 rounded-full" />
                          ) : (
                            <Circle className="w-5 h-5 text-slate-300 bg-white dark:bg-slate-900 rounded-full" />
                          )}
                       </div>
                       <div>
                          <h4 className={`text-[14px] font-black ${step.isCancelled ? 'text-red-600' : step.done ? 'text-slate-900 dark:text-white' : 'text-slate-400'}`}>{step.label}</h4>
                          {step.time && <p className="text-[11px] font-bold text-slate-400 mt-0.5">{step.time}</p>}
                          {step.note && <p className="text-[11px] italic text-slate-500 mt-1">{step.note}</p>}
                       </div>
                    </div>
                  ));
                })()}
             </div>
          </div>

          {/* Delivery Proof */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-[4px] p-6 shadow-sm">
             <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100 dark:border-slate-800">
                <div className="flex items-center gap-2">
                   <ShieldCheck className="w-5 h-5 text-[#0a4a34] dark:text-emerald-500" />
                   <h3 className="text-[16px] font-black text-slate-900 dark:text-white">Delivery Proof</h3>
                </div>
             </div>
             
             <div className="mb-6">
                <h4 className="text-[10px] font-black text-slate-500 uppercase tracking-widest mb-3">Photo Proof</h4>
                <div 
                   className={`w-full aspect-[4/3] rounded-[4px] overflow-hidden bg-slate-100 dark:bg-slate-800 relative group border border-slate-200 ${order.status?.toLowerCase() === 'delivered' ? 'cursor-pointer' : ''}`}
                   onClick={() => order.status?.toLowerCase() === 'delivered' && setShowProofModal(true)}
                >
                  {order.status?.toLowerCase() === 'delivered' ? (
                     <img src={fixImgUrl(order.proof_of_delivery_url || order.proof_url) || "https://images.unsplash.com/photo-1617347454431-f49d7ff5c3b1?w=800&q=80"} alt="Proof" className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  ) : (
                     <div className="flex flex-col items-center justify-center h-full text-slate-300 dark:text-slate-600">
                        <Camera className="w-8 h-8 mb-2 opacity-50" />
                        <span className="text-[10px] font-bold uppercase tracking-widest opacity-50">Pending Delivery</span>
                     </div>
                  )}
                  {order.status?.toLowerCase() === 'delivered' && (
                     <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center">
                        <Maximize className="w-8 h-8 text-white" />
                     </div>
                  )}
                </div>
             </div>
          </div>

        </div>
      </div>

      {/* Proof Photo Lightbox Modal */}
      {showProofModal && (
        <div className="fixed inset-0 z-[2000] flex items-center justify-center bg-black/90 backdrop-blur-sm p-4 sm:p-8 animate-in fade-in duration-200">
          <div className="relative max-w-5xl w-full flex flex-col items-center">
            <button 
              onClick={() => setShowProofModal(false)}
              className="absolute -top-12 right-0 p-2 text-white/50 hover:text-white transition-colors bg-white/10 hover:bg-white/20 rounded-full"
            >
              <X className="w-6 h-6" />
            </button>
            <div className="w-full bg-slate-900 rounded-3xl overflow-hidden shadow-2xl border border-slate-800 flex items-center justify-center max-h-[80vh]">
              <img 
                src={fixImgUrl(order.proof_of_delivery_url || order.proof_url) || "https://images.unsplash.com/photo-1617347454431-f49d7ff5c3b1?w=800&q=80"} 
                alt="Delivery Proof Full" 
                className="w-full h-auto max-h-[80vh] object-contain"
              />
            </div>
            <p className="text-white/70 font-bold uppercase tracking-widest text-[10px] mt-6">
              Verified Delivery Photo • {order.id} • {order.date}
            </p>
          </div>
        </div>
      )}

      {/* Printable template customized popup */}
      <PrintInvoiceModal 
        isOpen={showPrintModal} 
        onClose={() => setShowPrintModal(false)} 
        orderId={order.order_id || order.id}
        orderData={order}
      />
    </div>
  );
};

const SummaryRow = ({ label, value }) => (
  <div className="flex justify-between items-center text-[14px] font-bold">
    <span className="text-slate-500 dark:text-slate-400 uppercase tracking-widest font-black text-[11px]">{label}</span>
    <span className="text-slate-900 dark:text-white tabular-nums tracking-tighter">₹{value.toLocaleString('en-IN', {minimumFractionDigits: 2})}</span>
  </div>
);

export default OrderDetails;
