import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Phone, Mail, MapPin, Calendar, ShoppingCart, Wallet, TrendingUp, XCircle, ArrowLeft, Trash2 } from 'lucide-react';
import ConfirmModal from '../components/ConfirmModal';

const API_URL = 'http://localhost:5055/api/partners';

const getImageUrl = (url) => {
  if (!url) return null;
  if (url.startsWith('http') || url.startsWith('data:')) return url;
  return `data:image/jpeg;base64,${url}`;
};

const PartnerDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [fullScreenPhoto, setFullScreenPhoto] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  useEffect(() => {
    const fetchDetails = async () => {
      try {
        const response = await fetch(`${API_URL}/${id}/details`, {
          headers: {
            'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
          }
        });
        if (response.ok) {
          const data = await response.json();
          setDetails(data);
        } else {
          setError('Failed to load partner details.');
        }
      } catch (err) {
        console.error(err);
        setError('Error connecting to server.');
      } finally {
        setLoading(false);
      }
    };
    fetchDetails();
  }, [id]);

  const handleDelete = () => {
    setShowDeleteConfirm(true);
  };

  const executeDelete = async () => {
    try {
      const response = await fetch(`${API_URL}/${id}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${localStorage.getItem('admin_token')}`
        }
      });
      if (response.ok) {
        setShowDeleteConfirm(false);
        navigate('/partners');
      } else {
        alert('Failed to delete partner.');
        setShowDeleteConfirm(false);
      }
    } catch (err) {
      console.error(err);
      alert('Error connecting to server.');
      setShowDeleteConfirm(false);
    }
  };

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center h-96">
        <div className="w-8 h-8 border-4 border-[#006e2f]/20 border-t-[#006e2f] rounded-full animate-spin mb-4" />
        <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Loading Details...</p>
      </div>
    );
  }

  if (error || !details) {
    return (
      <div className="p-8 text-center">
        <p className="text-red-500">{error || 'Partner not found'}</p>
        <button onClick={() => navigate('/partners')} className="mt-4 text-[10px] font-black uppercase underline">Go Back</button>
      </div>
    );
  }

  const { partner, metrics, orders } = details;

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-10">
      <div className="flex items-center gap-4">
        <button 
          onClick={() => navigate('/partners')}
          className="p-2 bg-white dark:bg-slate-900 rounded-xl shadow-sm text-slate-400 hover:text-slate-600 border border-slate-100 dark:border-slate-800 transition-all"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>
        <div>
          <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tighter">Partner Profile</h2>
          <p className="text-slate-400 text-sm font-bold tracking-widest">Detailed view of partner metrics and history</p>
        </div>
      </div>

      <div className="w-full bg-white dark:bg-slate-900 rounded-[3rem] overflow-hidden shadow-sm border border-slate-100 dark:border-slate-800">
        <div className="p-8 border-b border-emerald-100 dark:border-emerald-900/30 flex items-center justify-between bg-gradient-to-r from-[#006e2f]/5 to-emerald-50/50 dark:from-[#006e2f]/20 dark:to-emerald-900/10">
          <div className="flex items-center gap-4">
            <div 
              className={`w-20 h-20 rounded-[1.5rem] flex items-center justify-center border-4 border-white dark:border-slate-800 shadow-lg overflow-hidden flex-shrink-0 ${partner.image_url ? 'cursor-pointer hover:opacity-80 transition-opacity bg-emerald-50 dark:bg-emerald-900/20' : 'bg-emerald-500 text-white'}`}
              onClick={() => partner.image_url && setFullScreenPhoto(getImageUrl(partner.image_url))}
            >
              {partner.image_url ? (
                <img src={getImageUrl(partner.image_url)} alt={partner.name} className="w-full h-full object-cover" />
              ) : (
                <span className="font-black text-2xl">
                  {(partner.shop_name || partner.name).split(' ').map(n => n[0]).join('').toUpperCase().slice(0, 2)}
                </span>
              )}
            </div>
            <div>
              <h3 className="text-3xl font-black text-slate-900 dark:text-white tracking-tighter">{partner.shop_name || partner.name}</h3>
              <div className="flex items-center gap-3 mt-2">
                <span className="text-xs text-slate-400 font-black uppercase tracking-widest">{partner.partner_id}</span>
                <div className="w-1.5 h-1.5 rounded-full bg-slate-200" />
                <span className="text-xs text-emerald-600 font-black uppercase tracking-widest">{partner.type}</span>
              </div>
            </div>
          </div>
          <button 
            onClick={handleDelete}
            className="flex items-center gap-2 px-4 py-2 border-2 border-red-100 hover:bg-red-50 text-red-600 rounded-xl transition-all shadow-sm"
          >
            <Trash2 className="w-4 h-4" />
            <span className="text-[10px] font-black uppercase tracking-widest">Delete Partner</span>
          </button>
        </div>

        <div className="p-8 grid grid-cols-1 md:grid-cols-3 gap-8">
          {/* Stats Sidebar */}
          <div className="space-y-6">
            <div className="p-6 bg-emerald-50/50 dark:bg-emerald-900/10 rounded-[2rem] border border-emerald-100/50 dark:border-emerald-800/30">
              <p className="text-[10px] font-black text-emerald-600/70 dark:text-emerald-400/70 uppercase tracking-widest mb-4">Partner Metrics</p>
              <div className="space-y-4">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-emerald-600 dark:text-emerald-400">
                    <ShoppingCart className="w-4 h-4" />
                    <span className="text-[10px] font-bold uppercase tracking-widest">Total Orders</span>
                  </div>
                  <span className="text-sm font-black text-slate-900 dark:text-white">{metrics.total_orders}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-slate-500">
                    <Wallet className="w-4 h-4" />
                    <span className="text-[10px] font-bold uppercase tracking-widest">Total Value</span>
                  </div>
                  <span className="text-sm font-black text-emerald-600">₹{metrics.total_spent.toLocaleString()}</span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-amber-500">
                    <TrendingUp className="w-4 h-4" />
                    <span className="text-[10px] font-bold uppercase tracking-widest">Loyalty Pts</span>
                  </div>
                  <span className="text-sm font-black text-amber-600">{metrics.loyalty_points || partner.loyalty_points || 0}</span>
                </div>
              </div>
            </div>

            <div className="space-y-3">
              <div className="flex items-center gap-3 px-4 py-3 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl hover:border-emerald-200 transition-colors shadow-sm">
                <Phone className="w-4 h-4 text-[#006e2f]" />
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">{partner.phone}</span>
              </div>
              <div className="flex items-center gap-3 px-4 py-3 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl hover:border-emerald-200 transition-colors shadow-sm">
                <Mail className="w-4 h-4 text-[#006e2f]" />
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">{partner.email || 'N/A'}</span>
              </div>
              <div className="flex items-center gap-3 px-4 py-3 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl hover:border-emerald-200 transition-colors shadow-sm">
                <MapPin className="w-4 h-4 text-[#006e2f]" />
                <span className="text-[11px] font-bold text-slate-600 dark:text-slate-300">{partner.location}</span>
              </div>
              {partner.business_name && (
                <div className="flex items-center gap-3 px-4 py-3 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl">
                  <div className="w-4 h-4 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                    <span className="text-[8px] font-black text-slate-400">BN</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">Legal Name</span>
                    <span className="text-[11px] font-bold text-slate-600">{partner.business_name}</span>
                  </div>
                </div>
              )}
              {partner.referral_code && (
                <div className="flex items-center gap-3 px-4 py-3 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-xl">
                  <div className="w-4 h-4 rounded-full bg-slate-100 dark:bg-slate-800 flex items-center justify-center">
                    <span className="text-[8px] font-black text-slate-400">REF</span>
                  </div>
                  <div className="flex flex-col">
                    <span className="text-[9px] font-black uppercase tracking-widest text-slate-400">Referral</span>
                    <span className="text-[11px] font-bold text-slate-600">{partner.referral_code}</span>
                  </div>
                </div>
              )}
              {partner.aadhaar_url && (
                <div className="mt-4 p-4 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl hover:border-emerald-200 transition-all shadow-sm">
                  <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Aadhaar Card Document</p>
                  <div 
                    className="aspect-[3/2] w-full rounded-xl border-2 border-dashed border-slate-200 dark:border-slate-700 overflow-hidden cursor-pointer hover:opacity-90 transition-opacity relative group"
                    onClick={() => setFullScreenPhoto(getImageUrl(partner.aadhaar_url))}
                  >
                    <img 
                      src={getImageUrl(partner.aadhaar_url)} 
                      alt="Aadhaar Card" 
                      className="w-full h-full object-cover"
                    />
                    <div className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <span className="text-white text-xs font-bold uppercase tracking-widest">View Document</span>
                    </div>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Order History */}
          <div className="md:col-span-2 space-y-6">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-black text-slate-900 dark:text-white uppercase tracking-widest">Purchase History</h4>
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest">{orders.length} Records</span>
            </div>

            <div className="space-y-3 max-h-[350px] overflow-y-auto pr-2 custom-scrollbar">
              {orders.length === 0 ? (
                <div className="py-20 text-center bg-blue-50/30 dark:bg-blue-900/10 rounded-[2rem] border-2 border-dashed border-blue-100 dark:border-blue-900/30">
                  <p className="text-[10px] font-black text-blue-400 dark:text-blue-500 uppercase tracking-widest">No order history available</p>
                </div>
              ) : (
                orders.map((order) => (
                  <div key={order.id} className="p-4 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl hover:border-emerald-200 dark:hover:border-emerald-900/50 transition-all flex items-center justify-between group">
                    <div className="flex items-center gap-4">
                      <div className="w-10 h-10 bg-slate-50 dark:bg-slate-800 rounded-xl flex items-center justify-center">
                        <Calendar className="w-4 h-4 text-slate-400" />
                      </div>
                      <div>
                        <p className="text-[11px] font-black text-slate-900 dark:text-white uppercase tracking-tight">{order.order_id}</p>
                        <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">{new Date(order.created_at).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-black text-slate-900 dark:text-white tracking-tighter">₹{parseFloat(order.total_amount).toLocaleString()}</p>
                      <span className={`text-[8px] font-black uppercase tracking-widest px-2 py-0.5 rounded-full ${
                        order.status === 'Delivered' ? 'bg-emerald-50 text-emerald-600' : 'bg-amber-50 text-amber-600'
                      }`}>
                        {order.status}
                      </span>
                    </div>
                  </div>
                ))
              )}
            </div>

          </div>
        </div>
      </div>

      {/* Full Screen Photo Lightbox */}
      {fullScreenPhoto && (
        <div 
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/90 backdrop-blur-md animate-in fade-in duration-300"
          onClick={() => setFullScreenPhoto(null)}
        >
          <div className="relative max-w-5xl w-full max-h-screen p-4 flex flex-col items-center justify-center">
            <button 
              onClick={() => setFullScreenPhoto(null)}
              className="absolute top-4 right-4 md:top-8 md:right-8 p-3 bg-white/10 hover:bg-white/20 text-white rounded-full backdrop-blur-md transition-all"
            >
              <XCircle className="w-8 h-8" />
            </button>
            <img 
              src={fullScreenPhoto} 
              alt="Partner Shop" 
              className="max-w-full max-h-[85vh] object-contain rounded-2xl shadow-2xl"
              onClick={(e) => e.stopPropagation()}
            />
          </div>
        </div>
      )}

      <ConfirmModal 
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={executeDelete}
        title="Delete Partner Profile?"
        message="Are you sure you want to delete this partner profile? This action cannot be undone."
        confirmText="Delete Profile"
        type="danger"
      />
    </div>
  );
};

export default PartnerDetails;
