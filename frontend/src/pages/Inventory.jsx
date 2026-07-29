// Version 1.0.2 - Cleaned state
import React, { useState, useEffect } from 'react';
import { 
  Plus, 
  Search, 
  Package, 
  ChevronRight,
  LayoutGrid,
  MoreVertical,
  Edit3,
  Bell,
  History,
  ChevronDown,
  ArrowUpRight,
  ShoppingBasket,
  Grid3X3,
  CheckCircle2,
  Download,
  Clock,
  TrendingUp,
  Layout,
  List,
  Filter,
  X,
  ShieldCheck,
  User,
  Plus as PlusIcon,
  Settings,
  BarChart3,
  Layers,
  Activity,
  Tag,
  Coins,
  Scale,
  AlertTriangle,
  Upload
} from 'lucide-react';
import { InwardStockModal, AdjustStockModal } from '../components/InventoryModals';

const Inventory = () => {
  const [viewMode, setViewMode] = useState('grid'); 
  const [activeTab, setActiveTab] = useState('Products');
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState('');
  const [historySearch, setHistorySearch] = useState('');
  const [deleteConfirm, setDeleteConfirm] = useState(null);
  const [productHistory, setProductHistory] = useState([]);
  const [showAddModal, setShowAddModal] = useState(false);
  const [showPurchaseModal, setShowPurchaseModal] = useState(false);
  const [showCategoryModal, setShowCategoryModal] = useState(false);
  const [isAdjustModalOpen, setIsAdjustModalOpen] = useState(false);
  const [modalMode, setModalMode] = useState('add');
  const [categories, setCategories] = useState([]);
  const [newCategory, setNewCategory] = useState('');
  const [newCategoryImage, setNewCategoryImage] = useState('');
  const [newCategoryFile, setNewCategoryFile] = useState(null);
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [showCategoryFilterDropdown, setShowCategoryFilterDropdown] = useState(false);
  const [notification, setNotification] = useState(null);

  const [formData, setFormData] = useState({
    dbId: '', sku: '', name: '', cat: 'Fruits', purchasePrice: '', price: '', unit: 'kg', qty: '', minQty: 10, minOrderQty: 10, enabled: true, img: '', description: ''
  });
  
  const [purchaseData, setPurchaseData] = useState({
    productId: '', quantity: '', unitPrice: '', amount: '', description: ''
  });

  const API_URL = 'http://localhost:5055/api/inventory';

  useEffect(() => {
    fetchProducts();
    fetchCategories();
  }, []);

  useEffect(() => {
    if (selectedProduct) {
      fetchProductHistory(selectedProduct.id);
    }
  }, [selectedProduct]);

  const fetchProductHistory = async (id) => {
    try {
      const response = await fetch(`${API_URL}/products/${id}/history`);
      if (response.ok) {
        const data = await response.json();
        setProductHistory(data);
      }
    } catch (err) { console.error(err); }
  };

  const fetchProducts = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${API_URL}/products`);
      if (response.ok) {
        const data = await response.json();
        const mapped = data.map(p => ({
          id: p.id,
          sku: p.sku,
          name: p.name,
          cat: p.category,
          purchasePrice: parseFloat(p.purchase_price),
          salePrice: parseFloat(p.retail_price),
          qty: p.quantity,
          unit: p.unit,
          img: p.image_url,
          minQty: p.min_quantity || 10,
          minOrderQty: parseFloat(p.min_order_qty || 1),
          enabled: p.enabled !== false,
          targetQty: 100,
          updated_at: p.updated_at,
          availability: Math.floor(Math.random() * 60) + 40,
          velocity: Math.floor(Math.random() * 400) + 100,
          velocityTrend: Math.random() > 0.3 ? '+' : '-'
        }));
        setProducts(mapped);
        if (mapped.length > 0 && !selectedProduct) {
          setSelectedProduct(mapped[0]);
        }
      }
    } catch (err) { console.error(err); } finally { setLoading(false); }
  };

  const fetchCategories = async () => {
    try {
      const response = await fetch(`http://localhost:5055/api/categories`);
      if (response.ok) {
        const data = await response.json();
        // Normalize categories to handle both strings and objects
        const normalized = data.map(c => typeof c === 'string' ? { id: c, name: c } : c);
        setCategories(normalized);
      }
    } catch (err) { console.error('Category Fetch Error:', err); }
  };

  const showNotification = (message, type = 'success') => {
    setNotification({ message, type });
    setTimeout(() => setNotification(null), 3000);
  };

  const openAddModal = () => {
    setModalMode('add');
    setFormData({ dbId: '', sku: '', name: '', cat: categories[0] || 'Fruits', purchasePrice: '', price: '', unit: 'kg', qty: '', minQty: 10, minOrderQty: 10, enabled: true, img: '', description: '' });
    setShowAddModal(true);
  };

  const openEditModal = (p) => {
    setModalMode('edit');
    setFormData({ dbId: p.id, sku: p.sku, name: p.name, cat: p.cat, purchasePrice: p.purchasePrice, price: p.salePrice, unit: p.unit, qty: p.qty, minQty: p.minQty, minOrderQty: p.minOrderQty, enabled: p.enabled !== false, img: p.img, description: '' });
    setShowAddModal(true);
  };

  const handleImageUpload = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({ ...formData, img: reader.result });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('admin_token');
    
    // Ensure category is a string name for SKU and payload
    const catName = typeof formData.cat === 'object' ? formData.cat?.name : formData.cat;
    const finalCat = catName || 'Fruits';

    const payload = {
      sku: formData.sku || `${finalCat.substring(0,3).toUpperCase()}-${Math.floor(Math.random()*10000)}`,
      name: formData.name, 
      category: finalCat, 
      purchasePrice: Number(formData.purchasePrice) || 0, 
      retailPrice: Number(formData.price) || 0, 
      unit: formData.unit || 'kg', 
      quantity: Number(formData.qty) || 0, 
      minQuantity: Number(formData.minQty || 10), 
      minOrderQty: Number(formData.minOrderQty || 1), 
      imageUrl: formData.img || '', 
      description: formData.description || '',
      hsn: '',
      discount: 0,
      taxType: 'GST 5%',
      enabled: formData.enabled !== false
    };

    try {
      const url = modalMode === 'add' ? `${API_URL}/products` : `${API_URL}/products/${formData.dbId}`;
      const method = modalMode === 'add' ? 'POST' : 'PUT';
      const response = await fetch(url, { 
        method, 
        headers: { 
          'Content-Type': 'application/json', 
          'Authorization': `Bearer ${token}` 
        }, 
        body: JSON.stringify(payload) 
      });

      if (response.ok) {
        showNotification(modalMode === 'add' ? 'Product added successfully' : 'Product updated successfully');
        fetchProducts();
        setShowAddModal(false);
      } else {
        const errorData = await response.json();
        showNotification(errorData.message || 'Failed to save product', 'error');
      }
    } catch (err) { 
      showNotification('Network error. Check server connection.', 'error');
    }
  };

  const confirmDeleteProduct = (id, e) => {
    e?.stopPropagation();
    setDeleteConfirm(id);
  };

  const handleDeleteProduct = async () => {
    if (!deleteConfirm) return;
    const id = deleteConfirm;
    
    const token = localStorage.getItem('admin_token');
    try {
      const response = await fetch(`${API_URL}/products/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (response.ok) {
        showNotification('Product deleted successfully');
        fetchProducts();
        if (selectedProduct && selectedProduct.id === id) {
          setSelectedProduct(null);
        }
      } else {
        const err = await response.json();
        showNotification(err.message || 'Failed to delete product', 'error');
      }
    } catch (err) {
      showNotification('Network error. Check server connection.', 'error');
    } finally {
      setDeleteConfirm(null);
    }
  };

  const handlePurchaseSubmit = async (e) => {
    e.preventDefault();
    const token = localStorage.getItem('admin_token');
    try {
      const response = await fetch(`${API_URL}/purchases`, { method: 'POST', headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` }, body: JSON.stringify(purchaseData) });
      if (response.ok) {
        showNotification('Purchase recorded');
        fetchProducts();
        setShowPurchaseModal(false);
      }
    } catch (err) { console.error(err); }
  };

  const handleAddCategory = async (e) => {
    e.preventDefault();
    if (!newCategory.trim()) return;
    const token = localStorage.getItem('admin_token');
    try {
      let imageUrl = null;
      if (newCategoryFile) {
        const formData = new FormData();
        formData.append('image', newCategoryFile);
        const uploadRes = await fetch('http://localhost:5055/api/uploads/category', {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` },
          body: formData
        });
        if (uploadRes.ok) {
          const uploadData = await uploadRes.json();
          imageUrl = uploadData.url;
        } else {
          throw new Error('Image upload failed');
        }
      }

      const response = await fetch(`http://localhost:5055/api/categories`, {
        method: 'POST',
        headers: { 
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}` 
        },
        body: JSON.stringify({ name: newCategory, image_url: imageUrl })
      });
      if (response.ok) {
        showNotification('Category added successfully');
        setNewCategory('');
        setNewCategoryImage('');
        setNewCategoryFile(null);
        setShowCategoryModal(false);
        fetchCategories();
      } else {
        const errorData = await response.json();
        showNotification(errorData.message || 'Failed to add category', 'error');
      }
    } catch (err) { 
      console.error(err);
      showNotification('Network error or upload failed. Please try again.', 'error');
    }
  };

  const filteredProducts = products
    .filter(p => {
      const pName = p.name ? p.name.toLowerCase() : '';
      const sTerm = searchTerm ? searchTerm.toLowerCase() : '';
      const matchesSearch = pName.includes(sTerm);
      const matchesCategory = selectedCategory === 'All' || p.cat === selectedCategory;
      return matchesSearch && matchesCategory;
    })
    .sort((a, b) => {
      // Disabled products (enabled === false) should come last
      if (a.enabled === false && b.enabled !== false) return 1;
      if (a.enabled !== false && b.enabled === false) return -1;
      return 0;
    });

  return (
    <div className="min-h-screen bg-[#fcfdfe] dark:bg-slate-950 p-6 font-inter animate-in fade-in duration-700">
      {/* 📊 High-Density Header */}
      <div className="flex flex-col lg:flex-row items-start lg:items-center justify-between mb-8 gap-8">
        <div className="flex-1">
          <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tighter mb-2">Inventory Console</h2>
          <p className="text-slate-400 text-sm font-bold tracking-widest">Enterprise Stock Operations & Global Repository Control</p>
        </div>

        <div className="flex flex-wrap sm:flex-nowrap items-center gap-3 w-full sm:w-auto">
          <button 
            onClick={() => setShowCategoryModal(true)} 
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-3 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-2xl text-xs font-bold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 transition-all shadow-sm active:scale-95 whitespace-nowrap"
          >
            <Settings className="w-4 h-4" /> 
            Manage Categories
          </button>
          <button 
            onClick={openAddModal} 
            className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-3 bg-[#114232] text-white rounded-2xl text-xs font-bold hover:bg-black transition-all shadow-2xl shadow-emerald-900/40 active:scale-95 whitespace-nowrap"
          >
            <PlusIcon className="w-4 h-4" /> 
            New Inventory Item
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between mb-8">
        <div className="flex items-center gap-3">
          <div className="relative z-20">
            <div 
              onClick={() => setShowCategoryFilterDropdown(!showCategoryFilterDropdown)}
              className="flex items-center justify-between bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 px-6 py-2.5 rounded-xl text-[11px] font-black uppercase tracking-wider text-slate-600 dark:text-slate-300 outline-none hover:bg-slate-50 dark:hover:bg-slate-800 transition-all shadow-sm cursor-pointer min-w-[160px]"
            >
               <span>{selectedCategory === 'All' ? 'All Categories' : selectedCategory}</span>
               <ChevronDown className="w-3.5 h-3.5 text-slate-400 ml-3" />
            </div>
            {showCategoryFilterDropdown && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowCategoryFilterDropdown(false)} />
                <div className="absolute top-full left-0 mt-1 w-full bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl shadow-xl z-20 py-2 animate-in fade-in slide-in-from-top-2 duration-200 max-h-64 overflow-y-auto no-scrollbar">
                  <div 
                    onClick={() => { setSelectedCategory('All'); setShowCategoryFilterDropdown(false); }}
                    className={`px-4 py-2.5 text-[11px] font-black uppercase tracking-wider cursor-pointer transition-colors ${selectedCategory === 'All' ? 'bg-[#114232]/10 text-[#114232] dark:text-emerald-400' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                  >
                    All Categories
                  </div>
                  {categories.map(cat => {
                    const catName = cat.name || cat;
                    return (
                      <div 
                        key={cat.id || catName}
                        onClick={() => { setSelectedCategory(catName); setShowCategoryFilterDropdown(false); }}
                        className={`px-4 py-2.5 text-[11px] font-black uppercase tracking-wider cursor-pointer transition-colors ${selectedCategory === catName ? 'bg-[#114232]/10 text-[#114232] dark:text-emerald-400' : 'text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800'}`}
                      >
                        {catName}
                      </div>
                    );
                  })}
                </div>
              </>
            )}
          </div>
        </div>

        <div className="flex bg-[#f3f6f5] dark:bg-slate-900 p-0.5 rounded-lg border border-slate-100 dark:border-slate-800">
          <button 
            onClick={() => setViewMode('grid')}
            className="flex items-center gap-2 px-3 py-1.5 rounded-md transition-all text-[9px] font-black uppercase tracking-widest bg-white dark:bg-slate-800 shadow-sm text-emerald-600"
          >
            <LayoutGrid className="w-3 h-3" /> Grid
          </button>
        </div>
      </div>

      <main className={viewMode === 'grid' ? "pr-1" : "h-[calc(100vh-300px)] overflow-y-auto no-scrollbar pr-1"}>
        {viewMode === 'grid' ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {filteredProducts.map(product => (
              <div key={product.id} className={`bg-white dark:bg-slate-900 border-2 border-[#0a4a34]/30 hover:border-[#0a4a34] rounded-2xl shadow-sm hover:shadow-md transition-all group flex flex-col relative overflow-hidden h-[370px] ${!product.enabled ? 'opacity-75 bg-slate-50/50' : ''}`}>
                
                {/* Image Section (Edge-to-Edge) */}
                <div className="relative h-44 w-full bg-[#f8f9fa] dark:bg-slate-800 flex items-center justify-center shrink-0 overflow-hidden border-b border-slate-100 dark:border-slate-800">
                  {product.img ? (
                    <img src={product.img} alt={product.name} className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105" />
                  ) : (
                    <Package className="w-16 h-16 text-slate-200" />
                  )}
                  
                  {/* Stock Badge - Top Left */}
                  <span className={`absolute top-2 left-2 px-1.5 py-0.5 rounded text-[8px] font-black uppercase tracking-widest text-white shadow-sm ${
                    product.qty > product.minQty ? 'bg-[#0a4a34]' : 'bg-amber-500'
                  }`}>
                    {product.qty > product.minQty ? 'In Stock' : 'Low Stock'}
                  </span>

                  {/* Status Toggle Switch - Top Right */}
                  <div className="absolute top-2 right-2 z-10 flex items-center gap-1.5 bg-white/90 dark:bg-slate-900/90 p-1 rounded-lg shadow-sm backdrop-blur-sm">
                    <span className={`text-[7px] font-black uppercase tracking-wider ${
                      product.enabled ? 'text-emerald-600' : 'text-rose-600'
                    }`}>
                      {product.enabled ? 'Active' : 'Disabled'}
                    </span>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input 
                        type="checkbox" 
                        className="sr-only peer" 
                        checked={product.enabled} 
                        onChange={async (e) => {
                          const token = localStorage.getItem('admin_token');
                          const updatedProduct = {
                            sku: product.sku,
                            name: product.name,
                            category: product.cat,
                            purchasePrice: product.purchasePrice,
                            retailPrice: product.salePrice,
                            unit: product.unit,
                            quantity: product.qty,
                            minQuantity: product.minQty,
                            minOrderQty: product.minOrderQty,
                            imageUrl: product.img,
                            enabled: e.target.checked
                          };
                          try {
                            const response = await fetch(`${API_URL}/products/${product.id}`, {
                              method: 'PUT',
                              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
                              body: JSON.stringify(updatedProduct)
                            });
                            if (response.ok) {
                              showNotification(e.target.checked ? 'Product enabled successfully' : 'Product disabled successfully');
                              fetchProducts();
                            }
                          } catch (err) { console.error(err); }
                        }}
                      />
                      <div className="w-5 h-3 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-2 after:content-[''] after:absolute after:top-[1px] after:left-[1px] after:bg-white after:rounded-full after:h-2.5 after:w-2.5 after:transition-all peer-checked:bg-[#0a4a34]"></div>
                    </label>
                  </div>
                </div>

                {/* Content Section */}
                <div className="p-3 flex flex-col flex-1 text-left">
                  <h3 className="text-[13px] font-black text-slate-900 dark:text-white uppercase tracking-tight mb-0.5 truncate leading-tight">{product.name}</h3>
                  <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mb-3 leading-none">SKU: {product.sku}</p>

                  <div className="grid grid-cols-2 gap-2 mb-2 relative">
                    <div className="absolute top-0 left-1/2 -translate-x-1/2 h-full w-[1px] bg-slate-100 dark:bg-slate-800" />
                    <div>
                      <p className="text-sm font-black text-slate-900 dark:text-white tracking-tighter leading-none mb-0.5">{product.qty} <span className="text-[8px] text-slate-400 uppercase font-bold">{product.unit}</span></p>
                      <p className="text-[8px] font-extrabold text-slate-400/80 uppercase tracking-widest">Stock Qty</p>
                    </div>
                    <div className="pl-2">
                      <div className="flex items-center gap-1 mb-0.5">
                         <span className={`text-sm font-black tracking-tighter leading-none ${(product.salePrice - product.purchasePrice) >= 0 ? 'text-emerald-500' : 'text-red-500'}`}>
                           {(product.salePrice - product.purchasePrice) >= 0 ? '+' : ''}₹{product.salePrice - product.purchasePrice}
                         </span>
                      </div>
                      <p className="text-[8px] font-extrabold text-slate-400/80 uppercase tracking-widest">Profit / Loss</p>
                    </div>
                  </div>

                  <div className="space-y-1 mb-3">
                    <div className="h-1 w-full bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                       <div className={`h-full rounded-full transition-all duration-1000 ${product.availability > 70 ? 'bg-emerald-500' : product.availability > 30 ? 'bg-amber-500' : 'bg-red-500'}`} style={{ width: `${product.availability}%` }} />
                    </div>
                  </div>

                  {/* Prices Section */}
                  <div className="flex items-center justify-between mb-3 mt-auto">
                    <div>
                      <p className="text-[8px] font-extrabold text-slate-400/80 uppercase tracking-widest mb-0.5">Purchase</p>
                      <p className="text-[13px] font-black text-slate-700 dark:text-slate-200 tracking-tight leading-none">₹{product.purchasePrice || 0}</p>
                    </div>
                    <div className="text-right">
                      <p className="text-[8px] font-extrabold text-slate-400/80 uppercase tracking-widest mb-0.5">Selling</p>
                      <p className="text-[13px] font-black #0a4a34 dark:text-emerald-400 tracking-tight leading-none">₹{product.salePrice || 0}</p>
                    </div>
                  </div>

                  {/* Actions */}
                  <div className="pt-2 border-t border-slate-100 dark:border-slate-800 w-full flex gap-2">
                    <button onClick={(e) => { e.stopPropagation(); setSelectedProduct(product); openEditModal(product); }} className="flex-[2] py-2 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-900 dark:text-white border border-slate-200 dark:border-slate-700 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all active:scale-95 text-center">Edit</button>
                    <button onClick={(e) => confirmDeleteProduct(product.id, e)} className="flex-[1] py-2 bg-rose-50 hover:bg-rose-100 dark:bg-rose-900/10 dark:hover:bg-rose-900/20 text-rose-600 text-[10px] font-black uppercase tracking-widest rounded-lg transition-all active:scale-95 text-center border border-transparent">Delete</button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="flex gap-4 h-full">
            <aside className="w-64 bg-white dark:bg-slate-900 border border-slate-100 rounded-[1.5rem] flex flex-col shadow-sm overflow-hidden">
              <div className="p-4">
                <div className="relative">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-3 h-3 text-slate-300" />
                  <input type="text" placeholder="Filter..." className="w-full pl-8 pr-4 py-2 bg-[#f3f6f5] border-none rounded-lg text-[10px] font-bold outline-none" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} />
                </div>
              </div>
              <div className="flex-1 overflow-y-auto no-scrollbar">
                {filteredProducts.map(p => (
                  <div key={p.id} onClick={() => setSelectedProduct(p)} className={`px-4 py-2.5 flex items-center justify-between cursor-pointer transition-all border-r-2 ${selectedProduct?.id === p.id ? 'bg-emerald-50 border-emerald-500' : 'hover:bg-slate-50 border-transparent'} ${!p.enabled ? 'opacity-60 bg-slate-50/20' : ''}`}>
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg bg-slate-50 flex items-center justify-center p-1 border border-slate-100 relative">
                        {p.img ? ( <img src={p.img} className="w-full h-full object-contain" alt={p.name} /> ) : ( <Package className="w-5 h-5 text-slate-200" /> )}
                        {!p.enabled && (
                          <span className="absolute -top-1 -right-1 w-2.5 h-2.5 bg-rose-500 rounded-full border-2 border-white" title="Disabled" />
                        )}
                      </div>
                      <span className={`text-[11px] font-bold ${selectedProduct?.id === p.id ? 'text-emerald-900' : 'text-slate-600'} ${!p.enabled ? 'line-through text-slate-400' : ''}`}>{p.name}</span>
                    </div>
                  </div>
                ))}
              </div>
            </aside>

            {selectedProduct && (
              <div className="flex-1 space-y-4 overflow-y-auto no-scrollbar pr-1">
                <section className="bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-50 p-6 shadow-sm flex items-center justify-between relative overflow-hidden">
                  <div className="flex gap-10 items-center flex-1">
                    <div className="w-40 h-40 bg-slate-50 rounded-2xl flex items-center justify-center p-4 border border-slate-100 shadow-inner">
                      {selectedProduct.img ? ( <img src={selectedProduct.img} className="w-full h-full object-contain drop-shadow-2xl" alt={selectedProduct.name} /> ) : ( <Package className="w-16 h-16 text-slate-200" /> )}
                    </div>
                    <div className="space-y-4">
                      <div className="flex items-center gap-4">
                        <h2 className="text-2xl font-black text-slate-900 uppercase tracking-tighter">{selectedProduct.name}</h2>
                        <Edit3 onClick={() => openEditModal(selectedProduct)} className="w-5 h-5 text-slate-300 cursor-pointer hover:text-emerald-600 transition-all" />
                      </div>
                      <div className="flex gap-2">
                        <span className="px-3 py-1 bg-emerald-50 text-emerald-600 rounded-lg text-[9px] font-black uppercase tracking-widest border border-emerald-100">SKU: {selectedProduct.sku}</span>
                        <span className={`px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest ${
                          selectedProduct.enabled ? 'bg-emerald-50 text-emerald-600 border border-emerald-100' : 'bg-rose-50 text-rose-600 border border-rose-100'
                        }`}>
                          {selectedProduct.enabled ? 'Active' : 'Disabled'}
                        </span>
                      </div>
                    </div>
                  </div>

                  <div className="pl-10 border-l border-slate-50 space-y-6">
                    <div className="text-right">
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-0.5">Stock Quantity</p>
                      <p className="text-3xl font-black text-emerald-900 leading-none">{selectedProduct.qty} <span className="text-[12px] text-slate-400 font-bold uppercase">{selectedProduct.unit}</span></p>
                    </div>
                  </div>
                </section>

                <div className="grid grid-cols-4 gap-4">
                   {[
                     { label: 'Category', value: selectedProduct.cat, icon: LayoutGrid },
                     { label: 'Min Order', value: `${selectedProduct.minOrderQty} ${selectedProduct.unit}`, icon: ShoppingBasket },
                     { label: 'Unit Type', value: selectedProduct.unit, icon: Package },
                     { label: 'Safety Stock', value: `${selectedProduct.minQty} ${selectedProduct.unit}`, icon: ShieldCheck }
                   ].map((item, i) => (
                     <div key={i} className="bg-white border border-slate-50 rounded-2xl p-4 flex items-center gap-4 shadow-sm">
                       <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-slate-400 shadow-inner"> <item.icon className="w-5 h-5" /> </div>
                       <div> <p className="text-[8px] font-black text-slate-400 uppercase tracking-widest mb-0.5">{item.label}</p> <p className="text-[12px] font-black text-slate-900">{item.value}</p> </div>
                     </div>
                   ))}
                </div>

                <section className="bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-50 shadow-sm overflow-hidden">
                  <div className="px-8 py-6 border-b border-slate-50 flex items-center justify-between">
                    <h3 className="text-sm font-black text-slate-900 uppercase tracking-tight">Recent Activity Log</h3>
                    <button className="flex items-center gap-2 px-6 py-2 bg-[#10b981] text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-[#059669] shadow-lg transition-all"> <Download className="w-4 h-4" /> Export </button>
                  </div>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left">
                      <thead>
                        <tr className="bg-slate-50/50">
                          <th className="px-8 py-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">Type</th>
                          <th className="px-8 py-4 text-[9px] font-black text-slate-400 uppercase tracking-widest">Date</th>
                          <th className="px-8 py-4 text-[9px] font-black text-slate-400 uppercase tracking-widest text-right">Qty</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-50">
                        {productHistory.slice(0, 10).map((item, idx) => (
                          <tr key={idx} className="hover:bg-slate-50/50 transition-all">
                            <td className="px-8 py-4"> <span className={`px-3 py-1 rounded-full text-[8px] font-black uppercase tracking-widest ${item.type === 'Purchase' ? 'bg-emerald-50 text-emerald-600' : 'bg-blue-50 text-blue-600'}`}> {item.type} </span> </td>
                            <td className="px-8 py-4 text-[11px] font-medium text-slate-400">{new Date(item.date).toLocaleDateString()}</td>
                            <td className="px-8 py-4 text-right"> <span className={`text-[11px] font-black ${item.qty > 0 ? 'text-emerald-600' : 'text-red-500'}`}> {item.qty > 0 ? '+' : ''}{item.qty} </span> </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </section>
              </div>
            )}
          </div>
        )}
      </main>

       {showAddModal && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-4 animate-in fade-in duration-300">
          <div className="bg-white dark:bg-slate-900 w-full max-w-xl max-h-[90vh] flex flex-col rounded-[2rem] shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-800">
            {/* Sticky Header */}
            <div className="px-6 py-4 bg-gradient-to-r from-emerald-50/50 to-white dark:from-emerald-950/20 dark:to-slate-900 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50/30 shrink-0">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-[#114232] rounded-xl flex items-center justify-center shadow-lg shadow-emerald-900/20">
                  <Package className="w-4 h-4 text-white" />
                </div>
                <div> 
                  <h3 className="text-base font-black text-slate-900 dark:text-white tracking-tighter uppercase">{modalMode === 'add' ? 'Add Item' : 'Edit Item'}</h3> 
                </div>
              </div>
              <button 
                onClick={() => setShowAddModal(false)} 
                className="w-8 h-8 bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-100 dark:border-slate-700 flex items-center justify-center text-slate-400 hover:text-red-500 transition-all active:scale-90"
              > 
                <Plus className="w-4 h-4 rotate-45" /> 
              </button>
            </div>

            {/* Scrollable Form Content */}
            <form onSubmit={handleSubmit} className="flex flex-col flex-1 overflow-hidden">
              <div className="flex-1 overflow-y-auto no-scrollbar p-6 space-y-4">
                <div className="grid grid-cols-2 gap-3.5">
                  <div className="space-y-1.5 col-span-2"> 
                    <label className="text-[8.5px] font-black text-slate-400 uppercase tracking-[0.2em] block ml-1">Product Image</label> 
                    <div className="flex gap-4 items-center">
                      <div className="w-14 h-14 bg-slate-50 dark:bg-slate-900 rounded-2xl flex items-center justify-center border border-slate-100 dark:border-slate-800 overflow-hidden shrink-0 shadow-sm">
                        {formData.img ? (
                          <img src={formData.img} alt="Preview" className="w-full h-full object-cover" />
                        ) : (
                          <Package className="w-5 h-5 text-slate-350" />
                        )}
                      </div>
                      <div className="flex-1 space-y-1.5">
                        <div className="flex items-center gap-2">
                          <input 
                            type="file" 
                            id="imageUpload" 
                            className="hidden" 
                            accept="image/*"
                            onChange={handleImageUpload}
                          />
                          <label 
                            htmlFor="imageUpload" 
                            className="inline-flex items-center px-3 py-1.5 bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-[8.5px] font-black text-slate-600 dark:text-slate-300 uppercase tracking-widest cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-700 transition-all shadow-sm"
                          >
                            Choose from Pictures
                          </label>
                        </div>
                        <div className="relative group">
                          <input 
                            className="w-full px-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-xl text-[10px] font-bold outline-none placeholder:text-slate-350 focus:ring-4 focus:ring-emerald-500/10 transition-all text-slate-700 dark:text-white" 
                            value={formData.img} 
                            onChange={(e) => setFormData({...formData, img: e.target.value})} 
                            placeholder="Or paste an image URL here..." 
                          /> 
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5"> 
                    <label className="text-[8.5px] font-black text-slate-400 uppercase tracking-[0.2em] block ml-1">Product Name</label> 
                    <div className="relative group">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-650">
                        <Tag className="w-4 h-4" />
                      </div>
                      <input 
                        className="w-full pl-11 pr-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-xl text-[11px] font-bold outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all text-slate-700 dark:text-white" 
                        value={formData.name} 
                        onChange={(e) => setFormData({...formData, name: e.target.value})} 
                        required 
                      /> 
                    </div>
                  </div>



                  <div className="space-y-1.5"> 
                    <label className="text-[8.5px] font-black text-slate-400 uppercase tracking-[0.2em] block ml-1">Purchase Price (₹)</label> 
                    <div className="relative group">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-650">
                        <Coins className="w-4 h-4" />
                      </div>
                      <input 
                        type="number" 
                        className="w-full pl-11 pr-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-xl text-[11px] font-bold outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all text-slate-700 dark:text-white" 
                        value={formData.purchasePrice} 
                        onChange={(e) => setFormData({...formData, purchasePrice: e.target.value})} 
                        required 
                      /> 
                    </div>
                  </div>

                  <div className="space-y-1.5"> 
                    <label className="text-[8.5px] font-black text-slate-400 uppercase tracking-[0.2em] block ml-1">Selling Price (₹)</label> 
                    <div className="relative group">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-650">
                        <TrendingUp className="w-4 h-4" />
                      </div>
                      <input 
                        type="number" 
                        className="w-full pl-11 pr-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-xl text-[11px] font-bold outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all text-slate-700 dark:text-white" 
                        value={formData.price} 
                        onChange={(e) => setFormData({...formData, price: e.target.value})} 
                        required 
                      /> 
                    </div>
                  </div>

                  <div className="space-y-1.5"> 
                    <label className="text-[8.5px] font-black text-slate-400 uppercase tracking-[0.2em] block ml-1">Quantity</label> 
                    <div className="relative group">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-650">
                        <Scale className="w-4 h-4" />
                      </div>
                      <input 
                        type="number" 
                        className="w-full pl-11 pr-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-xl text-[11px] font-bold outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all text-slate-700 dark:text-white" 
                        value={formData.qty} 
                        onChange={(e) => setFormData({...formData, qty: e.target.value})} 
                        required 
                      /> 
                    </div>
                  </div>

                  <div className="space-y-1.5"> 
                    <label className="text-[8.5px] font-black text-slate-400 uppercase tracking-[0.2em] block ml-1">Category</label> 
                    <div className="relative group">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-650">
                        <LayoutGrid className="w-4 h-4" />
                      </div>
                      <select 
                        className="w-full pl-11 pr-10 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-xl text-[11px] font-bold outline-none appearance-none focus:ring-4 focus:ring-emerald-500/10 transition-all text-slate-700 dark:text-white cursor-pointer" 
                        value={typeof formData.cat === 'object' ? formData.cat?.name : formData.cat} 
                        onChange={(e) => setFormData({...formData, cat: e.target.value})}
                      >
                        {categories.map(cat => (
                          <option key={cat.id || cat.name || cat} value={cat.name || cat}>
                            {cat.name || cat}
                          </option>
                        ))}
                      </select> 
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 w-6 h-6 bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-100 dark:border-slate-700 flex items-center justify-center pointer-events-none">
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5"> 
                    <label className="text-[8.5px] font-black text-slate-400 uppercase tracking-[0.2em] block ml-1">Unit Type</label> 
                    <div className="relative group">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-650">
                        <Activity className="w-4 h-4" />
                      </div>
                      <select 
                        className="w-full pl-11 pr-10 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-xl text-[11px] font-bold outline-none appearance-none focus:ring-4 focus:ring-emerald-500/10 transition-all text-slate-700 dark:text-white cursor-pointer" 
                        value={formData.unit} 
                        onChange={(e) => setFormData({...formData, unit: e.target.value})}
                      >
                        {['kg', 'Crate', 'Box', 'Packet', 'Unit'].map(u => <option key={u} value={u}>{u}</option>)}
                      </select> 
                      <div className="absolute right-4 top-1/2 -translate-y-1/2 w-6 h-6 bg-white dark:bg-slate-800 rounded-lg shadow-sm border border-slate-100 dark:border-slate-700 flex items-center justify-center pointer-events-none">
                        <ChevronDown className="w-3.5 h-3.5 text-slate-400" />
                      </div>
                    </div>
                  </div>

                  <div className="space-y-1.5"> 
                    <label className="text-[8.5px] font-black text-slate-400 uppercase tracking-[0.2em] block ml-1">Min Order Qty</label> 
                    <div className="relative group">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-emerald-650">
                        <ShoppingBasket className="w-4 h-4" />
                      </div>
                      <input 
                        type="number" 
                        step="any" 
                        className="w-full pl-11 pr-4 py-2 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-xl text-[11px] font-bold outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all text-slate-700 dark:text-white" 
                        value={formData.minOrderQty} 
                        onChange={(e) => setFormData({...formData, minOrderQty: e.target.value})} 
                        required 
                      /> 
                    </div>
                  </div>



                  {/* Product Active Status Switch */}
                  <div className="space-y-1 col-span-2 flex items-center justify-between p-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-xl">
                    <div>
                      <label className="text-[8.5px] font-black text-slate-900 dark:text-white uppercase tracking-[0.2em] block ml-1 leading-none mb-1">Product Active Status</label>
                      <p className="text-[8px] font-bold text-slate-450 dark:text-slate-500 uppercase tracking-wider block ml-1">Disabled products cannot be viewed or ordered by B2B customers</p>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer group">
                      <input 
                        type="checkbox" 
                        className="sr-only peer" 
                        checked={formData.enabled} 
                        onChange={(e) => setFormData({...formData, enabled: e.target.checked})} 
                      />
                      <div className="w-9 h-5 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-4 after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-[#114232]"></div>
                    </label>
                  </div>
                </div>
              </div>

              {/* Sticky Footer */}
              <div className="px-6 py-4 bg-slate-50/80 dark:bg-slate-800/50 border-t border-slate-100 dark:border-slate-800 flex gap-3 shrink-0">
                <button 
                  type="button" 
                  onClick={() => setShowAddModal(false)} 
                  className="flex-1 py-2.5 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-xl font-black text-[9px] uppercase tracking-widest text-slate-400 hover:text-slate-600 transition-all active:scale-95"
                >
                  Discard
                </button>
                <button 
                  type="submit" 
                  className="flex-[1.5] flex items-center justify-center gap-2 bg-[#114232] text-white py-2.5 rounded-xl font-black text-[9px] uppercase tracking-widest hover:bg-black transition-all shadow-lg active:scale-95 group"
                >
                  Confirm Product
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {selectedProduct && (
        <AdjustStockModal isOpen={isAdjustModalOpen} onClose={() => setIsAdjustModalOpen(false)} product={selectedProduct} onComplete={fetchProducts} />
      )}

      {showPurchaseModal && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-4 animate-in fade-in duration-300">
          <div className="bg-white w-full max-w-sm rounded-[2rem] shadow-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-50 flex justify-between items-center bg-emerald-50/30"> <h3 className="text-[12px] font-black text-slate-900 tracking-tighter uppercase">Purchase Entry</h3> <button onClick={() => setShowPurchaseModal(false)} className="p-2 text-slate-400 hover:bg-slate-100 rounded-lg transition-all"> <X className="w-4 h-4" /> </button> </div>
            <form onSubmit={handlePurchaseSubmit} className="p-6 space-y-4">
              <div className="space-y-1.5"> <label className="text-[8px] font-black text-slate-400 uppercase tracking-widest block ml-1">Product</label> <select className="w-full px-3 py-2.5 bg-slate-50 border border-slate-100 rounded-lg text-[11px] font-bold outline-none" value={purchaseData.productId} onChange={(e) => setPurchaseData({...purchaseData, productId: e.target.value})} required> <option value="">Choose product...</option> {products.map(p => <option key={p.id} value={p.id}>{p.name}</option>)} </select> </div>
              <button type="submit" className="w-full py-4 bg-slate-900 text-white rounded-xl font-black uppercase tracking-widest text-[9px] shadow-lg hover:bg-black transition-all">Record Purchase</button>
            </form>
          </div>
        </div>
      )}


      {showCategoryModal && (
        <div className="fixed inset-0 z-[1100] flex items-center justify-center bg-slate-900/60 backdrop-blur-md p-4 animate-in zoom-in duration-300">
          <div className="bg-white dark:bg-slate-900 w-full max-w-xl rounded-[2.5rem] shadow-2xl overflow-hidden border border-slate-100 dark:border-slate-800">
            <div className="px-8 py-6 border-b border-slate-50 dark:border-slate-800 flex justify-between items-center bg-slate-50/30">
              <div>
                <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tighter uppercase">Category Registry</h3>
                <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">Manage global product classifications</p>
              </div>
              <button onClick={() => setShowCategoryModal(false)} className="p-2 text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl"> <X className="w-5 h-5" /> </button>
            </div>
            
            <div className="p-8 space-y-8">
              {/* Add Category Form */}
              <form onSubmit={handleAddCategory} className="space-y-4">
                <div className="flex gap-3">
                  <div className="flex-1">
                    <input 
                      className="w-full px-5 py-4 bg-[#f3f6f5] dark:bg-slate-800 border-none rounded-2xl text-sm font-bold outline-none focus:ring-2 focus:ring-emerald-500/20 transition-all" 
                      value={newCategory} 
                      onChange={(e) => setNewCategory(e.target.value)} 
                      placeholder="New category name..."
                      required 
                    />
                  </div>
                  <button type="submit" className="px-8 bg-[#114232] text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-black shadow-lg transition-all active:scale-95">
                    Register
                  </button>
                </div>
                
                {/* Image Upload */}
                <div className="flex items-center gap-4">
                  <label className="flex items-center gap-2 px-4 py-3 bg-[#f3f6f5] dark:bg-slate-800 rounded-xl cursor-pointer hover:bg-emerald-50 dark:hover:bg-slate-700 transition-colors">
                    <Upload className="w-4 h-4 text-emerald-600" />
                    <span className="text-xs font-bold text-slate-600 dark:text-slate-300">Upload Image</span>
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => {
                      const file = e.target.files[0];
                      if (file) {
                        setNewCategoryFile(file);
                        const reader = new FileReader();
                        reader.onloadend = () => setNewCategoryImage(reader.result);
                        reader.readAsDataURL(file);
                      }
                    }} />
                  </label>
                  {newCategoryImage && (
                    <div className="relative w-12 h-12 rounded-xl overflow-hidden border border-emerald-100">
                      <img src={newCategoryImage} alt="Preview" className="w-full h-full object-cover" />
                      <button type="button" onClick={() => {
                        setNewCategoryImage('');
                        setNewCategoryFile(null);
                      }} className="absolute top-0 right-0 p-0.5 bg-black/50 text-white hover:bg-red-500 transition-colors">
                        <X className="w-3 h-3" />
                      </button>
                    </div>
                  )}
                </div>
              </form>

              {/* Category List */}
              <div className="space-y-3">
                <label className="text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] block ml-1 mb-2">Existing Classifications</label>
                <div className="grid grid-cols-2 gap-3">
                  {categories.map((cat, i) => (
                    <div key={cat.id || i} className="group flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800/50 rounded-2xl border border-transparent hover:border-emerald-100 dark:hover:border-emerald-900/30 transition-all">
                      <div className="flex items-center gap-3">
                        <div className="w-10 h-10 rounded-xl bg-white dark:bg-slate-800 shadow-sm flex items-center justify-center overflow-hidden border border-slate-100 dark:border-slate-700">
                          {cat.image_url ? (
                            <img src={cat.image_url.startsWith('http') ? cat.image_url : `http://localhost:5055${cat.image_url}`} alt={cat.name} className="w-full h-full object-cover" />
                          ) : (
                            <Layers className="w-4 h-4 text-emerald-600/50" />
                          )}
                        </div>
                        <span className="text-sm font-bold text-slate-700 dark:text-slate-200">{cat.name || cat}</span>
                      </div>
                      <button 
                        onClick={async () => {
                          const token = localStorage.getItem('admin_token');
                          await fetch(`http://localhost:5055/api/categories/${cat.id}`, { 
                            method: 'DELETE', 
                            headers: { 'Authorization': `Bearer ${token}` } 
                          });
                          fetchCategories();
                        }}
                        className="p-2 text-slate-300 hover:text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-all"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            </div>

            <div className="px-8 py-6 bg-slate-50/50 dark:bg-slate-800/30 border-t border-slate-50 dark:border-slate-800 flex justify-end">
              <button onClick={() => setShowCategoryModal(false)} className="px-8 py-3 text-[10px] font-black text-slate-500 uppercase tracking-widest hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-all">Close Console</button>
            </div>
          </div>
        </div>
      )}

      {notification && (
        <div className="fixed bottom-8 right-8 z-[2000] animate-in slide-in-from-bottom-5 duration-500">
          <div className={`px-6 py-4 rounded-2xl shadow-2xl flex items-center gap-3 border ${notification.type === 'error' ? 'bg-red-50 border-red-100 text-red-600' : 'bg-emerald-50 border-emerald-100 text-emerald-600'}`}>
            {notification.type === 'error' ? <X className="w-5 h-5" /> : <CheckCircle2 className="w-5 h-5" />}
            <span className="text-[11px] font-black uppercase tracking-widest">{notification.message}</span>
          </div>
        </div>
      )}
      {deleteConfirm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="w-full max-w-sm bg-white dark:bg-slate-900 rounded-[2rem] border border-slate-100 dark:border-slate-800 shadow-2xl overflow-hidden text-center p-8 animate-in zoom-in-95 duration-200">
            <div className="w-16 h-16 bg-red-50 dark:bg-red-900/20 rounded-2xl flex items-center justify-center mx-auto mb-6 shadow-sm border border-red-100 dark:border-red-900/30">
              <AlertTriangle className="w-8 h-8 text-red-500" />
            </div>
            <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tighter mb-2">Delete Product</h3>
            <p className="text-xs font-bold text-slate-500 dark:text-slate-400 mb-8 px-4">Are you sure you want to delete this product? This action cannot be undone.</p>
            <div className="flex gap-3">
              <button 
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 py-3 bg-slate-50 hover:bg-slate-100 dark:bg-slate-800 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-xl font-black uppercase tracking-widest text-[10px] transition-colors"
              >
                Cancel
              </button>
              <button 
                onClick={handleDeleteProduct}
                className="flex-1 py-3 bg-red-500 hover:bg-red-600 text-white rounded-xl font-black uppercase tracking-widest text-[10px] transition-colors shadow-lg shadow-red-500/25"
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}

    </div>
  );
};

export default Inventory;
