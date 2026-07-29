import React, { useState, useEffect } from 'react';
import { Megaphone, Plus, Trash2, Edit, CheckCircle, XCircle, Image as ImageIcon, X } from 'lucide-react';

const Banners = () => {
  const [banners, setBanners] = useState([]);
  const [showModal, setShowModal] = useState(false);
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    id: null,
    title: '',
    description: '',
    bannerType: 'MAIN',
    redirectType: 'CATEGORY',
    redirectId: '',
    priority: 1,
    startDate: '',
    endDate: '',
    isActive: true,
    sendNotification: false,
    file: null,
    previewUrl: ''
  });

  useEffect(() => {
    fetchBanners();
  }, []);

  const fetchBanners = async () => {
    try {
      const token = localStorage.getItem('admin_token');
      const res = await fetch('http://localhost:5055/api/banners/admin', {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        setBanners(await res.json());
      }
    } catch (e) {
      console.error(e);
    }
  };

  const handleImageChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => {
        setFormData({ ...formData, file, previewUrl: reader.result });
      };
      reader.readAsDataURL(file);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    const token = localStorage.getItem('admin_token');
    try {
      let imageUrl = formData.previewUrl;
      
      if (formData.file) {
        const uploadData = new FormData();
        uploadData.append('image', formData.file);
        const uploadRes = await fetch('http://localhost:5055/api/uploads/banner', {
          method: 'POST',
          headers: { 'Authorization': `Bearer ${token}` },
          body: uploadData
        });
        if (uploadRes.ok) {
          const upJson = await uploadRes.json();
          imageUrl = upJson.url;
        } else {
          throw new Error('Failed to upload image');
        }
      }

      const payload = {
        title: formData.bannerType === 'SMALL' ? (formData.title || 'Small Banner') : formData.title,
        description: formData.description,
        bannerType: formData.bannerType,
        imageUrl: imageUrl,
        redirectType: formData.redirectType,
        redirectId: formData.redirectId,
        priority: formData.priority,
        startDate: formData.startDate || null,
        endDate: formData.endDate || null,
        isActive: formData.isActive,
        sendNotification: formData.sendNotification
      };

      const url = formData.id ? `http://localhost:5055/api/banners/admin/${formData.id}` : 'http://localhost:5055/api/banners/admin';
      const method = formData.id ? 'PUT' : 'POST';

      const res = await fetch(url, {
        method,
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify(payload)
      });

      if (res.ok) {
        setShowModal(false);
        fetchBanners();
        resetForm();
      } else {
        alert('Failed to save banner');
      }
    } catch (err) {
      console.error(err);
      alert('Error saving banner');
    } finally {
      setLoading(false);
    }
  };

  const handleDelete = async (id) => {
    if (!confirm('Are you sure you want to delete this banner?')) return;
    const token = localStorage.getItem('admin_token');
    try {
      const res = await fetch(`http://localhost:5055/api/banners/admin/${id}`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token}` }
      });
      if (res.ok) {
        fetchBanners();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const handleToggleActive = async (banner) => {
    const token = localStorage.getItem('admin_token');
    try {
      const res = await fetch(`http://localhost:5055/api/banners/admin/${banner.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ ...banner, isActive: !banner.is_active })
      });
      if (res.ok) {
        fetchBanners();
      }
    } catch (err) {
      console.error(err);
    }
  };

  const resetForm = () => {
    setFormData({
      id: null, title: '', description: '', bannerType: 'MAIN', redirectType: 'CATEGORY',
      redirectId: '', priority: 1, startDate: '', endDate: '', isActive: true, sendNotification: false, file: null, previewUrl: ''
    });
  };

  const openEdit = (banner) => {
    setFormData({
      id: banner.id,
      title: banner.title,
      description: banner.description || '',
      bannerType: banner.banner_type,
      redirectType: banner.redirect_type || 'CATEGORY',
      redirectId: banner.redirect_id || '',
      priority: banner.priority || 1,
      startDate: banner.start_date ? banner.start_date.split('T')[0] : '',
      endDate: banner.end_date ? banner.end_date.split('T')[0] : '',
      isActive: banner.is_active,
      sendNotification: false,
      file: null,
      previewUrl: banner.image_url.startsWith('http') ? banner.image_url : `http://localhost:5055${banner.image_url}`
    });
    setShowModal(true);
  };

  const renderBannerList = (type) => {
    const list = banners.filter(b => b.banner_type === type);
    return (
      <div className="grid grid-cols-1 gap-6">
        {list.map(banner => (
          <div key={banner.id} className="bg-white dark:bg-slate-800 rounded-2xl border border-slate-100 dark:border-slate-700 p-6 flex flex-col md:flex-row gap-6 items-center shadow-sm">
            <div className={`rounded-xl overflow-hidden bg-slate-100 dark:bg-slate-900 border border-slate-200 dark:border-slate-700 flex-shrink-0 flex items-center justify-center ${type === 'MAIN' ? 'w-full md:w-96 h-32' : 'w-full md:w-64 h-24'}`}>
              <img src={banner.image_url.startsWith('http') ? banner.image_url : `http://localhost:5055${banner.image_url}`} alt={banner.title} className="w-full h-full object-cover" />
            </div>
            
            <div className="flex-1 w-full space-y-2">
              <div className="flex items-start justify-between">
                <div>
                  <h3 className="text-lg font-bold text-slate-900 dark:text-white">{banner.title}</h3>
                  <p className="text-sm text-slate-500">{banner.description}</p>
                </div>
                <span className={`px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${banner.is_active ? 'bg-emerald-100 text-emerald-700 dark:bg-emerald-900/30 dark:text-emerald-400' : 'bg-slate-100 text-slate-600 dark:bg-slate-800 dark:text-slate-400'}`}>
                  {banner.is_active ? 'Active' : 'Inactive'}
                </span>
              </div>
              <div className="grid grid-cols-2 text-sm text-slate-500 gap-y-1">
                <div><strong>Redirect:</strong> {banner.redirect_type} {banner.redirect_id && `(${banner.redirect_id})`}</div>
                <div><strong>Priority:</strong> {banner.priority}</div>
                <div><strong>Starts:</strong> {banner.start_date ? new Date(banner.start_date).toLocaleDateString() : 'Immediate'}</div>
                <div><strong>Ends:</strong> {banner.end_date ? new Date(banner.end_date).toLocaleDateString() : 'Never'}</div>
              </div>
            </div>

            <div className="flex md:flex-col gap-2 w-full md:w-auto">
              <button onClick={() => handleToggleActive(banner)} className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-medium text-sm border border-slate-200 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                {banner.is_active ? <XCircle className="w-4 h-4 text-orange-500" /> : <CheckCircle className="w-4 h-4 text-emerald-500" />}
                <span className="hidden md:inline">{banner.is_active ? 'Disable' : 'Enable'}</span>
              </button>
              <button onClick={() => openEdit(banner)} className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-medium text-sm bg-[#0a4a34] text-white hover:bg-emerald-800 transition-colors">
                <Edit className="w-4 h-4" /> <span className="hidden md:inline">Edit</span>
              </button>
              <button onClick={() => handleDelete(banner.id)} className="flex-1 flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-medium text-sm text-red-600 border border-red-100 dark:border-red-900/30 hover:bg-red-50 dark:hover:bg-red-900/20 transition-colors">
                <Trash2 className="w-4 h-4" /> <span className="hidden md:inline">Delete</span>
              </button>
            </div>
          </div>
        ))}
        {list.length === 0 && (
          <div className="text-center py-12 text-slate-400">
            <ImageIcon className="w-12 h-12 mx-auto opacity-20 mb-3" />
            <p>No {type.toLowerCase()} banners uploaded yet.</p>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="space-y-8 pb-20 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row gap-4 items-start md:items-center justify-between">
        <div className="flex-1">
          <h2 className="text-3xl font-black tracking-tight text-slate-900 dark:text-white mb-2">Banner Management</h2>
          <p className="text-slate-400 text-sm font-bold tracking-widest">Manage home screen promotional banners for the customer app.</p>
        </div>
        <button 
          onClick={() => { resetForm(); setShowModal(true); }}
          className="flex items-center gap-2 px-5 py-2.5 bg-[#0a4a34] text-white rounded-xl font-bold tracking-wide hover:bg-emerald-800 shadow-lg transition-all"
        >
          <Plus className="w-5 h-5" />
          Upload Banner
        </button>
      </div>

      <div className="space-y-12">
        <section>
          <div className="flex items-center gap-3 mb-6">
            <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200">Main Promotional Banners</h3>
            <span className="px-2.5 py-1 bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 text-xs font-bold rounded-md uppercase">1200 x 400 px</span>
          </div>
          {renderBannerList('MAIN')}
        </section>

        <section>
          <div className="flex items-center gap-3 mb-6">
            <h3 className="text-xl font-bold text-slate-800 dark:text-slate-200">Small Offer Banners</h3>
            <span className="px-2.5 py-1 bg-purple-100 text-purple-700 dark:bg-purple-900/30 dark:text-purple-400 text-xs font-bold rounded-md uppercase">300 x 120 px</span>
          </div>
          {renderBannerList('SMALL')}
        </section>
      </div>

      {showModal && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center bg-black/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-3xl rounded-3xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
            <div className="px-8 py-5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between bg-slate-50 dark:bg-slate-800/50">
              <h3 className="text-xl font-bold text-slate-900 dark:text-white">
                {formData.id ? 'Edit Banner' : 'Upload New Banner'}
              </h3>
              <button onClick={() => setShowModal(false)} className="p-2 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors">
                <X className="w-5 h-5 text-slate-500" />
              </button>
            </div>
            
            <form onSubmit={handleSubmit} className="p-8 overflow-y-auto flex-1 space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                
                {/* Left Column */}
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Banner Type</label>
                    <select 
                      value={formData.bannerType}
                      onChange={e => setFormData({...formData, bannerType: e.target.value})}
                      className="w-full border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800 rounded-xl p-3 outline-none focus:ring-2 focus:ring-[#0a4a34] dark:text-white"
                    >
                      <option value="MAIN">Main Promotional Banner (1200x400)</option>
                      <option value="SMALL">Small Offer Banner (300x120)</option>
                    </select>
                  </div>

                  {formData.bannerType !== 'SMALL' && (
                    <div>
                      <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Banner Title</label>
                      <input 
                        type="text" 
                        required
                        placeholder="e.g. Fresh Vegetable Offer"
                        value={formData.title}
                        onChange={e => setFormData({...formData, title: e.target.value})}
                        className="w-full border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl p-3 outline-none focus:ring-2 focus:ring-[#0a4a34] dark:text-white"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Description</label>
                    <input 
                      type="text" 
                      placeholder="e.g. Up to 50% OFF"
                      value={formData.description}
                      onChange={e => setFormData({...formData, description: e.target.value})}
                      className="w-full border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl p-3 outline-none focus:ring-2 focus:ring-[#0a4a34] dark:text-white"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Redirect Type</label>
                      <select 
                        value={formData.redirectType}
                        onChange={e => setFormData({...formData, redirectType: e.target.value})}
                        className="w-full border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl p-3 outline-none focus:ring-2 focus:ring-[#0a4a34] dark:text-white"
                      >
                        <option value="CATEGORY">Category</option>
                        <option value="PRODUCT">Product</option>
                        <option value="COUPON">Coupon</option>
                        <option value="URL">External URL</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Target ID / Link</label>
                      <input 
                        type="text" 
                        placeholder="e.g. vegetables, SAVE100"
                        value={formData.redirectId}
                        onChange={e => setFormData({...formData, redirectId: e.target.value})}
                        className="w-full border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl p-3 outline-none focus:ring-2 focus:ring-[#0a4a34] dark:text-white"
                      />
                    </div>
                  </div>
                </div>

                {/* Right Column */}
                <div className="space-y-6">
                  <div>
                    <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Banner Image</label>
                    <div className="border-2 border-dashed border-slate-200 dark:border-slate-700 rounded-2xl p-4 flex flex-col items-center justify-center bg-slate-50 dark:bg-slate-800/50 relative overflow-hidden group min-h-[160px]">
                      {formData.previewUrl ? (
                        <>
                          <img src={formData.previewUrl} alt="Preview" className="w-full h-full object-cover absolute inset-0 opacity-80 group-hover:opacity-40 transition-opacity" />
                          <div className="relative z-10 flex flex-col items-center opacity-0 group-hover:opacity-100 transition-opacity">
                            <ImageIcon className="w-8 h-8 text-white drop-shadow-md mb-2" />
                            <span className="text-white font-bold drop-shadow-md">Change Image</span>
                          </div>
                        </>
                      ) : (
                        <>
                          <ImageIcon className="w-8 h-8 text-slate-400 mb-2" />
                          <span className="text-slate-500 text-sm font-medium">Click to upload banner</span>
                        </>
                      )}
                      <input 
                        type="file" 
                        accept="image/*" 
                        required={!formData.id && !formData.previewUrl}
                        onChange={handleImageChange}
                        className="absolute inset-0 w-full h-full opacity-0 cursor-pointer z-20"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Start Date</label>
                      <input 
                        type="date" 
                        value={formData.startDate}
                        onChange={e => setFormData({...formData, startDate: e.target.value})}
                        className="w-full border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl p-3 outline-none focus:ring-2 focus:ring-[#0a4a34] dark:text-white"
                      />
                    </div>
                    <div>
                      <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">End Date</label>
                      <input 
                        type="date" 
                        value={formData.endDate}
                        onChange={e => setFormData({...formData, endDate: e.target.value})}
                        className="w-full border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl p-3 outline-none focus:ring-2 focus:ring-[#0a4a34] dark:text-white"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="block text-sm font-bold text-slate-700 dark:text-slate-300 mb-2">Priority</label>
                      <input 
                        type="number" 
                        min="1"
                        value={formData.priority}
                        onChange={e => setFormData({...formData, priority: parseInt(e.target.value) || 1})}
                        className="w-full border border-slate-200 dark:border-slate-700 bg-transparent rounded-xl p-3 outline-none focus:ring-2 focus:ring-[#0a4a34] dark:text-white"
                      />
                    </div>
                    <div className="flex flex-col justify-end pb-3 space-y-3">
                      <label className="flex items-center gap-3 cursor-pointer">
                        <input 
                          type="checkbox" 
                          checked={formData.isActive}
                          onChange={e => setFormData({...formData, isActive: e.target.checked})}
                          className="w-5 h-5 rounded border-slate-300 text-[#0a4a34] focus:ring-[#0a4a34]"
                        />
                        <span className="font-bold text-slate-700 dark:text-slate-300">Active Status</span>
                      </label>
                      <label className="flex items-center gap-3 cursor-pointer">
                        <input 
                          type="checkbox" 
                          checked={formData.sendNotification || false}
                          onChange={e => setFormData({...formData, sendNotification: e.target.checked})}
                          className="w-5 h-5 rounded border-slate-300 text-[#0a4a34] focus:ring-[#0a4a34]"
                        />
                        <span className="font-bold text-slate-700 dark:text-slate-300">Send App Notification</span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              <div className="pt-6 border-t border-slate-100 dark:border-slate-800 flex justify-end gap-4">
                <button 
                  type="button" 
                  onClick={() => setShowModal(false)}
                  className="px-6 py-3 rounded-xl font-bold text-slate-600 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 transition-colors"
                >
                  Cancel
                </button>
                <button 
                  type="submit" 
                  disabled={loading}
                  className="px-6 py-3 rounded-xl font-bold text-white bg-[#0a4a34] hover:bg-emerald-800 transition-colors shadow-lg disabled:opacity-50 flex items-center gap-2"
                >
                  {loading ? 'Saving...' : (formData.id ? 'Update Banner' : 'Publish Banner')}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default Banners;
