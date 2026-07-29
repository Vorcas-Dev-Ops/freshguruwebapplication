import React, { useState, useEffect } from 'react';
import { 
  PlusSquare, 
  UserCheck, 
  ClipboardCheck, 
  Truck, 
  TrendingUp, 
  AlertTriangle,
  RefreshCw,
  ShoppingBag,
  Milk,
  Apple,
  MoreVertical,
  ChevronRight,
  Wifi,
  WifiOff,
  Power,
  LayoutGrid,
  Wallet,
  ArrowUpRight,
  AlertCircle,
  Users,
  Activity,
  X
} from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import RangeDropdown from '../components/RangeDropdown';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip as RechartsTooltip, ResponsiveContainer, PieChart as RechartsPieChart, Pie, Cell } from 'recharts';
import { useUser } from '../context/UserContext';

const Dashboard = () => {
  const navigate = useNavigate();
  const { profile } = useUser();
  const [revenueRange, setRevenueRange] = useState('week');
  const [viewMode, setViewMode] = useState('Sales Overview');
  const [isOnline, setIsOnline] = useState(() => {
    const saved = localStorage.getItem('store_online_status');
    return saved !== null ? JSON.parse(saved) : true;
  });

  useEffect(() => {
    localStorage.setItem('store_online_status', JSON.stringify(isOnline));
  }, [isOnline]);

  const [simulating, setSimulating] = useState({ request: false, placed: false, delivered: false });
  const [showSimulatorModal, setShowSimulatorModal] = useState(false);
  const [metrics, setMetrics] = useState({ revenue: 0, orders: 0, activeCustomers: 0, outstandingAmount: 0, grossProfit: 0, netProfit: 0 });
  const [lowStockCount, setLowStockCount] = useState(0);
  
  const [chartData, setChartData] = useState([]);
  const [topProducts, setTopProducts] = useState([]);
  const [recentOrdersList, setRecentOrdersList] = useState([]);
  const [orderStatusData, setOrderStatusData] = useState([]);
  const [inventoryStats, setInventoryStats] = useState({ inStock: 0, lowStock: 0, outOfStock: 0, total: 0 });
  const [categoryData, setCategoryData] = useState([]);
  const [pendingOrdersCount, setPendingOrdersCount] = useState(0);
  const [categoryRange, setCategoryRange] = useState('week');
  const [pendingPartnersCount, setPendingPartnersCount] = useState(0);
  const [readyOrdersCount, setReadyOrdersCount] = useState(0);

  useEffect(() => {
    const fetchAllData = async () => {
      try {
        const [
          metricsRes, alertsRes, chartRes, 
          topSellingRes, ordersRes, invMetricsRes, invProductsRes, categoryRes, partnersRes
        ] = await Promise.all([
          fetch('http://localhost:5055/api/dashboard/metrics'),
          fetch('http://localhost:5055/api/dashboard/alerts'),
          fetch(`http://localhost:5055/api/dashboard/chart?range=${revenueRange}&mode=${viewMode}`),
          fetch('http://localhost:5055/api/inventory/top-selling'),
          fetch('http://localhost:5055/api/orders'),
          fetch('http://localhost:5055/api/inventory/analytics/metrics'),
          fetch('http://localhost:5055/api/inventory/products'),
          fetch(`http://localhost:5055/api/analytics/category-revenue?range=${categoryRange}`),
          fetch('http://localhost:5055/api/partners')
        ]);

        if (metricsRes.ok) setMetrics(await metricsRes.json());
        if (chartRes.ok) setChartData(await chartRes.json());
        if (topSellingRes.ok) setTopProducts(await topSellingRes.json());
        if (categoryRes.ok) setCategoryData(await categoryRes.json());
        
        if (partnersRes && partnersRes.ok) {
          const partnersData = await partnersRes.json();
          const pendingPartners = partnersData.filter(p => p.status?.toLowerCase() === 'pending').length;
          setPendingPartnersCount(pendingPartners);
        }
        
        if (alertsRes.ok) {
          const alerts = await alertsRes.json();
          const lowStock = alerts.find(a => a.type === 'low_stock');
          if (lowStock) {
            setLowStockCount(parseInt(lowStock.message.split(' ')[0]) || 0);
          }
        }

        if (ordersRes.ok) {
          const orders = await ordersRes.json();
          setRecentOrdersList(orders.slice(0, 5));
          
          let processing = 0, delivered = 0, outForDelivery = 0, cancelled = 0, ready = 0;
          orders.forEach(o => {
            if (['Processing', 'Assigned', 'ORDER_CREATED', 'PAYMENT_VERIFIED', 'ORDER_ACCEPTED', 'Logistics Pending', 'Pending', 'Approved'].includes(o.status)) processing++;
            else if (['Delivered', 'Completed'].includes(o.status) || ['DELIVERED', 'COMPLETED'].includes(o.status)) delivered++;
            else if (o.status === 'Out for Delivery') outForDelivery++;
            else if (['Cancelled', 'CANCELLED', 'Rejected', 'Failed'].includes(o.status)) cancelled++;
            else if (o.status === 'Ready for Dispatch') {
              ready++;
              processing++; // Include ready orders in the total pending count as well
            }
          });
          setPendingOrdersCount(processing);
          setReadyOrdersCount(ready);
          
          const statusColors = {
            'Delivered': '#10b981',
            'Processing': '#f59e0b',
            'Out for Delivery': '#3b82f6',
            'Cancelled': '#ef4444'
          };
          
          setOrderStatusData([
            { name: 'Delivered', value: delivered, color: statusColors['Delivered'] },
            { name: 'Processing', value: processing, color: statusColors['Processing'] },
            { name: 'Out for Delivery', value: outForDelivery, color: statusColors['Out for Delivery'] },
            { name: 'Cancelled', value: cancelled, color: statusColors['Cancelled'] }
          ].filter(item => item.value > 0));
        }

        if (invMetricsRes.ok && invProductsRes.ok) {
          const invM = await invMetricsRes.json();
          const prods = await invProductsRes.json();
          const inStock = prods.filter(p => p.quantity > p.min_quantity).length;
          setInventoryStats({
            inStock,
            lowStock: invM.lowStock || 0,
            outOfStock: invM.outOfStock || 0,
            total: prods.length
          });
        }
      } catch (err) {
        console.error('Failed to fetch dashboard data:', err);
      }
    };
    fetchAllData();
    const interval = setInterval(fetchAllData, 30000);
    return () => clearInterval(interval);
  }, [revenueRange, viewMode, categoryRange]);

  const runSimulation = async (type) => {
    setSimulating(prev => ({ ...prev, [type]: true }));
    try {
      const response = await fetch('http://localhost:5055/api/notifications/simulate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ eventType: type })
      });
      if (response.ok) {
        await new Promise(r => setTimeout(r, 600));
      }
    } catch (error) {
      console.error('Error simulating event:', error);
    } finally {
      setSimulating(prev => ({ ...prev, [type]: false }));
    }
  };

  const quickActions = [
    { label: 'Add Item', sub: 'Update inventory', icon: PlusSquare, bgClass: 'bg-emerald-500 hover:bg-emerald-600 shadow-emerald-500/30', path: '/inventory' },
    { label: 'Approve Partners', sub: `${pendingPartnersCount} new applications`, icon: UserCheck, bgClass: 'bg-blue-500 hover:bg-blue-600 shadow-blue-500/30', path: '/partners' },
    { label: 'Approve Orders', sub: `${pendingOrdersCount} pending`, icon: ClipboardCheck, bgClass: 'bg-orange-500 hover:bg-orange-600 shadow-orange-500/30', path: '/delivery' },
    { label: 'Assign Driver', sub: `${readyOrdersCount} ready`, icon: Truck, bgClass: 'bg-purple-500 hover:bg-purple-600 shadow-purple-500/30', path: '/delivery' },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-500">
      {/* ERP Command Header */}
      <div className="flex flex-col xl:flex-row gap-8 mb-6">
        <div className="flex-1 flex flex-col justify-center">
          <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tighter leading-none">
            Welcome back, {profile?.name || 'Admin'} 👋
          </h2>
          <p className="text-slate-500 dark:text-slate-400 text-sm mt-2">
            Here's what's happening in your store today. You have <span className="font-bold text-orange-500">{pendingOrdersCount} pending orders</span> to process.
          </p>
        </div>

        <div className="flex items-center bg-white dark:bg-slate-900 p-2 px-4 rounded-3xl border border-emerald-500/20 shadow-sm">
          <div className="flex flex-col items-end">
            <p className="text-[9px] font-black uppercase tracking-[0.2em] text-[#006A4E] mb-1.5 flex items-center gap-2">
              <span className="relative flex h-1.5 w-1.5">
                <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${isOnline ? 'bg-[#006A4E]/60' : 'bg-slate-400'}`}></span>
                <span className={`relative inline-flex rounded-full h-1.5 w-1.5 ${isOnline ? 'bg-[#006A4E]' : 'bg-slate-500'}`}></span>
              </span>
              Store Status
            </p>
            <button 
              onClick={() => setIsOnline(!isOnline)}
              className={`relative w-36 h-10 rounded-full transition-all duration-500 shadow-md group overflow-hidden border border-white/10 ${
                isOnline ? 'bg-[#006A4E] shadow-[#006A4E]/30' : 'bg-slate-800 shadow-slate-900/30'
              }`}
            >
              {/* Online Label */}
              <span className={`absolute left-4 top-1/2 -translate-y-1/2 text-[10px] font-black uppercase tracking-widest text-white transition-all duration-500 ${
                isOnline ? 'opacity-100 translate-x-0' : 'opacity-0 -translate-x-4'
              }`}>Online</span>
              
              {/* Offline Label */}
              <span className={`absolute right-4 top-1/2 -translate-y-1/2 text-[10px] font-black uppercase tracking-widest text-slate-400 transition-all duration-500 ${
                isOnline ? 'opacity-0 translate-x-4' : 'opacity-100 translate-x-0'
              }`}>Offline</span>

              <div className={`absolute top-1 w-8 h-8 bg-white rounded-full shadow-md transition-all duration-500 transform ${
                isOnline ? 'left-[108px]' : 'left-1'
              } flex items-center justify-center`}>
                <div className={`w-1.5 h-1.5 rounded-full transition-colors duration-500 ${isOnline ? 'bg-[#006A4E] animate-pulse' : 'bg-slate-800'}`} />
              </div>
            </button>
          </div>
        </div>
      </div>

      {/* Quick Action Command Grid */}
      <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {quickActions.map((action) => (
          <button 
            key={action.label}
            onClick={() => navigate(action.path)}
            className={`flex flex-row items-center justify-center gap-3 px-6 py-4 ${action.bgClass} rounded-2xl shadow-lg transition-all duration-300 text-white active:scale-[0.98] w-full group border border-white/10`}
          >
            <action.icon className="w-6 h-6 shrink-0 transition-transform group-hover:scale-110 group-hover:rotate-3" />
            <div className="flex flex-col text-left">
              <p className="font-bold text-[15px] tracking-tight leading-tight">{action.label}</p>
              <p className="text-[11px] font-medium text-white/80 mt-0.5">{action.sub}</p>
            </div>
          </button>
        ))}
      </section>

      {/* Top KPIs Grid */}
      <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-5 gap-4 mb-6">
        {/* Total Sales */}
        <div 
          className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between h-full min-h-[140px] relative overflow-hidden group hover:shadow-md transition-all"
        >
          <div className="pr-10">
            <p className="text-slate-500 font-medium text-[13px] mb-2 leading-tight">Total Sales</p>
            <h3 className="text-3xl font-bold text-slate-800">₹{metrics.revenue ? metrics.revenue.toLocaleString('en-IN') : '0'}</h3>
            <p className="text-emerald-500 text-xs font-bold mt-2 flex items-center gap-1">
              <TrendingUp className="w-3 h-3" /> <span className="text-slate-400 font-normal">1 day</span>
            </p>
          </div>
        </div>

        {/* Total Orders */}
        <div 
          onClick={() => navigate('/orders')}
          className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between h-full min-h-[140px] relative overflow-hidden group hover:shadow-md hover:border-blue-200 transition-all cursor-pointer"
        >
          <div className="pr-10">
            <p className="text-slate-500 font-medium text-[13px] mb-2 leading-tight">Total Orders</p>
            <h3 className="text-3xl font-bold text-slate-800">{metrics.orders || '0'}</h3>
            <p className="text-emerald-500 text-xs font-bold mt-2 flex items-center gap-1">
              <TrendingUp className="w-3 h-3" /> <span className="text-slate-400 font-normal">1 day</span>
            </p>
          </div>
        </div>


        {/* Pending Orders */}
        <div 
          onClick={() => navigate('/delivery')}
          className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between h-full min-h-[140px] relative overflow-hidden group hover:shadow-md hover:border-orange-200 transition-all cursor-pointer"
        >
          <div className="pr-10">
            <p className="text-slate-500 font-medium text-[13px] mb-2 leading-tight">Pending Orders</p>
            <h3 className="text-3xl font-bold text-slate-800">{pendingOrdersCount}</h3>
            <p className="text-orange-500 text-xs font-bold mt-2 flex items-center gap-1">
              <AlertTriangle className="w-3 h-3" /> <span className="text-slate-400 font-normal">Needs action</span>
            </p>
          </div>
        </div>
      
        {/* Gross Profit */}
        <div 
          onClick={() => navigate('/insights/financial-insights')}
          className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between h-full min-h-[140px] relative overflow-hidden group hover:shadow-md hover:border-blue-200 transition-all cursor-pointer"
        >
          <div className="pr-10">
            <p className="text-slate-500 font-medium text-[13px] mb-2 leading-tight">Gross Profit</p>
            <h3 className="text-3xl font-bold text-slate-800">₹{metrics.grossProfit ? metrics.grossProfit.toLocaleString('en-IN') : '0'}</h3>
            <p className="text-emerald-500 text-xs font-bold mt-2 flex items-center gap-1">
              <TrendingUp className="w-3 h-3" /> <span className="text-slate-400 font-normal">1 day</span>
            </p>
          </div>
        </div>

        {/* Net Profit */}
        <div 
          onClick={() => navigate('/insights/financial-insights')}
          className="bg-white p-5 rounded-2xl shadow-sm border border-slate-100 flex flex-col justify-between h-full min-h-[140px] relative overflow-hidden group hover:shadow-md hover:border-amber-200 transition-all cursor-pointer"
        >
          <div className="pr-10">
            <p className="text-slate-500 font-medium text-[13px] mb-2 leading-tight">Net Profit</p>
            <h3 className="text-3xl font-bold text-slate-800">₹{metrics.netProfit ? metrics.netProfit.toLocaleString('en-IN') : '0'}</h3>
            <p className="text-emerald-500 text-xs font-bold mt-2 flex items-center gap-1">
              <TrendingUp className="w-3 h-3" /> <span className="text-slate-400 font-normal">1 day</span>
            </p>
          </div>
        </div>
      </section>

      {/* Middle Row */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
        {/* Sales Overview */}
        <div className="lg:col-span-6 bg-white rounded-2xl shadow-sm border border-slate-100 p-6 flex flex-col h-[400px]">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-lg font-bold text-slate-800">Sales Overview</h2>
            <RangeDropdown 
              selected={revenueRange} 
              onChange={setRevenueRange} 
              options={[
                { label: 'Today', value: 'day' },
                { label: 'This Week', value: 'week' },
                { label: 'This Month', value: 'month' },
                { label: 'This Year', value: 'year' }
              ]} 
            />
          </div>
          <div className="flex-1">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={chartData.length > 0 ? chartData : [{label:"",value:0}]}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="label" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dy={10} />
                <YAxis dataKey="value" axisLine={false} tickLine={false} tick={{fill: '#94a3b8', fontSize: 12}} dx={-10} tickFormatter={(val) => `₹${(val/1000).toFixed(0)}K`} />
                <RechartsTooltip 
                  contentStyle={{borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgb(0 0 0 / 0.1)'}}
                  formatter={(value) => [`₹${parseFloat(value).toFixed(2)}`, 'Sales']}
                />
                <Line type="monotone" dataKey="value" stroke="#10b981" strokeWidth={3} dot={{r: 4, fill: '#10b981', strokeWidth: 2, stroke: '#fff'}} activeDot={{r: 6}} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Top Selling Products */}
        <div className="lg:col-span-3 bg-white rounded-2xl shadow-sm border border-slate-100 p-6 h-[400px] overflow-hidden flex flex-col">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-lg font-bold text-slate-800">Top Selling Products</h2>
            <button onClick={() => navigate('/inventory')} className="text-emerald-500 text-sm font-semibold hover:text-emerald-600">View All</button>
          </div>
          <div className="flex-1 overflow-y-auto custom-scrollbar space-y-4">
            {topProducts.map((prod, i) => (
              <div key={i} className="flex items-center justify-between group">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-slate-50 flex items-center justify-center text-xl shadow-sm overflow-hidden">
                    {prod.image_url ? (
                      <img src={prod.image_url} alt={prod.name} className="w-full h-full object-cover" />
                    ) : (
                      '📦'
                    )}
                  </div>
                  <div>
                    <p className="font-bold text-slate-800 text-sm">{prod.name}</p>
                    <p className="text-slate-500 text-xs">Stock Remaining: {prod.quantity || 0} {prod.unit || ''}</p>
                  </div>
                </div>
              </div>
            ))}
            {topProducts.length === 0 && <p className="text-slate-400 text-sm text-center mt-10">No products found</p>}
          </div>
        </div>

        {/* Recent Orders */}
        <div className="lg:col-span-3 bg-white rounded-2xl shadow-sm border border-slate-100 p-6 h-[400px] overflow-hidden flex flex-col">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-lg font-bold text-slate-800">Recent Orders</h2>
            <button onClick={() => navigate('/orders')} className="text-emerald-500 text-sm font-semibold hover:text-emerald-600">View All</button>
          </div>
          <div className="flex-1 overflow-y-auto custom-scrollbar space-y-4">
            {recentOrdersList.map((order, i) => {
              const statusColors = {
                'Delivered': 'emerald',
                'Processing': 'orange',
                'Out for Delivery': 'blue',
                'Cancelled': 'red'
              };
              const c = statusColors[order.status] || 'slate';
              return (
                <div key={i} className="flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div>
                      <p className="font-bold text-slate-800 text-sm">{order.order_id}</p>
                      <p className="text-slate-500 text-xs truncate max-w-[100px]">{order.customer_name}</p>
                    </div>
                  </div>
                  <div className="flex flex-col items-end">
                    <span className="font-bold text-slate-700 text-sm">₹{parseFloat(order.total_amount || 0).toLocaleString('en-IN')}</span>
                    <span className={`px-2 py-0.5 rounded-md text-[9px] font-bold tracking-wide bg-${c}-50 text-${c}-600 mt-1`}>
                      {order.status}
                    </span>
                  </div>
                </div>
              );
            })}
            {recentOrdersList.length === 0 && <p className="text-slate-400 text-sm text-center mt-10">No recent orders</p>}
          </div>
        </div>
      </section>

      {/* Bottom Row */}
      <section className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-8">
        {/* Order Status */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 h-[320px] flex flex-col">
          <h2 className="text-lg font-bold text-slate-800 mb-4">Order Status</h2>
          <div className="flex-1 flex items-center justify-center">
            <div className="w-1/2 h-full relative">
              <ResponsiveContainer width="100%" height="100%">
                <RechartsPieChart>
                  <Pie
                    data={orderStatusData.length > 0 ? orderStatusData : [{name:'No Data', value:1, color:'#ccc'}]}
                    innerRadius="60%"
                    outerRadius="85%"
                    paddingAngle={2}
                    dataKey="value"
                    stroke="none"
                  >
                    {(orderStatusData.length > 0 ? orderStatusData : [{name:'No Data', value:1, color:'#ccc'}]).map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.color} />
                    ))}
                  </Pie>
                </RechartsPieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-1/2 pl-6 space-y-4">
              {orderStatusData.map((item, i) => (
                <div key={i} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 text-slate-600">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.color }}></div>
                    {item.name}
                  </div>
                  <div className="text-slate-800 font-bold">
                    {item.value}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Inventory Summary */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 h-[320px] flex flex-col">
          <div className="flex justify-between items-center mb-6">
            <h2 className="text-lg font-bold text-slate-800">Inventory Summary</h2>
            <button onClick={() => navigate('/inventory')} className="text-emerald-500 text-sm font-semibold hover:text-emerald-600">View All</button>
          </div>
          <div className="flex-1 grid grid-cols-2 gap-4">
            <div className="bg-emerald-50/50 rounded-2xl border border-emerald-100 flex flex-col justify-center items-center p-4">
              <span className="text-emerald-600 font-bold text-sm mb-1">In Stock</span>
              <span className="text-2xl font-black text-slate-800">{inventoryStats.inStock}</span>
            </div>
            <div className="bg-orange-50/50 rounded-2xl border border-orange-100 flex flex-col justify-center items-center p-4">
              <span className="text-orange-500 font-bold text-sm mb-1">Low Stock</span>
              <span className="text-2xl font-black text-slate-800">{inventoryStats.lowStock}</span>
            </div>
            <div className="bg-red-50/50 rounded-2xl border border-red-100 flex flex-col justify-center items-center p-4">
              <span className="text-red-500 font-bold text-sm mb-1">Out of Stock</span>
              <span className="text-2xl font-black text-slate-800">{inventoryStats.outOfStock}</span>
            </div>
            <div className="bg-blue-50/50 rounded-2xl border border-blue-100 flex flex-col justify-center items-center p-4">
              <span className="text-blue-500 font-bold text-sm mb-1">Total Products</span>
              <span className="text-2xl font-black text-slate-800">{inventoryStats.total}</span>
            </div>
          </div>
        </div>

        {/* Sales by Category */}
        <div className="bg-white rounded-2xl shadow-sm border border-slate-100 p-6 h-[320px] flex flex-col">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-bold text-slate-800">Sales by Category</h2>
            <div className="flex items-center gap-2 text-sm text-slate-500">
              <select 
                className="bg-transparent outline-none cursor-pointer hover:text-slate-700"
                value={categoryRange}
                onChange={(e) => setCategoryRange(e.target.value)}
              >
                <option value="day">Today</option>
                <option value="week">This Week</option>
                <option value="month">This Month</option>
                <option value="year">This Year</option>
              </select>
            </div>
          </div>
          <div className="flex-1 flex items-center justify-center">
            <div className="w-1/2 h-full relative">
              <ResponsiveContainer width="100%" height="100%">
                <RechartsPieChart>
                  <Pie
                    data={categoryData.length > 0 ? categoryData : [{category:'No Data', revenue:1, fill:'#ccc'}]}
                    innerRadius="50%"
                    outerRadius="85%"
                    paddingAngle={0}
                    dataKey="revenue"
                    stroke="#fff"
                    strokeWidth={3}
                  >
                    {(categoryData.length > 0 ? categoryData : [{category:'No Data', revenue:1, fill:'#ccc'}]).map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={entry.fill} />
                    ))}
                  </Pie>
                </RechartsPieChart>
              </ResponsiveContainer>
            </div>
            <div className="w-1/2 pl-6 space-y-4">
              {categoryData.map((item, i) => (
                <div key={i} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2 text-slate-600">
                    <div className="w-2 h-2 rounded-full" style={{ backgroundColor: item.fill }}></div>
                    {item.category}
                  </div>
                  <div className="text-slate-800 font-bold">
                    ₹{(item.revenue/1000).toFixed(1)}k
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};

export default Dashboard;
