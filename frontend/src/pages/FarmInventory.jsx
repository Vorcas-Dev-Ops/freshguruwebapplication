import React, { useState, useEffect } from 'react';
import { createPortal } from 'react-dom';
import ConfirmModal from '../components/ConfirmModal';
import {
  Tractor,
  PackagePlus,
  History,
  TrendingUp,
  MapPin,
  Calendar,
  IndianRupee,
  ChevronDown,
  CheckCircle2,
  Scale,
  Leaf,
  Layers,
  ArrowUpRight,
  AlertCircle,
  Truck,


  X,
  Plus,
  Send,
  Search,
  Percent,
  Trash2,
  Sparkles,
  Upload
} from 'lucide-react';

const FarmInventory = () => {
  const [ledger, setLedger] = useState([]);
  const [loading, setLoading] = useState(false);
  const [notification, setNotification] = useState(null);
  const [syncingId, setSyncingId] = useState(null);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [pushDirectly, setPushDirectly] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('ALL');
  const [showFilterCategoryDropdown, setShowFilterCategoryDropdown] = useState(false);
  const [isAddingCategory, setIsAddingCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState('');
  const [existingProducts, setExistingProducts] = useState([]);
  const [showProductSuggestions, setShowProductSuggestions] = useState(false);
  const [showCategoryDropdown, setShowCategoryDropdown] = useState(false);
  const [showUnitDropdown, setShowUnitDropdown] = useState(false);

  // Modal states for delete confirmation
  const [showDeleteModal, setShowDeleteModal] = useState(false);
  const [itemToDelete, setItemToDelete] = useState(null);

  // Fetch ledger from backend
  const fetchLedger = async () => {
    try {
      const token = localStorage.getItem('admin_token');
      const response = await fetch('http://localhost:5055/api/farm-inventory', {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok) {
        const data = await response.json();
        const mappedData = data.map(item => ({
          id: item.id,
          date: item.date,
          name: item.name,
          category: item.category,
          source: item.source,
          qty: Number(item.qty),
          pushQty: Number(item.push_qty),
          unit: item.unit,
          purchase: Number(item.purchase_rate),
          sale: Number(item.target_price),
          status: item.status,
          imageUrl: item.image_url
        }));
        setLedger(mappedData);
      } else {
        setLedger([]);
      }
    } catch (err) {
      console.error(err);
      setLedger([]);
    }
  };

  useEffect(() => {
    fetchLedger();
  }, []);

  const [formData, setFormData] = useState({
    name: '',
    category: 'Vegetables',
    source: '',
    date: new Date().toISOString().split('T')[0],
    qty: '',
    unit: 'kg',
    purchaseRate: '',
    targetPrice: '',
    image: '',
    minQty: '1',
    sku: ''
  });

  const [categories, setCategories] = useState([]);
  const [selectedLedgerItem, setSelectedLedgerItem] = useState(null);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [newCategoryModalName, setNewCategoryModalName] = useState('');
  const [newCategoryModalImage, setNewCategoryModalImage] = useState(null);
  const units = ['kg', 'Crate', 'Box', 'Packet', 'Unit', 'Ton'];

  // Lock body scroll when modals are open
  useEffect(() => {
    if (isModalOpen || selectedLedgerItem || showCategoryModal || showDeleteModal) {
      document.body.style.overflow = 'hidden';
    } else {
      document.body.style.overflow = 'unset';
    }
    return () => { document.body.style.overflow = 'unset'; };
  }, [isModalOpen, selectedLedgerItem, showCategoryModal, showDeleteModal]);

  useEffect(() => {
    const fetchCategories = async () => {
      try {
        const response = await fetch('http://localhost:5055/api/categories');
        if (response.ok) {
          const data = await response.json();
          const normalized = data.map(c => typeof c === 'string' ? c : c.name);
          setCategories(Array.from(new Set(normalized)));
        } else {
          setCategories([]);
        }
      } catch (err) { console.error(err); }
    };
    fetchCategories();
  }, []);

  const handleAddCategoryModal = async (e) => {
    e.preventDefault();
    if (!newCategoryModalName.trim()) return;
    const token = localStorage.getItem('admin_token');
    try {
      let imageUrl = null;
      if (newCategoryModalImage) {
        const formData = new FormData();
        formData.append('image', newCategoryModalImage);
        const uploadRes = await fetch(`http://localhost:5055/api/upload/category`, { method: 'POST', body: formData });
        if (uploadRes.ok) {
          const data = await uploadRes.json();
          imageUrl = data.url;
        }
      }

      const response = await fetch(`http://localhost:5055/api/categories`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ name: newCategoryModalName.trim(), image_url: imageUrl })
      });
      if (response.ok) {
        showNotification('Category added successfully');
        setCategories(prev => Array.from(new Set([...prev, newCategoryModalName.trim()])));
        setNewCategoryModalName('');
        setNewCategoryModalImage(null);
        setShowCategoryModal(false);
      } else {
        const errorData = await response.json();
        showNotification(errorData.message || 'Failed to add category', 'error');
      }
    } catch (err) {
      console.error(err);
      showNotification('Network error. Please try again.', 'error');
    }
  };

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const fileToBase64 = (file) => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onload = () => resolve(reader.result);
      reader.onerror = error => reject(error);
    });
  };

  const handleAddToLedger = async (e) => {
    e.preventDefault();
    if (!formData.name || !formData.qty || !formData.purchaseRate || !formData.targetPrice) return;

    setLoading(true);
    const token = localStorage.getItem('admin_token');

    let imageBase64 = '';
    if (formData.image && formData.image instanceof File) {
      try {
        imageBase64 = await fileToBase64(formData.image);
      } catch (err) {
        console.error('Error converting image:', err);
      }
    } else if (typeof formData.image === 'string') {
      imageBase64 = formData.image;
    }

    const payload = {
      name: formData.name,
      category: formData.category,
      source: formData.source || 'Direct Farm',
      date: formData.date,
      qty: parseFloat(formData.qty),
      unit: formData.unit,
      purchaseRate: parseFloat(formData.purchaseRate),
      targetPrice: parseFloat(formData.targetPrice),
      image: imageBase64,
      pushDirectly: pushDirectly
    };

    try {
      const response = await fetch('http://localhost:5055/api/farm-inventory', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        showNotification(pushDirectly ? 'Stock Added and Pushed successfully!' : 'Produce added to Farm Ledger!');
        await fetchLedger();
        setIsModalOpen(false);
        // Reset form
        setFormData({
          name: '',
          category: 'Vegetables',
          source: '',
          date: new Date().toISOString().split('T')[0],
          qty: '',
          unit: 'kg',
          purchaseRate: '',
          targetPrice: '',
          image: '',
          minQty: '1',
          sku: ''
        });
        setPushDirectly(false);
      } else {
        const errorData = await response.json();
        showNotification(errorData.message || 'Failed to add inward stock', 'error');
      }
    } catch (err) {
      console.error(err);
      showNotification('Network error. Please try again.', 'error');
    } finally {
      setLoading(false);
    }
  };

  const updatePushQty = (id, newQty) => {
    setLedger(prev => prev.map(item => {
      if (item.id === id) {
        let val = parseFloat(newQty) || 0;
        if (val > item.qty) val = item.qty;
        return { ...item, pushQty: val };
      }
      return item;
    }));
  };

  const handlePushSingle = async (id) => {
    const item = ledger.find(i => i.id === id);
    if (!item) return;

    setSyncingId(id);
    const token = localStorage.getItem('admin_token');

    try {
      const response = await fetch(`http://localhost:5055/api/farm-inventory/${id}/push`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ pushQty: item.pushQty })
      });

      if (response.ok) {
        showNotification('Successfully pushed to Main Inventory!');
        await fetchLedger();
      } else {
        const errData = await response.json();
        showNotification(errData.message || 'Failed to push item to inventory', 'error');
      }
    } catch (err) {
      console.error('Push error:', err);
      showNotification('Network error.', 'error');
    } finally {
      setSyncingId(null);
    }
  };

  const confirmDelete = (id) => {
    setItemToDelete(id);
    setShowDeleteModal(true);
  };

  const handleDeleteEntry = async () => {
    if (!itemToDelete) return;
    const id = itemToDelete;
    const token = localStorage.getItem('admin_token');
    try {
      const response = await fetch(`http://localhost:5055/api/farm-inventory/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (response.ok || response.status === 404) {
        showNotification('Entry deleted successfully');
        // Update local state directly to prevent restoring mock data if DB is empty
        setLedger(prev => prev.filter(item => item.id !== id));
        if (selectedLedgerItem?.id === id) {
          setSelectedLedgerItem(null);
        }
      } else {
        const errorData = await response.json();
        showNotification(errorData.message || 'Failed to delete entry', 'error');
      }
    } catch (err) {
      console.error(err);
      showNotification('Network error.', 'error');
    } finally {
      setShowDeleteModal(false);
      setItemToDelete(null);
    }
  };

  const [inventoryCount, setInventoryCount] = useState(0);

  // Fetch total inventory count
  useEffect(() => {
    const fetchInventory = async () => {
      try {
        const res = await fetch('http://localhost:5055/api/inventory/products');
        if (res.ok) {
          const data = await res.json();
          setInventoryCount(Array.isArray(data) ? data.length : 0);
          setExistingProducts(Array.isArray(data) ? data : []);
        }
      } catch (e) {
        console.error('Failed to fetch inventory count', e);
      }
    };
    fetchInventory();
  }, []);

  const totalProcuredUnits = ledger.reduce((sum, item) => sum + item.qty, 0);
  const totalSpend = ledger.reduce((sum, item) => sum + (item.qty * item.purchase), 0);
  const pendingCount = ledger.filter(item => item.status === 'Pending').length;
  const pushedCount = ledger.filter(item => item.status === 'Pushed').length;

  const formatCurrency = (val) => {
    if (val >= 100000) {
      return `₹${(val / 100000).toFixed(2)}L`;
    }
    return `₹${val.toLocaleString('en-IN')}`;
  };

  // Filtered Ledger List
  const filteredLedger = ledger.filter(item => {
    const matchesSearch = item.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.source.toLowerCase().includes(searchTerm.toLowerCase()) ||
      item.id.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = selectedCategory === 'ALL' || item.category.toLowerCase() === selectedCategory.toLowerCase();
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="space-y-10 animate-in fade-in duration-500 pb-20">
      {/* 🧭 Header Section */}
      <header className="flex flex-col xl:flex-row items-start xl:items-center justify-between gap-8">
        <div className="flex-1">
          <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tighter mb-2">Farm Procurement</h2>
          <p className="text-slate-400 text-sm font-bold tracking-widest">Inward Farm Stock & Inventory Sync</p>
        </div>

        <div className="flex flex-wrap items-center gap-3 mt-4 lg:mt-0">
          <button
            onClick={() => setShowCategoryModal(true)}
            className="flex items-center gap-2 px-6 py-3 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-slate-50 dark:hover:bg-slate-800 transition-all shadow-sm"
          >
            <Plus className="w-4 h-4" />
            Add Category
          </button>
          <button
            onClick={() => setIsModalOpen(true)}
            className="flex items-center gap-2 px-6 py-3 bg-[#0a4a34] text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-emerald-900 transition-all shadow-lg shadow-emerald-900/30"
          >
            <Plus className="w-4 h-4" />
            New Inward Stock
          </button>
        </div>
      </header>

      {/* Notification Toast */}
      {notification && (
        <div className={`fixed top-12 left-1/2 -translate-x-1/2 z-[500] px-8 py-4 rounded-2xl shadow-2xl animate-in slide-in-from-top-8 duration-300 flex items-center gap-3 font-black uppercase text-[10px] tracking-widest border ${notification.type === 'error' ? 'bg-red-50 text-red-650 border-red-100' : 'bg-[#0a4a34] text-white border-white/10'
          }`}>
          <Leaf className="w-4 h-4 text-emerald-400" />
          {notification.message}
        </div>
      )}



      {/* 📋 Ledger Repository */}
      <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-850 rounded-[40px] shadow-sm overflow-hidden">

        {/* Search, Group, Filters Header */}
        <div className="px-10 py-8 border-b border-slate-50 dark:border-slate-800/50 flex flex-col xl:flex-row items-center justify-between gap-6 bg-slate-50/20 dark:bg-slate-900/40">
          <div className="flex items-center gap-4 self-start xl:self-auto">
            <div className="w-1.5 h-6 bg-[#0a4a34] rounded-full" />
            <h3 className="text-[12px] font-black text-slate-900 dark:text-white uppercase tracking-widest">Active Procurement Ledger</h3>
            <span className="px-3 py-1 bg-[#0a4a34]/5 dark:bg-green-500/10 text-[#0a4a34] dark:text-green-400 rounded-full text-[10px] font-black uppercase tracking-tight ml-2">{filteredLedger.length} Records</span>
          </div>

          <div className="flex flex-col sm:flex-row items-center gap-4 w-full xl:w-auto">
            <div className="relative w-full sm:w-64">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-350" />
              <input
                type="text"
                placeholder="Search ledger..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="pl-10 pr-4 py-2.5 bg-slate-50 dark:bg-slate-950 border-none rounded-xl text-[11px] font-bold outline-none w-full placeholder:text-slate-300 dark:placeholder:text-slate-700 focus:ring-2 focus:ring-[#0a4a34]/10 dark:focus:ring-green-900/20 text-slate-700 dark:text-slate-200 transition-all"
              />
            </div>

            {/* Category Filter Selector */}
            <div className="relative w-full sm:w-auto z-20">
              <div
                className="relative group cursor-pointer"
                onClick={() => {
                  if (!isAddingCategory) {
                    setShowFilterCategoryDropdown(!showFilterCategoryDropdown);
                  }
                }}
                tabIndex={0}
                onBlur={(e) => {
                  if (!e.currentTarget.contains(e.relatedTarget)) {
                    setShowFilterCategoryDropdown(false);
                    setIsAddingCategory(false);
                  }
                }}
              >
                <div className="w-full sm:w-auto px-4 py-2.5 bg-white dark:bg-slate-955 border border-slate-200 dark:border-slate-805 rounded-xl text-[10px] font-black text-slate-500 dark:text-slate-400 uppercase tracking-widest outline-none focus:ring-4 focus:ring-[#0a4a34]/10 transition-all flex items-center justify-between gap-3 shadow-sm hover:bg-slate-50 dark:hover:bg-slate-900">
                  {selectedCategory === 'ALL' ? 'All Categories' : selectedCategory}
                  <ChevronDown className="w-4 h-4 text-slate-400" />
                </div>
                {showFilterCategoryDropdown && (
                  <div
                    className="absolute z-30 w-56 mt-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl shadow-xl py-2 right-0 overflow-hidden"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <div className="max-h-60 overflow-y-auto no-scrollbar">
                      <div
                        className={`px-4 py-2.5 text-xs font-bold cursor-pointer transition-colors ${selectedCategory === 'ALL' ? 'bg-[#0a4a34]/10 text-[#0a4a34] dark:text-emerald-400' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                        onClick={() => {
                          setSelectedCategory('ALL');
                          setShowFilterCategoryDropdown(false);
                        }}
                      >
                        All Categories
                      </div>
                      {categories.map(cat => (
                        <div
                          key={cat}
                          className={`px-4 py-2.5 text-xs font-bold cursor-pointer transition-colors ${selectedCategory === cat.toUpperCase() ? 'bg-[#0a4a34]/10 text-[#0a4a34] dark:text-emerald-400' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                          onClick={() => {
                            setSelectedCategory(cat.toUpperCase());
                            setShowFilterCategoryDropdown(false);
                          }}
                        >
                          {cat}
                        </div>
                      ))}
                    </div>

                    <div className="border-t border-slate-100 dark:border-slate-800 mt-1 pt-1 px-2">
                      {isAddingCategory ? (
                        <div className="flex items-center gap-2 p-1">
                          <input
                            autoFocus
                            type="text"
                            placeholder="New category..."
                            className="w-full px-2 py-1.5 bg-slate-50 dark:bg-slate-950 border border-slate-200 dark:border-slate-700 rounded-lg text-xs font-bold outline-none text-slate-700 dark:text-white"
                            value={newCategoryName}
                            onChange={(e) => setNewCategoryName(e.target.value)}
                            onKeyDown={(e) => {
                              if (e.key === 'Enter' && newCategoryName.trim()) {
                                setCategories(prev => [...prev, newCategoryName.trim()]);
                                setNewCategoryName('');
                                setIsAddingCategory(false);
                              } else if (e.key === 'Escape') {
                                setIsAddingCategory(false);
                                setNewCategoryName('');
                              }
                            }}
                          />
                          <button
                            onClick={() => {
                              if (newCategoryName.trim()) {
                                setCategories(prev => [...prev, newCategoryName.trim()]);
                                setNewCategoryName('');
                                setIsAddingCategory(false);
                              }
                            }}
                            className="p-1.5 bg-[#0a4a34] text-white rounded-lg hover:bg-emerald-800 flex-shrink-0"
                          >
                            <Plus className="w-3 h-3" />
                          </button>
                        </div>
                      ) : (
                        <button
                          onClick={() => setIsAddingCategory(true)}
                          className="w-full flex items-center justify-center gap-2 px-4 py-2 text-xs font-black text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-900/20 rounded-xl transition-colors uppercase tracking-widest"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          Add Category
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/30 dark:bg-slate-900/30">
                <th className="px-10 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Entry ID & Date</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Product & Source</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Quantities & Sync</th>
                <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-right">Rates & Margin</th>
                <th className="px-10 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest text-center">Status & Execution</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-slate-850">
              {filteredLedger.length === 0 ? (
                <tr>
                  <td colSpan="5" className="px-10 py-16 text-center text-slate-450 text-xs font-bold uppercase tracking-widest">
                    No matching procurement records found.
                  </td>
                </tr>
              ) : (
                filteredLedger.map((item) => {
                  const isPushed = item.status === 'Pushed';
                  const marginPercent = (((item.sale - item.purchase) / item.purchase) * 100).toFixed(0);

                  return (
                    <tr
                      key={item.id}
                      onClick={() => setSelectedLedgerItem(item)}
                      className={`hover:bg-slate-50/50 dark:hover:bg-slate-850/20 transition-all group cursor-pointer`}
                    >
                      {/* Entry ID & Date */}
                      <td className="px-10 py-6">
                        <div className="flex flex-col">
                          <span className="font-black text-slate-950 dark:text-white text-[13px] tracking-tighter uppercase">{item.id}</span>
                          <span className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-1 flex items-center gap-1.5">
                            <Calendar className="w-3 h-3 text-slate-300 dark:text-slate-650" />
                            {new Date(item.date).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                          </span>
                        </div>
                      </td>

                      {/* Product & Source */}
                      <td className="px-8 py-6">
                        <div className="flex items-center gap-4">
                          <div className="w-10 h-10 bg-emerald-50 dark:bg-emerald-950/20 rounded-xl flex items-center justify-center text-[#0a4a34] dark:text-emerald-400 shadow-inner overflow-hidden shrink-0">
                            {item.imageUrl ? (
                              <img src={item.imageUrl} alt={item.name} className="w-full h-full object-cover" />
                            ) : (
                              <Leaf className="w-5 h-5" />
                            )}
                          </div>
                          <div>
                            <p className="font-black text-slate-900 dark:text-white text-[13px] tracking-tight">{item.name}</p>
                            <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-1 flex items-center gap-1">
                              <MapPin className="w-3 h-3 text-slate-350" />
                              {item.source}
                            </p>
                          </div>
                        </div>
                      </td>

                      {/* Quantities & Sync quantity */}
                      <td className="px-8 py-6">
                        <div className="flex flex-col gap-1.5">
                          <div className="flex items-center gap-1 text-[11px] font-bold text-slate-500 dark:text-slate-450 uppercase tracking-tight">
                            <span className="font-black text-slate-700 dark:text-slate-300">Bought:</span> {item.qty} {item.unit}
                          </div>

                          {!isPushed ? (
                            <div className="flex items-center gap-2 mt-1">
                              <span className="text-[8px] font-black text-emerald-600 uppercase tracking-widest">Push Qty:</span>
                              <input
                                type="number"
                                value={item.pushQty}
                                onClick={(e) => e.stopPropagation()}
                                onChange={(e) => updatePushQty(item.id, e.target.value)}
                                className="w-20 px-2 py-1 bg-slate-50 dark:bg-slate-950 border border-emerald-250 dark:border-emerald-900 rounded text-xs font-bold text-slate-900 dark:text-white focus:ring-1 focus:ring-[#0a4a34] outline-none"
                              />
                            </div>
                          ) : (
                            <div className="flex items-center gap-1.5 text-[10px] text-emerald-600 font-black uppercase tracking-widest mt-0.5">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Synced: {item.pushQty} {item.unit}
                            </div>
                          )}
                        </div>
                      </td>

                      {/* Rates & Profit Margin */}
                      <td className="px-8 py-6 text-right">
                        <div className="flex flex-col items-end gap-1">
                          <span className="text-xs font-black text-amber-600 uppercase tracking-tight">Buy: ₹{item.purchase}</span>
                          <span className="text-xs font-black text-emerald-650 uppercase tracking-tight">Sell: ₹{item.sale}</span>
                        </div>
                      </td>

                      {/* Status & Actions */}
                      <td className="px-10 py-6">
                        <div className="flex items-center justify-center gap-3">
                          {isPushed ? (
                            <div className="px-4 py-1.5 bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-100 dark:border-emerald-900/50 rounded-xl text-emerald-650 text-[9px] font-black uppercase tracking-widest flex items-center gap-1.5 shadow-sm">
                              <CheckCircle2 className="w-3.5 h-3.5" />
                              Main Store
                            </div>
                          ) : (
                            <div className="flex items-center gap-2">
                              <div className="px-3 py-1.5 bg-amber-50 dark:bg-amber-950/20 border border-amber-100 dark:border-amber-900/30 rounded-xl text-amber-650 text-[9px] font-black uppercase tracking-widest flex items-center gap-1.5 shadow-sm">
                                <History className="w-3.5 h-3.5 animate-pulse" />
                                Pending
                              </div>
                              <button
                                onClick={(e) => { e.stopPropagation(); handlePushSingle(item.id); }}
                                disabled={syncingId === item.id}
                                className="p-2.5 bg-[#0a4a34] hover:bg-emerald-800 text-white rounded-xl shadow-md transition-all active:scale-95 flex items-center justify-center disabled:opacity-50"
                                title="Push to Live Inventory Store"
                              >
                                {syncingId === item.id ? (
                                  <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                                ) : (
                                  <Send className="w-3.5 h-3.5" />
                                )}
                              </button>
                            </div>
                          )}

                          <button
                            onClick={(e) => { e.stopPropagation(); confirmDelete(item.id); }}
                            className="p-2.5 text-slate-400 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-950/20 rounded-xl transition-all active:scale-95"
                            title="Remove log entry"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* 📝 New Procurement Modal */}
      {isModalOpen && createPortal(
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 bg-slate-955/70 backdrop-blur-md animate-in fade-in duration-300">
          <div className="w-full max-w-lg bg-white dark:bg-slate-900 rounded-[32px] border border-slate-100 dark:border-slate-800 shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">

            {/* Modal Header */}
            <div className="px-8 py-6 border-b border-slate-50 dark:border-slate-800 flex items-center justify-between bg-gradient-to-r from-emerald-50/50 to-transparent dark:from-emerald-950/10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 bg-[#0a4a34]/10 rounded-xl flex items-center justify-center">
                  <PackagePlus className="w-5 h-5 text-[#0a4a34]" />
                </div>
                <div>
                  <h3 className="text-lg font-black text-slate-950 dark:text-white uppercase tracking-tighter">Inward Produce</h3>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">Register Farm Procurement</p>
                </div>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="w-8 h-8 bg-slate-50 dark:bg-slate-800 rounded-lg flex items-center justify-center text-slate-400 hover:text-red-500 transition-all active:scale-90"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleAddToLedger} className="p-8 space-y-6 max-h-[75vh] overflow-y-auto no-scrollbar">


              {/* Product Name */}
              <div className="space-y-1.5 relative">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block ml-1">Produce/Product Name</label>
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#0a4a34]">
                    <Leaf className="w-4 h-4" />
                  </div>
                  <input
                    className="w-full pl-11 pr-4 py-3.5 bg-slate-50 dark:bg-slate-955 border border-slate-100 dark:border-slate-850 rounded-2xl text-sm font-bold outline-none focus:ring-4 focus:ring-emerald-500/5 focus:border-[#0a4a34] transition-all text-slate-700 dark:text-white placeholder:text-slate-300"
                    value={formData.name}
                    autoComplete="off"
                    onChange={(e) => {
                      setFormData({ ...formData, name: e.target.value });
                      setShowProductSuggestions(true);
                    }}
                    onFocus={() => setShowProductSuggestions(true)}
                    onBlur={() => setTimeout(() => setShowProductSuggestions(false), 200)}
                    placeholder="e.g. Alphonso Mangoes"
                    required
                  />
                </div>
                {showProductSuggestions && (
                  <div className="absolute z-20 w-full mt-1 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl shadow-xl max-h-60 overflow-y-auto no-scrollbar top-full left-0 right-0">
                    {existingProducts.filter(p => p.name.toLowerCase().includes(formData.name.toLowerCase())).length > 0 ? (
                      existingProducts.filter(p => p.name.toLowerCase().includes(formData.name.toLowerCase())).map((product, idx) => (
                        <div
                          key={idx}
                          className="px-4 py-3 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer border-b border-slate-50 dark:border-slate-800/50 last:border-0 flex flex-col transition-colors"
                          onMouseDown={(e) => {
                            e.preventDefault(); // Prevent input from losing focus immediately
                            setFormData({
                              ...formData,
                              name: product.name,
                              category: categories.includes(product.category) ? product.category : formData.category,
                              unit: product.unit || 'kg',
                              purchaseRate: product.purchasePrice || '',
                              targetPrice: product.retailPrice || '',
                              sku: product.sku || '',
                              minQty: product.minOrderQty || product.minQuantity || '1',
                              image: product.imageUrl || ''
                            });
                            setShowProductSuggestions(false);
                          }}
                        >
                          <span className="text-sm font-bold text-slate-700 dark:text-white">{product.name}</span>
                          <span className="text-[10px] font-medium text-slate-400 uppercase tracking-wider">{product.category} • Cost: ₹{product.purchasePrice} • Retail: ₹{product.retailPrice} • Unit: {product.unit}</span>
                        </div>
                      ))
                    ) : (
                      <div className="px-4 py-3 text-xs font-medium text-slate-400 uppercase tracking-wider">No existing products found. Type to add new.</div>
                    )}
                  </div>
                )}
              </div>

              {/* Category & Date */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                <div className="space-y-1.5 relative">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block ml-1">Category</label>
                  <div
                    className="relative group cursor-pointer"
                    onClick={() => setShowCategoryDropdown(!showCategoryDropdown)}
                    tabIndex={0}
                    onBlur={() => setTimeout(() => setShowCategoryDropdown(false), 200)}
                  >
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#0a4a34]">
                      <Layers className="w-4 h-4" />
                    </div>
                    <div className="w-full pl-11 pr-10 py-3.5 bg-slate-50 dark:bg-slate-955 border border-slate-100 dark:border-slate-850 rounded-2xl text-xs font-bold text-slate-700 dark:text-white outline-none focus:ring-4 focus:ring-emerald-500/5 transition-all flex items-center justify-between">
                      {formData.category}
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    </div>
                  </div>
                  {showCategoryDropdown && (
                    <div className="absolute z-30 w-full mt-1 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl shadow-xl py-2 max-h-60 overflow-y-auto no-scrollbar top-full left-0">
                      {categories.map(cat => (
                        <div
                          key={cat}
                          className={`px-4 py-2.5 text-xs font-bold cursor-pointer transition-colors ${formData.category === cat ? 'bg-[#0a4a34]/10 text-[#0a4a34] dark:text-emerald-400' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                          onClick={() => {
                            setFormData({ ...formData, category: cat });
                            setShowCategoryDropdown(false);
                          }}
                        >
                          {cat}
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="space-y-1.5">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block ml-1">Inward Date</label>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#0a4a34]">
                      <Calendar className="w-4 h-4" />
                    </div>
                    <input
                      type="date"
                      className="w-full pl-11 pr-4 py-3.5 bg-slate-50 dark:bg-slate-955 border border-slate-100 dark:border-slate-850 rounded-2xl text-xs font-bold outline-none focus:ring-4 focus:ring-emerald-500/5 transition-all text-slate-700 dark:text-white"
                      value={formData.date}
                      onChange={(e) => setFormData({ ...formData, date: e.target.value })}
                      required
                    />
                  </div>
                </div>
              </div>

              {/* Source Farmer */}
              <div className="space-y-1.5">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block ml-1">Source / Farmer Details</label>
                <div className="relative group">
                  <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#0a4a34]">
                    <MapPin className="w-4 h-4" />
                  </div>
                  <input
                    className="w-full pl-11 pr-4 py-3.5 bg-slate-50 dark:bg-slate-955 border border-slate-100 dark:border-slate-850 rounded-2xl text-xs font-bold outline-none focus:ring-4 focus:ring-emerald-500/5 transition-all text-slate-700 dark:text-white placeholder:text-slate-300"
                    value={formData.source}
                    onChange={(e) => setFormData({ ...formData, source: e.target.value })}
                    placeholder="e.g. Ramesh Farms, Block A"
                    required
                  />
                </div>
              </div>

              {/* Quantity Recv & Unit */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                <div className="space-y-1.5 sm:col-span-2">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block ml-1">Quantity Received</label>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#0a4a34]">
                      <Scale className="w-4 h-4" />
                    </div>
                    <input
                      type="number"
                      step="any"
                      className="w-full pl-11 pr-4 py-3.5 bg-slate-50 dark:bg-slate-955 border border-slate-100 dark:border-slate-850 rounded-2xl text-sm font-bold outline-none focus:ring-4 focus:ring-emerald-500/5 transition-all text-slate-700 dark:text-white placeholder:text-slate-350"
                      value={formData.qty}
                      onChange={(e) => setFormData({ ...formData, qty: e.target.value })}
                      placeholder="e.g. 500"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5 relative">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block ml-1">Unit</label>
                  <div
                    className="relative group cursor-pointer"
                    onClick={() => setShowUnitDropdown(!showUnitDropdown)}
                    tabIndex={0}
                    onBlur={() => setTimeout(() => setShowUnitDropdown(false), 200)}
                  >
                    <div className="w-full px-4 py-3.5 bg-slate-50 dark:bg-slate-955 border border-slate-100 dark:border-slate-850 rounded-2xl text-xs font-bold text-slate-700 dark:text-white outline-none focus:ring-4 focus:ring-emerald-500/5 transition-all flex items-center justify-between">
                      {formData.unit}
                      <ChevronDown className="w-4 h-4 text-slate-400" />
                    </div>
                  </div>
                  {showUnitDropdown && (
                    <div className="absolute z-30 w-full mt-1 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl shadow-xl py-2 max-h-60 overflow-y-auto no-scrollbar top-full left-0">
                      {units.map(u => (
                        <div
                          key={u}
                          className={`px-4 py-2.5 text-xs font-bold cursor-pointer transition-colors ${formData.unit === u ? 'bg-[#0a4a34]/10 text-[#0a4a34] dark:text-emerald-400' : 'text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                          onClick={() => {
                            setFormData({ ...formData, unit: u });
                            setShowUnitDropdown(false);
                          }}
                        >
                          {u}
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>

              {/* Purchase Rate & Target Price */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5 p-6 bg-slate-50/50 dark:bg-slate-955/20 border border-slate-100 dark:border-slate-850 rounded-[2rem]">
                <div className="space-y-1.5">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block ml-1">Purchase Rate (₹)</label>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-amber-505">
                      <IndianRupee className="w-4 h-4" />
                    </div>
                    <input
                      type="number"
                      step="any"
                      className="w-full pl-11 pr-4 py-3.5 bg-white dark:bg-slate-955 border border-slate-100 dark:border-slate-800 rounded-2xl text-sm font-bold outline-none focus:ring-4 focus:ring-amber-500/10 focus:border-amber-500 transition-all text-slate-700 dark:text-white"
                      value={formData.purchaseRate}
                      onChange={(e) => setFormData({ ...formData, purchaseRate: e.target.value })}
                      placeholder="Cost price"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block ml-1">Target Sale (₹)</label>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-[#0a4a34]">
                      <IndianRupee className="w-4 h-4" />
                    </div>
                    <input
                      type="number"
                      step="any"
                      className="w-full pl-11 pr-4 py-3.5 bg-white dark:bg-slate-955 border border-slate-100 dark:border-slate-800 rounded-2xl text-sm font-bold outline-none focus:ring-4 focus:ring-emerald-500/10 focus:border-[#0a4a34] transition-all text-slate-700 dark:text-white"
                      value={formData.targetPrice}
                      onChange={(e) => setFormData({ ...formData, targetPrice: e.target.value })}
                      placeholder="Retail price"
                      required
                    />
                  </div>
                </div>

                {/* Profit Margin Preview Card */}
                {formData.purchaseRate && formData.targetPrice && (
                  <div className="col-span-1 sm:col-span-2 flex items-center justify-between p-4 bg-emerald-50/50 dark:bg-emerald-950/20 border border-emerald-100 dark:border-emerald-900/50 rounded-2xl mt-2 animate-in fade-in slide-in-from-bottom-2 duration-300">
                    <div className="flex items-center gap-2 text-[#0a4a34] dark:text-emerald-450">
                      <Percent className="w-4 h-4" />
                      <span className="text-[10px] font-black uppercase">Markup Profit margin:</span>
                    </div>
                    <span className="text-sm font-black text-[#0a4a34] dark:text-emerald-450">
                      {(((formData.targetPrice - formData.purchaseRate) / formData.purchaseRate) * 100).toFixed(1)}% Markup
                    </span>
                  </div>
                )}
              </div>

              {/* Advanced Settings */}
              <div className="p-6 bg-slate-50/30 dark:bg-slate-955/10 border border-slate-100 dark:border-slate-850 rounded-[2rem] space-y-5">
                <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest flex items-center gap-2 mb-2">
                  <PackagePlus className="w-3.5 h-3.5" />
                  Advanced Properties (Optional)
                </h4>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block ml-1">Unique No. (SKU)</label>
                    <input
                      type="text"
                      className="w-full px-4 py-3 bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-2xl text-xs font-bold outline-none focus:ring-4 focus:ring-emerald-500/5 transition-all text-slate-700 dark:text-white placeholder:text-slate-300"
                      value={formData.sku}
                      onChange={(e) => setFormData({ ...formData, sku: e.target.value })}
                      placeholder="Leave blank to auto-generate"
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block ml-1">Min Quantity to Sell</label>
                    <input
                      type="number"
                      className="w-full px-4 py-3 bg-white dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-2xl text-xs font-bold outline-none focus:ring-4 focus:ring-emerald-500/5 transition-all text-slate-700 dark:text-white placeholder:text-slate-300"
                      value={formData.minQty}
                      onChange={(e) => setFormData({ ...formData, minQty: e.target.value })}
                      placeholder="e.g. 1"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block ml-1">Product Photo</label>
                  <div className="flex gap-4 items-center">
                    <div className="w-14 h-14 bg-slate-50 dark:bg-slate-900 rounded-2xl flex items-center justify-center border border-slate-100 dark:border-slate-800 overflow-hidden shrink-0 shadow-sm">
                      {formData.image ? (
                        <img src={typeof formData.image === 'string' ? formData.image : URL.createObjectURL(formData.image)} alt="Preview" className="w-full h-full object-cover" />
                      ) : (
                        <PackagePlus className="w-5 h-5 text-slate-350" />
                      )}
                    </div>
                    <div className="flex-1 space-y-1.5">
                      <div className="flex items-center gap-2">
                        <input 
                          type="file" 
                          id="farmImageUpload" 
                          className="hidden" 
                          accept="image/*"
                          onChange={(e) => {
                            if (e.target.files && e.target.files[0]) {
                              setFormData({...formData, image: e.target.files[0]});
                            }
                          }}
                        />
                        <label 
                          htmlFor="farmImageUpload" 
                          className="inline-flex items-center px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-[8.5px] font-black text-slate-600 dark:text-slate-300 uppercase tracking-widest cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700 transition-all shadow-sm"
                        >
                          Choose Photo
                        </label>
                      </div>
                      <div className="relative group">
                        <input 
                          className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-xl text-[10px] font-bold outline-none placeholder:text-slate-350 focus:ring-4 focus:ring-emerald-500/10 transition-all text-slate-700 dark:text-white" 
                          value={typeof formData.image === 'string' ? formData.image : ''} 
                          onChange={(e) => setFormData({...formData, image: e.target.value})} 
                          placeholder="Or paste an image URL here..." 
                        /> 
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Direct Push Checkbox Toggle */}
              <div>
                <label className="flex items-center gap-3.5 p-4 bg-emerald-50/30 dark:bg-emerald-955/10 border border-emerald-100/50 dark:border-emerald-900/20 rounded-2xl cursor-pointer hover:bg-emerald-50/65 dark:hover:bg-slate-900/60 transition-all select-none">
                  <div className="relative flex items-center justify-center">
                    <input
                      type="checkbox"
                      className="peer sr-only"
                      checked={pushDirectly}
                      onChange={(e) => setPushDirectly(e.target.checked)}
                    />
                    <div className="w-5 h-5 border-2 border-emerald-200 rounded peer-checked:bg-[#0a4a34] peer-checked:border-[#0a4a34] transition-colors" />
                    <CheckCircle2 className="w-3.5 h-3.5 text-white absolute opacity-0 peer-checked:opacity-100 transition-opacity" />
                  </div>
                  <div>
                    <p className="text-xs font-black text-slate-955 dark:text-white uppercase tracking-tight">Push to Live Store Directly</p>
                    <p className="text-[9px] font-bold text-slate-450">Add to ledger and live update the main inventory instantly</p>
                  </div>
                </label>
              </div>

              {/* Submit Actions */}
              <div className="p-4 border-t border-slate-50 dark:border-slate-800 flex items-center justify-between gap-4">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="text-[10px] font-black text-slate-400 uppercase tracking-widest hover:text-slate-600 transition-colors"
                >
                  Discard
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="px-6 py-4 bg-[#0a4a34] text-white rounded-2xl text-[10px] font-black uppercase tracking-widest shadow-lg shadow-green-900/10 hover:bg-emerald-850 hover:-translate-y-0.5 active:scale-95 transition-all flex items-center gap-2"
                >
                  {loading ? (
                    <div className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                  ) : (
                    <>
                      <Sparkles className="w-4 h-4" />
                      {pushDirectly ? 'Launch & Push Stock' : 'Add To Farm Ledger'}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>,
        document.body
      )}

      {/* Ledger Item Details Modal */}
      {selectedLedgerItem && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-4 animate-in fade-in duration-300" onClick={() => setSelectedLedgerItem(null)}>
          <div className="bg-white dark:bg-slate-900 w-full max-w-lg rounded-[2rem] shadow-2xl p-6 border border-slate-100 dark:border-slate-800" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-tighter">Procurement Details</h3>
              <button onClick={() => setSelectedLedgerItem(null)} className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="flex gap-6 mb-6">
              <div className="w-24 h-24 bg-slate-50 dark:bg-slate-800 rounded-2xl flex flex-shrink-0 items-center justify-center border border-slate-100 dark:border-slate-700">
                {selectedLedgerItem.imageUrl ? (
                  <img src={selectedLedgerItem.imageUrl} alt={selectedLedgerItem.name} className="w-full h-full object-cover rounded-2xl" />
                ) : (
                  <Leaf className="w-8 h-8 text-emerald-600/30" />
                )}
              </div>
              <div>
                <h4 className="text-xl font-black text-slate-900 dark:text-white">{selectedLedgerItem.name}</h4>
                <p className="text-xs font-bold text-slate-500 uppercase tracking-widest">{selectedLedgerItem.category}</p>
                <p className="text-[10px] font-black text-emerald-600 bg-emerald-50 px-2 py-1 rounded-md inline-block mt-2 border border-emerald-100">SKU: {selectedLedgerItem.sku || selectedLedgerItem.id}</p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-2xl border border-slate-100 dark:border-slate-700">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Source / Farm</p>
                <p className="text-sm font-bold text-slate-700 dark:text-slate-300 truncate">{selectedLedgerItem.source}</p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-2xl border border-slate-100 dark:border-slate-700">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Date</p>
                <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{new Date(selectedLedgerItem.date).toLocaleDateString()}</p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-2xl border border-slate-100 dark:border-slate-700">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Quantity Bought</p>
                <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{selectedLedgerItem.qty} {selectedLedgerItem.unit}</p>
              </div>
              <div className="bg-slate-50 dark:bg-slate-800 p-4 rounded-2xl border border-slate-100 dark:border-slate-700">
                <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest mb-1">Min Order Qty</p>
                <p className="text-sm font-bold text-slate-700 dark:text-slate-300">{selectedLedgerItem.minOrderQty || 1} {selectedLedgerItem.unit}</p>
              </div>
            </div>

            <div className="flex justify-between items-center p-5 bg-emerald-50 dark:bg-emerald-950/30 rounded-2xl border border-emerald-100 dark:border-emerald-900/50">
              <div>
                <p className="text-[9px] font-black text-emerald-600/70 uppercase tracking-widest mb-1">Purchase Rate</p>
                <p className="text-lg font-black text-[#0a4a34] dark:text-emerald-400">₹{selectedLedgerItem.purchase}</p>
              </div>
              <div className="text-right">
                <p className="text-[9px] font-black text-emerald-600/70 uppercase tracking-widest mb-1">Target Sale</p>
                <p className="text-lg font-black text-[#0a4a34] dark:text-emerald-400">₹{selectedLedgerItem.sale}</p>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Add Category Modal */}
      {showCategoryModal && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/60 backdrop-blur-xl p-4 animate-in fade-in duration-300" onClick={() => setShowCategoryModal(false)}>
          <div className="bg-white dark:bg-slate-900 w-full max-w-sm rounded-[2rem] shadow-2xl p-6 border border-slate-100 dark:border-slate-800" onClick={e => e.stopPropagation()}>
            <div className="flex justify-between items-center mb-6">
              <h3 className="text-lg font-black text-slate-900 dark:text-white uppercase tracking-tighter">Add Category</h3>
              <button onClick={() => setShowCategoryModal(false)} className="p-2 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors">
                <X className="w-5 h-5" />
              </button>
            </div>
            <form onSubmit={handleAddCategoryModal} className="space-y-4">
              <div className="space-y-1.5">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block ml-1">Category Name</label>
                <input
                  type="text"
                  className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-2xl text-xs font-bold outline-none focus:ring-4 focus:ring-emerald-500/5 transition-all text-slate-700 dark:text-white placeholder:text-slate-300"
                  value={newCategoryModalName}
                  onChange={(e) => setNewCategoryModalName(e.target.value)}
                  placeholder="e.g. Exotic Fruits"
                  required
                  autoFocus
                />
              </div>
              <div className="space-y-1.5 mt-4">
                <label className="text-[9px] font-black text-slate-400 uppercase tracking-widest block ml-1">Category Image</label>
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 px-4 py-3 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-2xl cursor-pointer hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors w-full">
                    <Upload className="w-4 h-4 text-emerald-600" />
                    <span className="text-xs font-bold text-slate-600 dark:text-slate-300">
                      {newCategoryModalImage ? newCategoryModalImage.name : 'Upload Image'}
                    </span>
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => {
                      if (e.target.files[0]) {
                        setNewCategoryModalImage(e.target.files[0]);
                      }
                    }} />
                  </label>
                </div>
              </div>
              <button
                type="submit"
                className="w-full py-3 bg-[#0a4a34] text-white rounded-2xl text-xs font-black uppercase tracking-widest hover:bg-emerald-900 transition-all shadow-lg shadow-emerald-900/30"
              >
                Add Category
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Themed Confirm Modal */}
      <ConfirmModal 
        isOpen={showDeleteModal}
        onClose={() => {
          setShowDeleteModal(false);
          setItemToDelete(null);
        }}
        onConfirm={handleDeleteEntry}
        title="Delete Farm Inventory Entry"
        message="Are you sure you want to remove this farm inventory entry? This action will permanently update the financial records."
      />
    </div>
  );
};

export default FarmInventory;
