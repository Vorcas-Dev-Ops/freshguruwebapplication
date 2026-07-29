import React, { useState, useEffect } from 'react';
import { Truck, Wallet, CheckCircle2, ChevronRight, X, AlertTriangle, History, FileText } from 'lucide-react';
import io from 'socket.io-client';

const CODSettlements = () => {
  const [activeTab, setActiveTab] = useState('collections'); // 'collections' | 'history'

  // Collections state
  const [drivers, setDrivers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedDriver, setSelectedDriver] = useState(null);
  const [driverOrders, setDriverOrders] = useState([]);
  const [settleAmount, setSettleAmount] = useState('');
  const [settleMode, setSettleMode] = useState('Cash');
  const [settleNotes, setSettleNotes] = useState('');
  const [settleAdminRemarks, setSettleAdminRemarks] = useState('');
  const [showModal, setShowModal] = useState(false);
  const [socket, setSocket] = useState(null);

  // History state
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(true);

  const fetchDrivers = async () => {
    try {
      const res = await fetch('http://localhost:5055/api/settlements/drivers');
      if (res.ok) setDrivers(await res.json());
    } catch (e) { console.error(e); } finally { setLoading(false); }
  };

  const fetchHistory = async () => {
    try {
      const res = await fetch('http://localhost:5055/api/settlements/history');
      if (res.ok) setHistory(await res.json());
    } catch (e) { console.error(e); } finally { setHistoryLoading(false); }
  };

  useEffect(() => {
    fetchDrivers();
    fetchHistory();
    const newSocket = io('http://localhost:5055');
    setSocket(newSocket);

    newSocket.on('cod_collected', (data) => {
      fetchDrivers();
      if (selectedDriver && selectedDriver.id === data.driverId) {
        fetchDriverOrders(data.driverId);
      }
    });
    
    newSocket.on('settlement_updated', (data) => {
      fetchDrivers();
      fetchHistory();
      if (selectedDriver && selectedDriver.id === data.driverId) {
        fetchDriverOrders(data.driverId);
      }
    });

    return () => newSocket.close();
  }, [selectedDriver]);

  const fetchDriverOrders = async (id) => {
    try {
      const res = await fetch(`http://localhost:5055/api/settlements/driver/${id}/orders`);
      if (res.ok) setDriverOrders(await res.json());
    } catch (e) { console.error(e); }
  };

  const handleSelectDriver = (driver) => {
    setSelectedDriver(driver);
    fetchDriverOrders(driver.id);
  };

  const handleSettle = async (e) => {
    e.preventDefault();
    if (!selectedDriver) return;
    try {
      const res = await fetch(`http://localhost:5055/api/settlements/driver/${selectedDriver.id}/settle`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          amount: parseFloat(settleAmount),
          payment_mode: settleMode,
          notes: settleNotes,
          admin_remarks: settleAdminRemarks
        })
      });
      if (res.ok) {
        setShowModal(false);
        setSettleAmount('');
        setSettleNotes('');
        setSettleAdminRemarks('');
        fetchDrivers();
        fetchDriverOrders(selectedDriver.id);
        fetchHistory(); // Refresh history immediately after settling
      }
    } catch (e) { console.error(e); }
  };

  if (loading) return <div className="p-8 text-slate-500 font-bold uppercase tracking-widest text-sm">Loading Data...</div>;

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-4">
        <div className="flex-1">
          <h2 className="text-2xl font-black text-slate-900 dark:text-white tracking-tighter mb-2">COD Settlements</h2>
          <p className="text-slate-400 text-xs font-bold tracking-widest">Manage Driver Cash Collections & Settlements</p>
        </div>
        
        {/* Navigation Tabs */}
        <div className="flex items-center gap-2 p-1 bg-white dark:bg-slate-900 rounded-2xl border border-slate-100 dark:border-slate-800 shadow-sm">
          <button
            onClick={() => setActiveTab('collections')}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
              activeTab === 'collections' 
                ? 'bg-[#0a4a34] text-white shadow-lg' 
                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <Wallet className="w-3.5 h-3.5" />
            Active Collections
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
              activeTab === 'history' 
                ? 'bg-[#0a4a34] text-white shadow-lg' 
                : 'text-slate-500 hover:text-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800'
            }`}
          >
            <History className="w-3.5 h-3.5" />
            Settlement Ledger
          </button>
        </div>
      </div>

      {activeTab === 'collections' ? (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-1 space-y-4">
            <h3 className="text-xs font-black text-slate-400 uppercase tracking-widest">Drivers ({drivers.length})</h3>
            {drivers.map(driver => {
              const pending = parseFloat(driver.cod_wallet_balance || 0);
              return (
                <div 
                  key={driver.id} 
                  onClick={() => handleSelectDriver(driver)}
                  className={`p-5 rounded-[2rem] border cursor-pointer transition-all ${selectedDriver?.id === driver.id ? 'bg-[#0a4a34] text-white shadow-xl shadow-green-900/20 border-[#0a4a34]' : 'bg-white dark:bg-slate-900 text-slate-900 dark:text-white border-slate-100 dark:border-slate-800 hover:border-emerald-500/30'}`}
                >
                  <div className="flex items-center gap-4 mb-4">
                    {driver.image_url ? (
                      <img src={driver.image_url} alt={driver.name} className="w-12 h-12 rounded-full object-cover border-2 border-emerald-100" />
                    ) : (
                      <div className={`w-12 h-12 rounded-full flex items-center justify-center font-black text-lg ${selectedDriver?.id === driver.id ? 'bg-white/20' : 'bg-emerald-50 text-emerald-700'}`}>
                        {driver.name.charAt(0)}
                      </div>
                    )}
                    <div>
                      <h4 className="text-sm font-black tracking-tight">{driver.name}</h4>
                      <span className="text-[10px] font-bold uppercase tracking-widest opacity-80">{driver.driver_id} • {driver.cod_orders_count} Orders</span>
                    </div>
                  </div>
                  <div className="flex justify-between items-end">
                    <div>
                      <p className="text-[10px] font-black uppercase tracking-widest opacity-70 mb-1">Pending Cash</p>
                      <p className={`text-lg font-black ${selectedDriver?.id === driver.id ? 'text-white' : (pending > 5000 ? 'text-rose-500' : 'text-emerald-600')}`}>
                        ₹{pending.toLocaleString()}
                      </p>
                    </div>
                    {pending > 5000 && <AlertTriangle className={`w-5 h-5 ${selectedDriver?.id === driver.id ? 'text-rose-300' : 'text-rose-500'}`} />}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="lg:col-span-2">
            {selectedDriver ? (
              <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden">
                <div className="p-8 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
                  <div>
                    <h3 className="text-xl font-black text-slate-900 dark:text-white tracking-tight">{selectedDriver.name}'s Collections</h3>
                    <p className="text-xs font-bold text-slate-400 uppercase tracking-widest mt-1">Pending Balance: ₹{parseFloat(selectedDriver.cod_wallet_balance || 0).toLocaleString()}</p>
                  </div>
                  {parseFloat(selectedDriver.cod_wallet_balance || 0) > 0 && (
                    <button onClick={() => setShowModal(true)} className="px-6 py-3 bg-[#0a4a34] text-white text-xs font-black uppercase tracking-widest rounded-xl hover:bg-emerald-800 transition-colors shadow-lg">
                      Process Settlement
                    </button>
                  )}
                </div>
                <div className="p-0">
                  <table className="w-full text-left">
                    <thead className="bg-slate-50 dark:bg-slate-800/50">
                      <tr>
                        <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Order Details</th>
                        <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Date</th>
                        <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Amount</th>
                        <th className="px-8 py-4 text-[10px] font-black text-slate-400 uppercase tracking-widest">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-50 dark:divide-slate-800/50">
                      {driverOrders.length === 0 ? (
                        <tr><td colSpan="4" className="px-8 py-12 text-center text-slate-400 text-sm font-bold">No COD orders found.</td></tr>
                      ) : driverOrders.map(order => (
                        <tr key={order.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                          <td className="px-8 py-4">
                            <p className="font-black text-slate-900 dark:text-white text-sm">{order.order_id}</p>
                            <p className="text-[10px] font-bold text-slate-500">{order.customer_name}</p>
                          </td>
                          <td className="px-8 py-4">
                            <span className="text-[11px] font-bold text-slate-600 dark:text-slate-400">{new Date(order.delivered_at).toLocaleString('en-GB', {day:'2-digit', month:'short', hour:'2-digit', minute:'2-digit'})}</span>
                          </td>
                          <td className="px-8 py-4">
                            <p className="font-black text-slate-900 dark:text-white">₹{order.cod_amount}</p>
                            {parseFloat(order.collected_amount) > 0 && <p className="text-[9px] font-bold text-emerald-600 uppercase tracking-widest">Settled: ₹{order.collected_amount}</p>}
                          </td>
                          <td className="px-8 py-4">
                            <span className={`px-3 py-1 rounded-full text-[9px] font-black uppercase tracking-widest ${order.settlement_status === 'Settled' ? 'bg-emerald-100 text-emerald-700' : order.settlement_status === 'Partially Settled' ? 'bg-amber-100 text-amber-700' : 'bg-rose-100 text-rose-700'}`}>
                              {order.settlement_status || 'Pending'}
                            </span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="h-full min-h-[400px] border-2 border-dashed border-slate-200 dark:border-slate-800 rounded-[2.5rem] flex flex-col items-center justify-center text-slate-400">
                <Wallet className="w-12 h-12 mb-4 opacity-20" />
                <p className="text-xs font-black uppercase tracking-widest">Select a driver to view settlements</p>
              </div>
            )}
          </div>
        </div>
      ) : (
        <div className="bg-white dark:bg-slate-900 rounded-[2.5rem] border border-slate-100 dark:border-slate-800 shadow-sm overflow-hidden animate-in fade-in slide-in-from-bottom-2 duration-300">
          <div className="overflow-x-auto">
            {historyLoading ? (
               <div className="p-8 text-center text-slate-500 font-bold uppercase tracking-widest text-[10px]">Loading ledger...</div>
            ) : (
              <table className="w-full text-left">
                <thead className="bg-slate-50 dark:bg-slate-800/50">
                  <tr>
                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Transaction ID</th>
                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Driver</th>
                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Amount Received</th>
                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Mode</th>
                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Date</th>
                    <th className="px-8 py-5 text-[10px] font-black text-slate-400 uppercase tracking-widest">Admin Remarks</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50 dark:divide-slate-800/50">
                  {history.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="px-8 py-16 text-center text-slate-400">
                        <FileText className="w-12 h-12 mx-auto mb-4 opacity-20" />
                        <p className="text-sm font-black uppercase tracking-widest">No settlements found.</p>
                      </td>
                    </tr>
                  ) : history.map(item => (
                    <tr key={item.id} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30 transition-colors">
                      <td className="px-8 py-5">
                        <p className="font-black text-slate-900 dark:text-white text-sm">TXN-STL-{item.id.toString().padStart(4, '0')}</p>
                      </td>
                      <td className="px-8 py-5">
                        <p className="font-black text-slate-900 dark:text-white text-sm">{item.driver_name}</p>
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest">{item.driver_code}</p>
                      </td>
                      <td className="px-8 py-5">
                        <p className="font-black text-emerald-600 text-lg">₹{parseFloat(item.amount).toLocaleString()}</p>
                      </td>
                      <td className="px-8 py-5">
                        <span className="px-3 py-1 bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 rounded-full text-[10px] font-black uppercase tracking-widest">
                          {item.payment_mode}
                        </span>
                      </td>
                      <td className="px-8 py-5">
                        <p className="text-[12px] font-bold text-slate-600 dark:text-slate-400">
                          {new Date(item.created_at).toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' })}
                        </p>
                        <p className="text-[10px] font-bold text-slate-400">
                          {new Date(item.created_at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}
                        </p>
                      </td>
                      <td className="px-8 py-5">
                        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 max-w-xs truncate" title={item.admin_remarks || 'None'}>
                          {item.admin_remarks || '-'}
                        </p>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </div>
        </div>
      )}

      {showModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 backdrop-blur-sm p-4">
          <div className="bg-white dark:bg-slate-900 w-full max-w-md rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
            <div className="p-8 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center">
              <h3 className="text-xl font-black text-slate-900 dark:text-white uppercase tracking-tighter">New Settlement</h3>
              <button onClick={() => setShowModal(false)} className="p-2 bg-slate-50 dark:bg-slate-800 rounded-full hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors"><X className="w-4 h-4 text-slate-400" /></button>
            </div>
            <form onSubmit={handleSettle} className="p-8 space-y-6">
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Settlement Amount (₹)</label>
                <input required type="number" max={selectedDriver?.cod_wallet_balance} value={settleAmount} onChange={e=>setSettleAmount(e.target.value)} className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold outline-none focus:border-[#0a4a34] transition-all" placeholder="Enter amount..." />
                <p className="text-[10px] text-slate-400 mt-2 font-bold uppercase tracking-widest">Max pending: ₹{parseFloat(selectedDriver?.cod_wallet_balance || 0).toLocaleString()}</p>
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Payment Mode</label>
                <select value={settleMode} onChange={e=>setSettleMode(e.target.value)} className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold outline-none focus:border-[#0a4a34] transition-all">
                  <option>Cash</option>
                  <option>UPI</option>
                  <option>Bank Transfer</option>
                </select>
              </div>
              <div>
                <label className="block text-[10px] font-black text-slate-400 uppercase tracking-widest mb-2">Admin Remarks (Optional)</label>
                <textarea value={settleAdminRemarks} onChange={e=>setSettleAdminRemarks(e.target.value)} className="w-full px-4 py-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-xl text-sm font-bold outline-none focus:border-[#0a4a34] transition-all" placeholder="Add remarks..." rows="2" />
              </div>
              <button type="submit" className="w-full py-4 bg-[#0a4a34] text-white text-xs font-black uppercase tracking-widest rounded-xl hover:bg-emerald-800 transition-all active:scale-[0.98] shadow-lg shadow-green-900/20">Confirm Settlement</button>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};

export default CODSettlements;
