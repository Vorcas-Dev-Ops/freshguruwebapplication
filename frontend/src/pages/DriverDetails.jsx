import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { Phone, Mail, MapPin, Calendar, Truck, TrendingUp, XCircle, ArrowLeft, Trash2, CheckCircle, Package, FileText, Clock, X, Star, Wallet, Plus, List, Download, Ban } from 'lucide-react';
import ConfirmModal from '../components/ConfirmModal';

const API_URL = 'http://localhost:5055/api/drivers';

const DriverDetails = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const [details, setDetails] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [fullScreenPhoto, setFullScreenPhoto] = useState(null);
  const [showDeleteModal, setShowDeleteModal] = useState(false);

  useEffect(() => {
    const fetchDetails = async () => {
      try {
        const response = await fetch(`${API_URL}/${id}/details`);
        if (response.ok) {
          const data = await response.json();
          setDetails(data);
        } else {
          setError('Failed to load driver details.');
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
        <p className="text-red-500">{error || 'Driver not found'}</p>
        <button onClick={() => navigate('/delivery')} className="mt-4 text-[10px] font-black uppercase underline">Go Back</button>
      </div>
    );
  }

  const { driver, metrics, orders } = details;

  return (
    <div className="space-y-6 animate-in fade-in duration-300 pb-10">
      
      {/* TOP SECTION: Profile & Documents */}
      <div className="flex items-center justify-between mb-4">
        <button onClick={() => navigate('/delivery')} className="flex items-center gap-2 text-slate-500 hover:text-slate-800 dark:hover:text-white transition-colors">
          <ArrowLeft className="w-5 h-5" />
          <span className="text-sm font-bold uppercase tracking-widest">Back to Delivery</span>
        </button>
      </div>
      <div className="bg-white dark:bg-slate-900 rounded-[1.5rem] border border-slate-100 dark:border-slate-800 p-8 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] flex flex-col xl:flex-row items-start xl:items-center justify-between gap-8 relative overflow-hidden">
        
        {/* Left: Avatar & Info */}
        <div className="flex flex-col sm:flex-row items-start sm:items-center gap-8 w-full xl:w-auto relative z-10">
          <div 
            className={`w-36 h-36 rounded-full flex items-center justify-center shadow-sm overflow-hidden flex-shrink-0 ${driver.image_url ? 'cursor-pointer hover:opacity-80 transition-opacity bg-emerald-50 dark:bg-emerald-900/20' : 'bg-[#e8f5e9] text-[#2e7d32]'}`}
            onClick={() => driver.image_url && setFullScreenPhoto(driver.image_url)}
          >
            {driver.image_url ? (
              <img src={driver.image_url} alt={driver.name} className="w-full h-full object-cover" />
            ) : (
              <svg className="w-20 h-20 text-[#4caf50]" viewBox="0 0 24 24" fill="currentColor">
                <path d="M12 12c2.21 0 4-1.79 4-4s-1.79-4-4-4-4 1.79-4 4 1.79 4 4 4zm0 2c-2.67 0-8 1.34-8 4v2h16v-2c0-2.66-5.33-4-8-4z" />
              </svg>
            )}
          </div>
          
          <div className="space-y-4">
            <div className="flex items-center gap-4">
              <h3 className="text-3xl font-bold text-slate-800 dark:text-white tracking-tight">{driver.name}</h3>
              <span className={`flex items-center gap-2 px-3 py-1.5 rounded-md text-[11px] font-bold tracking-wide ${driver.status === 'Active' ? 'bg-[#e8f5e9] text-[#2e7d32]' : 'bg-slate-100 text-slate-600'}`}>
                <div className={`w-2 h-2 rounded-full ${driver.status === 'Active' ? 'bg-[#4caf50]' : 'bg-slate-400'}`} />
                {driver.status}
              </span>
            </div>
            
            <p className="text-[15px] font-bold text-slate-600 dark:text-slate-400">{driver.driver_id}</p>
            
            <div className="space-y-2.5 mt-2 text-[13px] font-medium text-slate-600 dark:text-slate-400">
              <div className="flex items-center gap-3">
                <Calendar className="w-4 h-4 text-[#4caf50]" />
                <span>Joined {new Date(driver.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}</span>
              </div>
              <div className="flex items-center gap-3">
                <Phone className="w-4 h-4 text-[#4caf50]" />
                <span>{driver.contact}</span>
              </div>
              {driver.email && (
                <div className="flex items-center gap-3">
                  <Mail className="w-4 h-4 text-[#4caf50]" />
                  <span>{driver.email}</span>
                </div>
              )}
              <div className="flex items-center gap-3">
                <Truck className="w-4 h-4 text-[#4caf50]" />
                <span>{driver.vehicle_type || driver.vehicle || 'Two Wheeler'}</span>
              </div>
            </div>
          </div>
        </div>

        <div className="hidden xl:block w-px h-32 bg-slate-200 dark:bg-slate-700 absolute left-[60%] top-1/2 -translate-y-1/2"></div>

        {/* Right: Documents */}
        <div className="flex flex-col gap-4 w-full xl:w-[450px] xl:pl-8 relative z-10">
          <div className="flex items-center justify-between p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm">
            <div className="flex items-center gap-4">
              <FileText className="w-6 h-6 text-[#4caf50]" />
              <span className="text-[14px] font-semibold text-slate-800 dark:text-white">Aadhaar Card</span>
            </div>
            <button 
              onClick={() => driver.aadhaar && setFullScreenPhoto(driver.aadhaar)}
              disabled={!driver.aadhaar}
              className={`px-5 py-2.5 text-[12px] font-bold rounded-md border transition-colors ${driver.aadhaar ? 'border-[#4caf50] text-[#4caf50] hover:bg-emerald-50' : 'border-slate-200 text-slate-400 cursor-not-allowed'}`}
            >
              View Document
            </button>
          </div>
          
          <div className="flex items-center justify-between p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm">
            <div className="flex items-center gap-4">
              <FileText className="w-6 h-6 text-[#4caf50]" />
              <span className="text-[14px] font-semibold text-slate-800 dark:text-white">Driving Licence</span>
            </div>
            <button 
              onClick={() => driver.driving_licence && setFullScreenPhoto(driver.driving_licence)}
              disabled={!driver.driving_licence}
              className={`px-5 py-2.5 text-[12px] font-bold rounded-md border transition-colors ${driver.driving_licence ? 'border-[#4caf50] text-[#4caf50] hover:bg-emerald-50' : 'border-slate-200 text-slate-400 cursor-not-allowed'}`}
            >
              View Document
            </button>
          </div>
          
          <div className="flex items-center justify-between p-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 rounded-xl shadow-sm">
            <div className="flex items-center gap-4">
              <FileText className="w-6 h-6 text-[#4caf50]" />
              <span className="text-[14px] font-semibold text-slate-800 dark:text-white">Vehicle RC</span>
            </div>
            <button 
              onClick={() => driver.vehicle_rc && setFullScreenPhoto(driver.vehicle_rc)}
              disabled={!driver.vehicle_rc}
              className={`px-5 py-2.5 text-[12px] font-bold rounded-md border transition-colors ${driver.vehicle_rc ? 'border-[#4caf50] text-[#4caf50] hover:bg-emerald-50' : 'border-slate-200 text-slate-400 cursor-not-allowed'}`}
            >
              View Document
            </button>
          </div>
        </div>
      </div>

      {/* MIDDLE SECTION: Stats */}
      <div className="bg-white dark:bg-slate-900 rounded-[1.5rem] border border-slate-100 dark:border-slate-800 py-8 px-6 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)]">
        <div className="grid grid-cols-2 md:grid-cols-6 gap-6 divide-x divide-slate-100 dark:divide-slate-800">
          
          <div className="flex flex-col justify-center px-4 md:px-8">
            <div className="flex items-center gap-3 mb-3">
              <Package className="w-6 h-6 text-[#4caf50]" />
              <span className="text-[13px] font-semibold text-slate-800 dark:text-slate-200">Total Assigned</span>
            </div>
            <span className="text-3xl font-bold text-[#4caf50]">{metrics.total_assigned}</span>
          </div>
          
          <div className="flex flex-col justify-center px-4 md:px-8">
            <div className="flex items-center gap-3 mb-3">
              <CheckCircle className="w-6 h-6 text-[#4caf50]" />
              <span className="text-[13px] font-semibold text-slate-800 dark:text-slate-200">Completed</span>
            </div>
            <span className="text-3xl font-bold text-[#4caf50]">{metrics.completed}</span>
          </div>
          
          <div className="flex flex-col justify-center px-4 md:px-8">
            <div className="flex items-center gap-3 mb-3">
              <Clock className="w-6 h-6 text-[#4caf50]" />
              <span className="text-[13px] font-semibold text-slate-800 dark:text-slate-200">Pending</span>
            </div>
            <span className="text-3xl font-bold text-[#4caf50]">0</span>
          </div>
          
          <div className="flex flex-col justify-center px-4 md:px-8">
            <div className="flex items-center gap-3 mb-3">
              <XCircle className="w-6 h-6 text-[#4caf50]" />
              <span className="text-[13px] font-semibold text-slate-800 dark:text-slate-200">Cancelled</span>
            </div>
            <span className="text-3xl font-bold text-[#4caf50]">0</span>
          </div>
          
          <div className="flex flex-col justify-center px-4 md:px-8">
            <div className="flex items-center gap-3 mb-3">
              <Wallet className="w-6 h-6 text-[#4caf50]" />
              <span className="text-[13px] font-semibold text-slate-800 dark:text-slate-200">Total Earnings</span>
            </div>
            <span className="text-3xl font-bold text-[#4caf50]">₹0</span>
          </div>
          
          <div className="flex flex-col justify-center px-4 md:px-8">
            <div className="flex items-center gap-3 mb-3">
              <Wallet className="w-6 h-6 text-[#4caf50]" />
              <span className="text-[13px] font-semibold text-slate-800 dark:text-slate-200">Total Earnings</span>
            </div>
            <span className="text-3xl font-bold text-[#4caf50]">₹0</span>
          </div>
          
        </div>
      </div>

      {/* BOTTOM SECTION: Delivery History */}
      <div className="bg-white dark:bg-slate-900 rounded-[1.5rem] border border-slate-100 dark:border-slate-800 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] overflow-hidden">
        <div className="p-6">
          <div className="flex items-center gap-3 text-[#4caf50]">
            <Calendar className="w-5 h-5" />
            <h3 className="text-[16px] font-bold">Delivery History</h3>
          </div>
        </div>
        
        {/* Table Header */}
        <div className="grid grid-cols-6 px-6 py-4 bg-[#f1f8e9] dark:bg-emerald-900/10 text-[13px] font-bold text-slate-700 dark:text-slate-300">
          <div>Order ID</div>
          <div>Date</div>
          <div>Pickup Location</div>
          <div>Drop Location</div>
          <div>Status</div>
          <div>COD Settlement</div>
        </div>
        
        <div className="max-h-[400px] overflow-y-auto">
          {orders.filter(o => o.status === 'Delivered').length === 0 ? (
            <div className="py-24 flex flex-col items-center justify-center text-center">
              <div className="w-24 h-24 bg-[#f1f8e9] dark:bg-emerald-900/20 rounded-full flex items-center justify-center mb-6">
                <FileText className="w-10 h-10 text-[#4caf50]" />
              </div>
              <h4 className="text-[18px] font-bold text-[#4caf50] mb-2">No Records Found</h4>
              <p className="text-[13px] font-medium text-slate-500">This delivery partner has no completed delivery history yet.</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100 dark:divide-slate-800">
              {orders.filter(o => o.status === 'Delivered').map((order) => (
                <div key={order.id} className="grid grid-cols-6 px-6 py-5 items-center text-[13px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800/50 transition-colors">
                  <div className="text-slate-900 dark:text-white uppercase font-bold">{order.order_id}</div>
                  <div>{new Date(order.created_at).toLocaleDateString()}</div>
                  <div className="truncate pr-4">Warehouse</div>
                  <div className="truncate pr-4">{order.delivery_location || 'Customer Address'}</div>
                  <div>
                    <span className={`text-[11px] font-bold px-3 py-1 rounded-md ${
                        order.status === 'Delivered' ? 'bg-[#e8f5e9] text-[#2e7d32]' : 'bg-amber-50 text-amber-600'
                      }`}>
                      {order.status}
                    </span>
                  </div>
                  <div>
                    {order.payment_method === 'Cash' || order.payment_method === 'COD' ? (
                      <span className={`text-[11px] font-bold px-2 py-1 rounded-md ${order.settlement_status === 'Settled' ? 'bg-emerald-50 text-emerald-600' : 'bg-orange-50 text-orange-600'}`}>
                        {order.settlement_status || 'Pending'}
                      </span>
                    ) : (
                      <span className="text-slate-400">Prepaid</span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* QUICK ACTIONS SECTION */}
      <div className="bg-white dark:bg-slate-900 rounded-[1.5rem] border border-slate-100 dark:border-slate-800 shadow-[0_4px_20px_-4px_rgba(0,0,0,0.05)] p-6">
        <div className="flex items-center gap-3 text-[#4caf50] mb-6">
          <svg className="w-5 h-5" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polygon points="13 2 3 14 12 14 11 22 21 10 12 10 13 2"></polygon></svg>
          <h3 className="text-[16px] font-bold">Quick Actions</h3>
        </div>
        
        <div className="flex flex-wrap items-center gap-4">
          <button className="flex items-center gap-2.5 px-6 py-2.5 bg-white border border-[#4caf50] text-[#4caf50] hover:bg-[#4caf50] hover:text-white rounded-md text-[13px] font-bold transition-all">
            <Plus className="w-4 h-4" /> Assign Order
          </button>
          
          <button className="flex items-center gap-2.5 px-6 py-2.5 bg-white border border-[#4caf50] text-[#4caf50] hover:bg-[#4caf50] hover:text-white rounded-md text-[13px] font-bold transition-all">
            <List className="w-4 h-4" /> View Orders
          </button>
          
          <button onClick={() => window.location.href = `tel:${driver.contact}`} className="flex items-center gap-2.5 px-6 py-2.5 bg-white border border-[#4caf50] text-[#4caf50] hover:bg-[#4caf50] hover:text-white rounded-md text-[13px] font-bold transition-all">
            <Phone className="w-4 h-4" /> Contact Driver
          </button>
          
          <button 
            onClick={() => setShowDeleteModal(true)}
            className="flex items-center gap-2.5 px-6 py-2.5 bg-white border border-red-500 text-red-500 hover:bg-red-500 hover:text-white rounded-md text-[13px] font-bold transition-all"
          >
            <Trash2 className="w-4 h-4" /> Delete Driver
          </button>
        </div>
      </div>

      <ConfirmModal 
        isOpen={showDeleteModal}
        onClose={() => setShowDeleteModal(false)}
        title="Delete Driver"
        message="Are you sure you want to completely delete this driver? This action cannot be undone."
        confirmText="Yes, Delete"
        type="danger"
        onConfirm={async () => {
          try {
            const res = await fetch(`${API_URL}/${id}`, { 
              method: 'DELETE', 
              headers: { 'Authorization': `Bearer ${localStorage.getItem('admin_token')}` } 
            });
            if(res.ok) {
              navigate('/delivery');
            } else {
              alert('Failed to delete driver');
            }
          } catch(e) {
            console.error(e);
            alert('Error deleting driver');
          }
        }}
      />

      {/* Full Screen Photo Lightbox */}
      {fullScreenPhoto && (
        <div 
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/90 backdrop-blur-md animate-in fade-in duration-300"
          onClick={() => setFullScreenPhoto(null)}
        >
          <div className="relative max-w-5xl w-full h-[90vh] p-4 flex flex-col items-center justify-center">
            <button 
              onClick={() => setFullScreenPhoto(null)}
              className="absolute top-4 right-4 md:top-8 md:right-8 p-3 bg-white/10 hover:bg-white/20 text-white rounded-full backdrop-blur-md transition-all z-50"
            >
              <XCircle className="w-8 h-8" />
            </button>
            {(() => {
              const url = fullScreenPhoto.startsWith('http') || fullScreenPhoto.startsWith('data:') 
                ? fullScreenPhoto 
                : `http://localhost:5055/uploads/${fullScreenPhoto}`;
              
              if (url.toLowerCase().endsWith('.pdf')) {
                return (
                  <iframe 
                    src={url} 
                    title="Document" 
                    className="w-full h-full rounded-2xl shadow-2xl bg-white"
                    onClick={(e) => e.stopPropagation()}
                  />
                );
              }
              return (
                <img 
                  src={url} 
                  alt="Document" 
                  className="max-w-full max-h-[85vh] object-contain rounded-2xl shadow-2xl bg-white/5"
                  onClick={(e) => e.stopPropagation()}
                  onError={(e) => {
                    e.target.onerror = null;
                    e.target.src = 'https://via.placeholder.com/800x600?text=Document+Not+Found+or+Invalid+Format';
                  }}
                />
              );
            })()}
          </div>
        </div>
      )}
    </div>
  );
};

export default DriverDetails;
