import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Search,
  CheckCircle,
  AlertCircle,
  AlertTriangle,
  Lock,
  ChevronRight,
  MoreVertical,
  Filter,
  Package,
  Truck,
  XCircle,
  Clock,
  MapPin,
  User,
  Calendar,
  QrCode,
  ShoppingBag,
  TrendingUp,
  LayoutGrid,
  Download,
  ReceiptText,
  Plus,
  X,
  IndianRupee,
  Camera,
  Check,
  ChevronLeft
} from 'lucide-react';
import { io } from 'socket.io-client';
import ConfirmModal from '../components/ConfirmModal';
import CustomSelect from '../components/CustomSelect';

const Orders = () => {
  const navigate = useNavigate();
  const [searchTerm, setSearchTerm] = useState('');
  const [paymentFilter, setPaymentFilter] = useState('ALL');
  const [isFiltersOpen, setIsFiltersOpen] = useState(false);
  const [rejectConfirm, setRejectConfirm] = useState(null); // stores id of order to reject

  // Date-wise, month-wise, year-wise filters
  const [dateFilterType, setDateFilterType] = useState('ALL'); // 'ALL', 'TODAY', 'MONTH', 'YEAR', 'CUSTOM_DATE', 'CUSTOM_MONTH', 'CUSTOM_YEAR'
  const [customDate, setCustomDate] = useState(''); // 'YYYY-MM-DD'
  const [customMonth, setCustomMonth] = useState(''); // 'YYYY-MM'
  const [customYear, setCustomYear] = useState(''); // 'YYYY'
  const [isDateFilterOpen, setIsDateFilterOpen] = useState(false);
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [notification, setNotification] = useState(null);
  
  const clearAllFilters = () => {
    setDateFilterType('ALL');
    setCustomDate('');
    setCustomMonth('');
    setCustomYear('');
    setPaymentFilter('ALL');
    setSearchTerm('');
  };
  const [isAddSaleOpen, setIsAddSaleOpen] = useState(false);
  const [newSale, setNewSale] = useState({
    customer: '',
    amount: '',
    paymentStatus: 'Paid',
    paymentMethod: 'UPI',
    route: 'Central Delhi',
    driver: '',
    deliveryPhoto: ''
  });
  const [partners, setPartners] = useState([]);
  const [inventoryProducts, setInventoryProducts] = useState([]);
  const [selectedItems, setSelectedItems] = useState([]);
  const [showProductSuggestions, setShowProductSuggestions] = useState(false);
  const [productSearch, setProductSearch] = useState('');
  const [showCustomerSuggestions, setShowCustomerSuggestions] = useState(false);
  const [customerSearch, setCustomerSearch] = useState('');

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const handleGenerateInvoice = (e, order) => {
    e.stopPropagation();
    if (!order.invoiceGenerated) {
      setOrders(prev => prev.map(o => {
        if (o.id === order.id) {
          showNotification(`Invoice generated successfully for ${order.partner}!`);
          return { ...o, invoiceGenerated: true };
        }
        return o;
      }));
    }
    navigate(`/invoice/${String(order.id).replace('#', '')}`);
  };

  useEffect(() => {
    fetchOrders();
    fetchProducts();
    fetchPartners();

    const socket = io('http://localhost:5055');
    socket.on('order_updated', () => {
      fetchOrders();
    });
    socket.on('order_status_update', () => {
      fetchOrders();
    });

    return () => {
      socket.disconnect();
    };
  }, []);

  const fetchProducts = async () => {
    try {
      const res = await fetch('http://localhost:5055/api/inventory/products');
      if (res.ok) {
        const data = await res.json();
        setInventoryProducts(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Failed to fetch products:', err);
    }
  };

  const fetchPartners = async () => {
    try {
      const res = await fetch('http://localhost:5055/api/partners');
      if (res.ok) {
        const data = await res.json();
        setPartners(Array.isArray(data) ? data : []);
      }
    } catch (err) {
      console.error('Failed to fetch partners:', err);
    }
  };

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const res = await fetch('http://localhost:5055/api/orders');
      if (res.ok) {
        const data = await res.json();
        const mapped = data.map(o => {
          const paymentStatus = o.payment_status || (o.order_id.endsWith('30') || o.order_id.endsWith('8') ? 'Paid' : 'Credit');
          const paymentMethod = o.payment_method || (paymentStatus === 'Paid' ? (o.order_id.endsWith('30') ? 'UPI' : (o.order_id.endsWith('8') ? 'Card' : 'Cash')) : 'Credit');
          const isEditable = o.assigned_at == null;

          return {
            id: o.order_id,
            partner: o.customer_name,
            route: o.zone || o.delivery_location || 'Central Delhi',
            slot: o.delivery_slot || 'Morning (9AM-12PM)',
            amount: `₹${parseFloat(o.total_amount).toFixed(2)}`,
            rawAmount: parseFloat(o.total_amount),
            status: o.status || 'Ready for Dispatch',
            isEditable: isEditable,
            updatedAt: o.updated_at || o.created_at,
            time: new Date(o.created_at).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' }),
            driver: o.driver_name || null,
            paymentStatus,
            paymentMethod,
            points: o.loyalty_points || Math.round(parseFloat(o.total_amount) / 100),
            invoiceGenerated: o.order_id.endsWith('1') || o.order_id.endsWith('5') || false,
            created_at: o.created_at,
            settlementStatus: o.settlement_status || null
          };
        });
        setOrders(mapped);
      }
    } catch (err) {
      console.error('Failed to fetch orders:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleApprove = async (id) => {
    try {
      const res = await fetch(`http://localhost:5055/api/orders/${id}/status`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
        },
        body: JSON.stringify({ status: 'ORDER_ACCEPTED' })
      });
      if (res.ok) {
        await fetchOrders();
        showNotification('Order approved successfully!');
      } else {
        showNotification('Failed to approve order.', 'error');
      }
    } catch (err) {
      console.error(err);
      showNotification('Failed to approve order.', 'error');
    }
  };

  const handleReject = (id) => {
    setRejectConfirm(id);
  };

  const confirmReject = async () => {
    if (!rejectConfirm) return;
    try {
      const res = await fetch(`http://localhost:5055/api/orders/${rejectConfirm}/status`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
        },
        body: JSON.stringify({ status: 'CANCELLED' })
      });
      if (res.ok) {
        await fetchOrders();
        showNotification('Order rejected.');
      } else {
        showNotification('Failed to reject order.', 'error');
      }
    } catch (err) {
      console.error(err);
      showNotification('Failed to reject order.', 'error');
    } finally {
      setRejectConfirm(null);
    }
  };

  const handleAddSale = async (e) => {
    e.preventDefault();
    if (!newSale.customer || (!newSale.amount && selectedItems.length === 0)) return;

    try {
      const payload = {
        order_id: `FG-ORD-${Math.floor(Math.random() * 90000) + 10000}`,
        customer_name: newSale.customer,
        delivery_location: newSale.route || 'Central Delhi',
        total_amount: newSale.amount || 0,
        loyalty_points: Math.round(parseFloat(newSale.amount || 0) / 100),
        status: 'Delivered', // Auto delivered for manual sales
        delivery_slot: 'Morning (9AM-12PM)',
        zone: newSale.route,
        driver_name: newSale.driver || null,
        delivery_photo: newSale.deliveryPhoto || null,
        payment_status: newSale.paymentStatus,
        payment_method: newSale.paymentStatus === 'Paid' ? newSale.paymentMethod : 'Credit',
        items: selectedItems.map(i => ({
          product_id: i.sku, 
          name: i.name,
          quantity: i.qty,
          unit: i.unit,
          price: i.retail_price
        }))
      };

      const res = await fetch('http://localhost:5055/api/orders', {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setIsAddSaleOpen(false);
        showNotification('Manual sale added successfully!');
        setNewSale({ customer: '', amount: '', paymentStatus: 'Paid', paymentMethod: 'UPI', route: 'Central Delhi', driver: '', deliveryPhoto: '' });
        setSelectedItems([]);
        fetchOrders();
      } else {
        showNotification('Failed to add manual sale', 'error');
      }
    } catch (err) {
      console.error(err);
      showNotification('Error adding manual sale', 'error');
    }
  };

  // Date filter helper
  const applyDateFilter = (o) => {
    if (!o.created_at && dateFilterType !== 'ALL') return false;
    const orderDate = o.created_at ? new Date(o.created_at) : null;
    const now = new Date();
    if (dateFilterType === 'TODAY') {
      if (!orderDate) return false;
      return orderDate.toDateString() === now.toDateString();
    }
    if (dateFilterType === 'WEEK') {
      if (!orderDate) return false;
      const startOfWeek = new Date(now);
      startOfWeek.setDate(now.getDate() - now.getDay());
      return orderDate >= startOfWeek;
    }
    if (dateFilterType === 'MONTH') {
      if (!orderDate) return false;
      return orderDate.getFullYear() === now.getFullYear() && orderDate.getMonth() === now.getMonth();
    }
    if (dateFilterType === 'YEAR') {
      if (!orderDate) return false;
      return orderDate.getFullYear() === now.getFullYear();
    }
    if (dateFilterType === 'CUSTOM_DATE' && customDate) {
      if (!orderDate) return false;
      return orderDate.toISOString().slice(0, 10) === customDate;
    }
    if (dateFilterType === 'CUSTOM_MONTH' && customMonth) {
      if (!orderDate) return false;
      return orderDate.toISOString().slice(0, 7) === customMonth;
    }
    if (dateFilterType === 'CUSTOM_YEAR' && customYear) {
      if (!orderDate) return false;
      return orderDate.getFullYear().toString() === customYear;
    }
    return true; // ALL
  };

  // All orders with date filter applied (for stats)
  const dateFilteredOrders = orders.filter(o => applyDateFilter(o) && o.status?.toUpperCase() === 'DELIVERED');

  const filteredOrders = orders.filter(o => {
    if (o.status?.toUpperCase() !== 'DELIVERED') return false;
    if (!applyDateFilter(o)) return false;
    if (o.route === 'Direct_Invoice') return false;
    const matchesSearch = o.id.toLowerCase().includes(searchTerm.toLowerCase()) ||
      o.partner.toLowerCase().includes(searchTerm.toLowerCase());
    if (!matchesSearch) return false;

    if (paymentFilter === 'CASH') {
      return o.paymentStatus === 'Paid' && o.paymentMethod === 'Cash';
    }
    if (paymentFilter === 'UPI') {
      return o.paymentStatus === 'Paid' && o.paymentMethod === 'UPI';
    }
    if (paymentFilter === 'CARD') {
      return o.paymentStatus === 'Paid' && o.paymentMethod === 'Card';
    }
    if (paymentFilter === 'PENDING') {
      return o.paymentStatus === 'Credit';
    }
    return true;
  });

  // Calculate dynamic stats metrics
  const totalOrdersCount = dateFilteredOrders.length;
  const totalRevenue = dateFilteredOrders
    .filter(o => o.status?.toUpperCase() === 'DELIVERED' && o.paymentStatus === 'Paid')
    .reduce((sum, o) => sum + (o.rawAmount || 0), 0);
  
  const settledAmount = dateFilteredOrders
    .filter(o => o.status?.toUpperCase() === 'DELIVERED' && o.paymentStatus === 'Paid')
    .reduce((sum, o) => sum + (o.rawAmount || 0), 0);
  const creditDue = dateFilteredOrders
    .filter(o => o.status?.toUpperCase() === 'DELIVERED' && o.paymentStatus === 'Credit')
    .reduce((sum, o) => sum + (o.rawAmount || 0), 0);

  // Formatter helpers
  const formatLakhs = (val) => {
    if (val >= 100000) {
      return `₹${(val / 100000).toFixed(2)}L`;
    }
    return `₹${val.toLocaleString('en-IN')}`;
  };

  const getDateFilterLabel = () => {
    if (dateFilterType === 'ALL') return 'All Time';
    if (dateFilterType === 'TODAY') return 'Today';
    if (dateFilterType === 'MONTH') return 'This Month';
    if (dateFilterType === 'YEAR') return 'This Year';
    if (dateFilterType === 'CUSTOM_DATE') return customDate ? `Date: ${new Date(customDate).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}` : 'Select Date';
    if (dateFilterType === 'CUSTOM_MONTH') {
      if (!customMonth) return 'Select Month';
      const [y, m] = customMonth.split('-');
      const date = new Date(parseInt(y), parseInt(m) - 1, 1);
      return `Month: ${date.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })}`;
    }
    if (dateFilterType === 'CUSTOM_YEAR') return customYear ? `Year: ${customYear}` : 'Select Year';
    return 'Date Filter';
  };

  return (
    <>
      {notification && (
        <div className={`fixed top-12 left-1/2 -translate-x-1/2 z-[1000] px-8 py-4 rounded-2xl shadow-2xl animate-in slide-in-from-top-8 duration-300 flex items-center gap-3 font-black uppercase text-[10px] tracking-widest border backdrop-blur-md ${notification.type === 'error' ? 'bg-red-50/90 text-red-600 border-red-100' : 'bg-[#0a4a34]/90 text-white border-white/10'
          }`}>
          <ReceiptText className="w-4 h-4 text-emerald-400" />
          {notification.message}
        </div>
      )}

      {/* Manual Sale Modal */}
      {isAddSaleOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-md bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-6 border-b border-slate-50 dark:border-slate-800 flex items-center justify-between bg-gradient-to-r from-emerald-50/50 to-transparent dark:from-emerald-900/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#006e2f]/10 rounded-xl flex items-center justify-center">
                  <ShoppingBag className="w-5 h-5 text-[#006e2f]" />
                </div>
                <div>
                  <h3 className="text-base font-black text-slate-900 dark:text-white uppercase tracking-tighter">Add Manual Sale</h3>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Register Direct Transaction</p>
                </div>
              </div>
              <button
                onClick={() => setIsAddSaleOpen(false)}
                className="p-2 text-slate-400 hover:text-slate-600 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddSale} className="p-6 space-y-5">
              <div className="space-y-1.5 relative">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block ml-1">Customer / Partner Name</label>
                <div className="relative group z-40">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-600">
                    <User className="w-4 h-4" />
                  </div>
                  <input
                    className="w-full pl-11 pr-4 py-3 bg-slate-50 dark:bg-slate-950 border-none rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-[#006e2f]/20 transition-all text-slate-700 dark:text-white placeholder:text-slate-300"
                    value={customerSearch}
                    onChange={(e) => {
                      setCustomerSearch(e.target.value);
                      setNewSale({ ...newSale, customer: e.target.value });
                      setShowCustomerSuggestions(true);
                    }}
                    onFocus={() => setShowCustomerSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowCustomerSuggestions(false), 200)}
                    placeholder="Search active partners..."
                    required
                  />
                </div>
                {showCustomerSuggestions && (
                  <div className="absolute z-50 w-full mt-1 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl shadow-xl max-h-48 overflow-y-auto no-scrollbar top-full left-0 right-0">
                    {partners.filter(p => p.status === 'active' && (p.shop_name?.toLowerCase().includes(customerSearch.toLowerCase()) || p.name.toLowerCase().includes(customerSearch.toLowerCase()))).map((p) => (
                      <div
                        key={p.id}
                        className="px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer border-b border-slate-50 dark:border-slate-800/50 last:border-0"
                        onMouseDown={(e) => {
                          e.preventDefault();
                          setCustomerSearch(p.shop_name || p.name);
                          setNewSale({ ...newSale, customer: p.name });
                          setTimeout(() => setShowCustomerSuggestions(false), 50);
                        }}
                      >
                        <span className="text-sm font-bold text-slate-700 dark:text-white">{p.shop_name || p.name}</span>
                        <div className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">{p.name} • {p.location}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Product Selection */}
              <div className="space-y-1.5 relative">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block ml-1">Select Products (Optional)</label>
                <div className="relative group z-30">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-600">
                    <Package className="w-4 h-4" />
                  </div>
                  <input
                    className="w-full pl-11 pr-4 py-3 bg-slate-50 dark:bg-slate-950 border-none rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-[#006e2f]/20 transition-all text-slate-700 dark:text-white placeholder:text-slate-300"
                    value={productSearch}
                    onChange={(e) => {
                      setProductSearch(e.target.value);
                      setShowProductSuggestions(true);
                    }}
                    onFocus={() => setShowProductSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowProductSuggestions(false), 200)}
                    placeholder="Search inventory to add items..."
                  />
                </div>
                {showProductSuggestions && (
                  <div className="absolute z-40 w-full mt-1 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl shadow-xl max-h-48 overflow-y-auto no-scrollbar top-full left-0 right-0">
                    {inventoryProducts.filter(p => p.name.toLowerCase().includes(productSearch.toLowerCase())).map((product, idx) => (
                      <div
                        key={idx}
                        className="px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer border-b border-slate-50 dark:border-slate-800/50 last:border-0"
                        onMouseDown={(e) => {
                          e.preventDefault(); // Prevents input from losing focus
                          const existing = selectedItems.find(item => item.sku === product.sku);
                          let qtyToAdd = 10;
                          if (existing) {
                            qtyToAdd = 1; // Increment by 1 if already in cart
                            setSelectedItems(selectedItems.map(item => item.sku === product.sku ? { ...item, qty: parseFloat(item.qty || 0) + 1 } : item));
                          } else {
                            setSelectedItems([...selectedItems, { ...product, qty: 10 }]);
                          }
                          setProductSearch('');
                          setTimeout(() => setShowProductSuggestions(false), 50);
                          setNewSale(prev => ({ ...prev, amount: Math.max(0, parseFloat(prev.amount || 0) + (qtyToAdd * parseFloat(product.retail_price || 0))).toFixed(2) }));
                        }}
                      >
                        <span className="text-sm font-bold text-slate-700 dark:text-white">{product.name}</span>
                        <div className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">{product.category} • ₹{product.retail_price} / {product.unit}</div>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Selected Items List */}
              {selectedItems.length > 0 && (
                <div className="space-y-2 max-h-32 overflow-y-auto no-scrollbar border border-slate-100 dark:border-slate-800 rounded-xl p-2 bg-slate-50/50 dark:bg-slate-900/50 z-20">
                  {selectedItems.map((item, idx) => (
                    <div key={idx} className="flex items-center justify-between p-2 bg-white dark:bg-slate-950 rounded-lg shadow-sm border border-slate-100 dark:border-slate-800">
                      <div className="flex flex-col">
                        <span className="text-xs font-bold text-slate-800 dark:text-white truncate max-w-[150px]">{item.name}</span>
                        <span className="text-[9px] text-slate-400 uppercase tracking-widest">₹{item.retail_price} x {item.qty}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            const currentQty = parseFloat(item.qty || 0);
                            const newQty = Math.max(0, currentQty - 1);
                            const diff = newQty - currentQty;
                            if (newQty > 0) {
                              setSelectedItems(selectedItems.map(i => i.sku === item.sku ? { ...i, qty: newQty } : i));
                            } else {
                              setSelectedItems(selectedItems.filter(i => i.sku !== item.sku));
                            }
                            setNewSale(prev => ({ ...prev, amount: Math.max(0, (parseFloat(prev.amount || 0) + diff * (item.retail_price || 0))).toFixed(2) }));
                          }}
                          className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400 hover:bg-slate-200"
                        >
                          -
                        </button>
                        <input
                          type="text"
                          value={item.qty}
                          onChange={(e) => {
                            const val = e.target.value;
                            if (val === '' || /^\d*\.?\d*$/.test(val)) {
                              const oldQty = parseFloat(item.qty || 0);
                              const newQty = val === '' || val === '.' ? 0 : parseFloat(val);
                              const diff = newQty - oldQty;
                              setSelectedItems(selectedItems.map(i => i.sku === item.sku ? { ...i, qty: val } : i));
                              setNewSale(prev => ({ ...prev, amount: Math.max(0, (parseFloat(prev.amount || 0) + diff * (item.retail_price || 0))).toFixed(2) }));
                            }
                          }}
                          onBlur={(e) => {
                            const val = parseFloat(e.target.value || 0);
                            if (isNaN(val) || val <= 0) {
                              setSelectedItems(selectedItems.filter(i => i.sku !== item.sku));
                            } else {
                              setSelectedItems(selectedItems.map(i => i.sku === item.sku ? { ...i, qty: val } : i));
                            }
                          }}
                          className="w-12 text-center text-xs font-bold bg-transparent border-none focus:ring-0 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => {
                            const currentQty = parseFloat(item.qty || 0);
                            const newQty = currentQty + 1;
                            const diff = newQty - currentQty;
                            setSelectedItems(selectedItems.map(i => i.sku === item.sku ? { ...i, qty: newQty } : i));
                            setNewSale(prev => ({ ...prev, amount: Math.max(0, (parseFloat(prev.amount || 0) + diff * (item.retail_price || 0))).toFixed(2) }));
                          }}
                          className="w-6 h-6 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center text-slate-600 dark:text-slate-400 hover:bg-slate-200"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              <div className="space-y-1.5">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block ml-1">Total Amount (₹)</label>
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-600">
                    <IndianRupee className="w-4 h-4" />
                  </div>
                  <input
                    type="number"
                    step="any"
                    className="w-full pl-11 pr-4 py-3 bg-slate-50 dark:bg-slate-950 border-none rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-[#006e2f]/20 transition-all text-slate-700 dark:text-white placeholder:text-slate-300"
                    value={newSale.amount}
                    onChange={(e) => setNewSale({ ...newSale, amount: e.target.value })}
                    placeholder="e.g. 1500"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block ml-1 mb-1.5">Payment Status</label>
                  <CustomSelect
                    value={newSale.paymentStatus}
                    onChange={(val) => setNewSale({ ...newSale, paymentStatus: val })}
                    options={[
                      { value: "Paid", label: "Paid" },
                      { value: "Credit", label: "Credit (Due)" }
                    ]}
                  />
                </div>

                {newSale.paymentStatus === 'Paid' && (
                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block ml-1 mb-1.5">Payment Method</label>
                    <CustomSelect
                      value={newSale.paymentMethod}
                      onChange={(val) => setNewSale({ ...newSale, paymentMethod: val })}
                      options={[
                        { value: "UPI", label: "UPI" },
                        { value: "Cash", label: "Cash" },
                        { value: "Card", label: "Card" }
                      ]}
                    />
                  </div>
                )}
              </div>

              <div className="space-y-1.5">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block ml-1">Route / Zone</label>
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <input
                    className="w-full pl-11 pr-4 py-3 bg-slate-50 dark:bg-slate-950 border-none rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-slate-200 transition-all text-slate-700 dark:text-white placeholder:text-slate-300"
                    value={newSale.route}
                    onChange={(e) => setNewSale({ ...newSale, route: e.target.value })}
                    placeholder="e.g. South Zone"
                    required
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block ml-1">Driver Name</label>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                      <User className="w-4 h-4" />
                    </div>
                    <input
                      className="w-full pl-11 pr-4 py-3 bg-slate-50 dark:bg-slate-950 border-none rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-slate-200 transition-all text-slate-700 dark:text-white placeholder:text-slate-300"
                      value={newSale.driver}
                      onChange={(e) => setNewSale({ ...newSale, driver: e.target.value })}
                      placeholder="Driver Name"
                    />
                  </div>
                </div>
                <div className="space-y-1.5">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block ml-1">Delivery Photo URL</label>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400">
                      <Camera className="w-4 h-4" />
                    </div>
                    <input
                      className="w-full pl-11 pr-4 py-3 bg-slate-50 dark:bg-slate-950 border-none rounded-xl text-sm font-bold outline-none focus:ring-2 focus:ring-slate-200 transition-all text-slate-700 dark:text-white placeholder:text-slate-300"
                      value={newSale.deliveryPhoto}
                      onChange={(e) => setNewSale({ ...newSale, deliveryPhoto: e.target.value })}
                      placeholder="Photo URL"
                    />
                  </div>
                </div>
              </div>

              <button
                type="submit"
                className="w-full mt-4 py-4 bg-[#0a4a34] text-white rounded-2xl text-[10px] font-black uppercase tracking-[0.2em] shadow-xl hover:shadow-2xl hover:bg-[#006e2f] hover:-translate-y-1 transition-all flex items-center justify-center gap-3"
              >
                <CheckCircle className="w-5 h-5" />
                Record Sale
              </button>
            </form>
          </div>
        </div>
      )}

      {/* ERP Command Header */}
      <div className="flex flex-col xl:flex-row gap-8 mb-6">
        <div className="flex-1">
          <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tighter mb-2">Delivery History</h2>
          <p className="text-slate-400 text-sm font-bold tracking-widest">Enterprise Transaction Management & Order Lifecycle Controls</p>
        </div>

        <div className="flex items-center gap-3 bg-white dark:bg-slate-900 p-2 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm">
          <div className="flex items-center gap-2 px-4 py-2 bg-slate-50 dark:bg-slate-800 rounded-xl border border-slate-100 dark:border-slate-700">
            <Search className="w-4 h-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search Orders..."
              className="bg-transparent border-none text-[10px] font-black uppercase tracking-widest text-slate-600 focus:ring-0 w-32"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
            />
          </div>
          <div className="h-10 w-px bg-slate-100 dark:bg-slate-800" />
          <button
            onClick={() => setIsAddSaleOpen(true)}
            className="flex items-center gap-2 bg-[#006e2f] hover:bg-[#0a4a34] text-white px-4 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-md shadow-emerald-900/20"
          >
            <Plus className="w-4 h-4" /> Add Sale
          </button>
        </div>
      </div>

      {/* Summary Stats Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6 mb-8">
        <StatBox label="Total Orders" value={totalOrdersCount.toLocaleString('en-IN')} trend="+12.5%" icon={ShoppingBag} />
        <StatBox label="Active Revenue" value={formatLakhs(totalRevenue)} trend="+8.2%" icon={TrendingUp} />
        <StatBox label="Settled Amount" value={formatLakhs(settledAmount)} sub="Paid" icon={CheckCircle} />
        <StatBox label="Credit Due" value={formatLakhs(creditDue)} sub="Outstanding" icon={AlertCircle} alert />
      </div>

      {/* Main Layout Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-5 gap-6 items-start">
        
        {/* Left Sidebar Filters (Flipkart/Myntra style) */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm p-4 sticky top-24">
          <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3 mb-4">
            <div className="flex items-center gap-2">
              <Filter className="w-4 h-4 text-emerald-600" />
              <h3 className="font-black text-slate-900 dark:text-white uppercase tracking-widest text-sm">Filters</h3>
            </div>
            <button 
              onClick={clearAllFilters}
              className="text-[10px] text-emerald-600 font-black uppercase tracking-widest hover:text-emerald-700 transition-colors"
            >
              Clear All
            </button>
          </div>

          {/* Duration Filter */}
          <div className="mb-5">
            <h4 className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2">Duration</h4>
            <div className="space-y-1.5">
              {[
                { key: 'ALL', label: 'View All Time' },
                { key: 'TODAY', label: 'Today' },
                { key: 'WEEK', label: 'This Week' },
                { key: 'MONTH', label: 'This Month' },
                { key: 'YEAR', label: 'This Year' },
              ].map(f => (
                <label key={f.key} onClick={() => setDateFilterType(f.key)} className="flex items-center gap-2.5 cursor-pointer group">
                  <div className={`w-3.5 h-3.5 rounded-full border-2 flex items-center justify-center transition-colors ${dateFilterType === f.key ? 'border-emerald-500 bg-emerald-50' : 'border-slate-300 dark:border-slate-700 group-hover:border-emerald-300'}`}>
                    {dateFilterType === f.key && <div className="w-1.5 h-1.5 rounded-full bg-emerald-500" />}
                  </div>
                  <span className={`text-xs font-bold transition-colors ${dateFilterType === f.key ? 'text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-slate-300'}`}>
                    {f.label}
                  </span>
                </label>
              ))}
            </div>

            <div className="mt-3 pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2.5">
              <p className="text-[9px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest">Custom Presets</p>
              <input
                type="date"
                value={customDate}
                onChange={(e) => {
                  setCustomDate(e.target.value);
                  setDateFilterType('CUSTOM_DATE');
                }}
                className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-[10px] font-bold text-slate-700 dark:text-white outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
              />
              <input
                type="month"
                value={customMonth}
                onChange={(e) => {
                  setCustomMonth(e.target.value);
                  setDateFilterType('CUSTOM_MONTH');
                }}
                className="w-full px-2.5 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-800 rounded-xl text-[10px] font-bold text-slate-700 dark:text-white outline-none focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 transition-all"
              />
            </div>
          </div>

          {/* Payment Status Filter */}
          <div>
            <h4 className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-widest mb-2">Payment Status</h4>
            <div className="space-y-1.5">
              {[
                { key: 'ALL', label: 'All Payments' },
                { key: 'CASH', label: 'Paid by Cash' },
                { key: 'UPI', label: 'Paid by UPI' },
                { key: 'CARD', label: 'Paid by Card' },
                { key: 'PENDING', label: 'Pending (Credit)' }
              ].map(f => (
                <label key={f.key} onClick={() => setPaymentFilter(f.key)} className="flex items-center gap-2.5 cursor-pointer group">
                  <div className={`w-3.5 h-3.5 rounded border-2 flex items-center justify-center transition-colors ${paymentFilter === f.key ? 'border-emerald-500 bg-emerald-500' : 'border-slate-300 dark:border-slate-700 group-hover:border-emerald-300'}`}>
                    {paymentFilter === f.key && <Check className="w-2.5 h-2.5 text-white" />}
                  </div>
                  <span className={`text-xs font-bold transition-colors ${paymentFilter === f.key ? 'text-slate-900 dark:text-white' : 'text-slate-600 dark:text-slate-400 group-hover:text-slate-900 dark:group-hover:text-slate-300'}`}>
                    {f.label}
                  </span>
                </label>
              ))}
            </div>
          </div>
        </div>

        {/* Order Table Area */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left">
            <thead className="bg-slate-50/50">
              <tr>
                <th className="px-4 py-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.12em] whitespace-nowrap">Order Info</th>
                <th className="px-4 py-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.12em] whitespace-nowrap">Status & Updates</th>
                <th className="px-4 py-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.12em] whitespace-nowrap">Logistics</th>
                <th className="px-4 py-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.12em] whitespace-nowrap">Amount</th>
                <th className="px-4 py-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.12em] whitespace-nowrap">Payment</th>
                <th className="px-4 py-4 text-[10px] font-black text-slate-400 uppercase tracking-[0.12em] text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
              {loading ? (
                <tr>
                  <td colSpan="6" className="px-8 py-16 text-center text-slate-400 text-sm font-medium">
                    <div className="flex flex-col items-center justify-center gap-3">
                      <div className="w-8 h-8 rounded-full border-4 border-emerald-500 border-t-transparent animate-spin" />
                      <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Retrieving Transaction Ledger...</span>
                    </div>
                  </td>
                </tr>
              ) : filteredOrders.length === 0 ? (
                <tr>
                  <td colSpan="6" className="px-8 py-12 text-center text-slate-400 text-sm font-medium">No orders found.</td>
                </tr>
              ) : filteredOrders.map((order) => (
                <tr
                  key={order.id}
                  className="hover:bg-slate-50/50 dark:hover:bg-slate-800/20 transition-all group cursor-pointer"
                  onClick={() => navigate(`/orders/${String(order.id).replace('#', '')}`)}
                >
                  <td className="px-4 py-5">
                    <div className="flex flex-col">
                      <span className="font-black text-slate-900 dark:text-white text-sm tracking-tight whitespace-nowrap">{order.id}</span>
                      <span className="text-[10px] text-slate-400 font-bold flex items-center gap-1 mt-0.5 uppercase tracking-widest whitespace-nowrap">
                        <Clock className="w-3 h-3" /> {order.time}
                      </span>
                      <div className="mt-2 text-xs font-bold text-slate-600 dark:text-slate-400 whitespace-nowrap">{order.partner}</div>
                    </div>
                  </td>
                  <td className="px-4 py-5">
                    <div className="flex flex-col gap-1.5">
                      <div className="flex items-center gap-2">
                        {order.status === 'Logistics Pending' || order.status === 'Approved' ? (
                          <span className="px-2 py-0.5 bg-amber-100 text-amber-700 dark:bg-amber-900/30 dark:text-amber-400 text-[10px] font-black rounded-lg uppercase tracking-widest border border-amber-200 dark:border-amber-800">Editable</span>
                        ) : (
                          <span className="px-2 py-0.5 bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400 text-[10px] font-black rounded-lg uppercase tracking-widest border border-slate-200 dark:border-slate-700">Locked</span>
                        )}
                        <span className="text-xs font-bold text-slate-900 dark:text-white">{order.status}</span>
                      </div>
                      <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Updated: {new Date(order.updatedAt).toLocaleTimeString('en-US', { hour: '2-digit', minute: '2-digit' })}</span>
                    </div>
                  </td>
                  <td className="px-4 py-5">
                    <div className="flex flex-col gap-1.5">

                      {order.driver ? (
                        <div className="flex items-center gap-1.5 text-[10px] text-[#0a4a34] dark:text-emerald-400 font-black uppercase tracking-widest whitespace-nowrap">
                          <User className="w-3 h-3" /> {order.driver}
                        </div>
                      ) : (
                        <div className="text-[9px] text-slate-300 dark:text-slate-700 font-black uppercase tracking-widest whitespace-nowrap">Unassigned</div>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-5">
                    <div className="font-black text-slate-900 dark:text-white text-sm tracking-tight whitespace-nowrap">{order.amount}</div>
                  </td>
                  <td className="px-4 py-5">
                    {order.paymentStatus === 'Credit' ? (
                      <div className="flex flex-col">
                        <span className="text-[11px] font-black text-red-500 uppercase tracking-widest">Pending</span>
                        <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-0.5">Credit Due: {order.amount}</span>
                      </div>
                    ) : (
                      <div className="flex flex-col">
                        <span className="text-[11px] font-black text-emerald-600 dark:text-emerald-400 uppercase tracking-widest">Paid via {order.paymentMethod}</span>
                        {order.paymentMethod === 'Cash' && order.settlementStatus !== 'Settled' ? (
                          <span className="text-[10px] font-bold text-amber-500 uppercase tracking-widest mt-0.5">Not Settled By Driver</span>
                        ) : (
                          <span className="text-[10px] font-bold text-slate-500 uppercase tracking-widest mt-0.5">Fully Settled</span>
                        )}
                      </div>
                    )}
                  </td>
                  <td className="px-4 py-5 text-right" onClick={(e) => e.stopPropagation()}>
                    {order.paymentStatus === 'Credit' ? (
                      <div className="flex items-center justify-end gap-3">
                        <button
                          onClick={() => alert(`QR Code sent to ${order.partner} for amount ${order.amount}`)}
                          className="px-4 py-2 bg-slate-900 dark:bg-slate-800 text-white text-[10px] font-black rounded-xl hover:bg-slate-800 dark:hover:bg-slate-700 shadow-lg transition-all active:scale-95 uppercase tracking-widest flex items-center gap-2"
                        >
                          <QrCode className="w-3.5 h-3.5" />
                          Send QR
                        </button>
                        <button
                          onClick={() => navigate(`/orders/${String(order.id).replace('#', '')}`)}
                          className="p-2 text-slate-300 hover:text-slate-600 transition-colors bg-slate-50 dark:bg-slate-800 rounded-xl flex items-center gap-2 px-3"
                        >
                          <span className="text-[9px] font-black uppercase tracking-widest">Details</span>
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    ) : (
                      <div className="flex items-center justify-end gap-3">
                        {order.invoiceGenerated ? (
                          <button
                            onClick={(e) => handleGenerateInvoice(e, order)}
                            className="inline-flex items-center gap-2 px-3 py-2 bg-blue-50 text-blue-600 dark:bg-blue-900/30 dark:text-blue-400 rounded-xl border border-blue-100 dark:border-blue-900/50 hover:bg-blue-100 hover:scale-105 transition-all"
                            title="View Generated Invoice"
                          >
                            <span className="w-1.5 h-1.5 rounded-full bg-blue-500 animate-pulse" />
                            <span className="text-[9px] font-black uppercase tracking-widest">Invoice</span>
                            <ReceiptText className="w-3 h-3 ml-1" />
                          </button>
                        ) : (
                          <button
                            onClick={(e) => handleGenerateInvoice(e, order)}
                            className="inline-flex items-center gap-2 px-3 py-2 bg-slate-50 text-slate-400 dark:bg-slate-800 rounded-xl border border-slate-200 dark:border-slate-700 hover:text-[#0a4a34] hover:bg-emerald-50 hover:border-emerald-200 transition-all active:scale-95"
                            title="Generate Invoice"
                          >
                            <span className="text-[9px] font-black uppercase tracking-widest">Invoice</span>
                            <ReceiptText className="w-3 h-3 ml-1" />
                          </button>
                        )}
                        <button
                          onClick={() => navigate(`/orders/${String(order.id).replace('#', '')}`)}
                          className="p-2 text-slate-300 hover:text-slate-600 transition-colors bg-slate-50 dark:bg-slate-800 rounded-xl flex items-center gap-2 px-3"
                        >
                          <span className="text-[9px] font-black uppercase tracking-widest">Details</span>
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
      </div>
      <ConfirmModal
        isOpen={!!rejectConfirm}
        onClose={() => setRejectConfirm(null)}
        onConfirm={confirmReject}
        title="Reject Order"
        message="Are you sure you want to reject this order? This will cancel the procurement process for this transaction."
        confirmText="Confirm Rejection"
      />

    </>
  );
};

const StatBox = ({ label, value, trend, sub, icon: Icon, alert }) => (
  <div className="bg-white dark:bg-slate-900 p-6 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm hover:shadow-xl transition-all duration-500 group relative overflow-hidden">
    <div className="relative z-10">
      <div className="flex justify-between items-start mb-4">
        <div className={`w-12 h-12 rounded-xl flex items-center justify-center transition-all duration-500 group-hover:scale-110 group-hover:rotate-6 ${alert ? 'bg-red-50 text-red-600' : 'bg-slate-50 dark:bg-slate-800 text-[#0a4a34] dark:text-green-400'
          }`}>
          {Icon && <Icon className="w-6 h-6" />}
        </div>
        {trend && (
          <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider ${trend.startsWith('+') ? 'bg-green-50 text-green-600' : 'bg-red-50 text-red-600'
            }`}>
            <TrendingUp className={`w-3 h-3 ${trend.startsWith('+') ? '' : 'rotate-180'}`} />
            {trend}
          </div>
        )}
      </div>

      <div>
        <p className="text-[10px] font-black text-slate-400 dark:text-slate-500 uppercase tracking-[0.2em] mb-1">{label}</p>
        <div className="flex items-baseline gap-2">
          <h3 className="text-3xl font-black text-slate-900 dark:text-white tracking-tighter tabular-nums">{value}</h3>
          {sub && <span className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{sub}</span>}
        </div>
      </div>
    </div>

    <div className={`absolute -right-4 -bottom-4 w-24 h-24 rounded-full blur-3xl opacity-0 group-hover:opacity-20 transition-opacity duration-700 ${alert ? 'bg-red-500' : 'bg-[#0a4a34]'
      }`} />
  </div>
);

export default Orders;
