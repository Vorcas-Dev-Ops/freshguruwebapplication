import React, { useState, useEffect, useRef } from 'react';
import { 
  AreaChart, Area, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer 
} from 'recharts';
import { 
  TrendingUp, Users, ShoppingBag, Package, Wallet, Clock, 
  AlertCircle, Activity
} from 'lucide-react';
import StatCard from './components/StatCard';
import InsightsHeader from './components/InsightsHeader';
import InsightsTable from './components/InsightsTable';
import html2canvas from 'html2canvas';
import { jsPDF } from 'jspdf';

const BusinessOverview = () => {
  const [data, setData] = useState(null);
  const [dateRange, setDateRange] = useState('30days');
  const [chartMetric, setChartMetric] = useState('revenue');
  const dashboardRef = useRef(null);

  useEffect(() => {
    fetchOverview();
  }, [dateRange]);

  const fetchOverview = async () => {
    try {
      const token = localStorage.getItem('admin_token');
      const res = await fetch(`http://localhost:5055/api/insights/overview?dateRange=${dateRange}`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        setData(await res.json());
      }
    } catch (e) { console.error(e); }
  };

  const handleExportPDF = async () => {
    if (!dashboardRef.current) return;
    const element = dashboardRef.current;
    
    // Add a temporary class to ensure light mode styling if needed, but assuming it renders fine.
    const canvas = await html2canvas(element, { scale: 2, useCORS: true, backgroundColor: '#ffffff' });
    const imgData = canvas.toDataURL('image/png');
    
    const pdf = new jsPDF('p', 'mm', 'a4');
    const pdfWidth = pdf.internal.pageSize.getWidth();
    const pdfHeight = (canvas.height * pdfWidth) / canvas.width;
    
    pdf.addImage(imgData, 'PNG', 0, 0, pdfWidth, pdfHeight);
    
    const today = new Date().toLocaleDateString('en-GB').replace(/\//g, '-');
    pdf.save(`FreshGuru_Insights_Report_${today}.pdf`);
  };

  const alertData = [
    { label: 'Low Stock Alerts', value: data?.kpis?.lowStockProducts || '0', icon: Package, color: 'text-red-500' },
    { label: 'Pending Deliveries', value: data?.kpis?.pendingDeliveries || '0', icon: Clock, color: 'text-orange-500' },
    { label: 'Outstanding Dues', value: `₹${parseFloat(data?.kpis?.outstandingPayments || 0).toLocaleString()}`, icon: Wallet, color: 'text-red-400' },
    { label: 'Active Customers', value: data?.kpis?.activeCustomers || '0', icon: Users, color: 'text-emerald-500' },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <InsightsHeader 
        title="Real-Time Overview" 
        subtitle="Real-Time Command Center & Store Intelligence"
        onDateChange={setDateRange}
        selectedDateRange={dateRange}
        onExportPDF={handleExportPDF}
      />

      <div ref={dashboardRef} className="space-y-8 pb-10 bg-white dark:bg-slate-950">
        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-6">
          <StatCard label="Total Revenue" value={`₹${parseFloat(data?.kpis?.totalRevenue || 0).toLocaleString()}`} icon={TrendingUp} color="emerald" />
          <StatCard label="Total Orders" value={data?.kpis?.totalOrders || 0} icon={ShoppingBag} color="blue" />
          <StatCard label="Active Customers" value={data?.kpis?.activeCustomers || 0} icon={Users} color="purple" />
          <StatCard label="Pending Deliveries" value={data?.kpis?.pendingDeliveries || 0} icon={Activity} color="orange" />
          <StatCard label="Outstanding Payments" value={`₹${parseFloat(data?.kpis?.outstandingPayments || 0).toLocaleString()}`} icon={Wallet} color="red" />
          <StatCard label="Low Stock Items" value={data?.kpis?.lowStockProducts || 0} icon={Package} color="red" />
        </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        {/* Main Sales Graph */}
        <div className="xl:col-span-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[2.5rem] p-8 shadow-sm">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h3 className="text-lg font-black text-slate-900 dark:text-white tracking-tight">Daily Sales Performance</h3>
              <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mt-1">Revenue vs Order Volume</p>
            </div>
            <div className="flex items-center gap-2 bg-slate-50 dark:bg-slate-800 p-1 rounded-xl">
              <button 
                onClick={() => setChartMetric('revenue')}
                className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all ${chartMetric === 'revenue' ? 'bg-white dark:bg-slate-700 text-[#0a4a34] dark:text-emerald-400 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}>
                Revenue
              </button>
              <button 
                onClick={() => setChartMetric('orders')}
                className={`px-4 py-1.5 rounded-lg text-[10px] font-black uppercase transition-all ${chartMetric === 'orders' ? 'bg-white dark:bg-slate-700 text-blue-600 dark:text-blue-400 shadow-sm' : 'text-slate-400 hover:text-slate-600 dark:hover:text-slate-300'}`}>
                Orders
              </button>
            </div>
          </div>
          
          <div className="h-[350px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={data?.charts?.dailySales || []}>
                <defs>
                  <linearGradient id="colorRev" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                  <linearGradient id="colorOrd" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#3b82f6" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#3b82f6" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis 
                  dataKey="name" 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{fontSize: 10, fontWeight: 'bold', fill: '#94a3b8'}}
                  dy={10}
                />
                <YAxis 
                  axisLine={false} 
                  tickLine={false} 
                  tick={{fontSize: 10, fontWeight: 'bold', fill: '#94a3b8'}}
                  tickFormatter={(value) => chartMetric === 'revenue' ? `₹${value >= 1000 ? value/1000 + 'k' : value}` : value}
                />
                <Tooltip 
                  contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }}
                  cursor={{ stroke: chartMetric === 'revenue' ? '#10b981' : '#3b82f6', strokeWidth: 2 }}
                />
                <Area 
                  type="monotone" 
                  dataKey={chartMetric} 
                  stroke={chartMetric === 'revenue' ? '#10b981' : '#3b82f6'} 
                  strokeWidth={3}
                  fillOpacity={1} 
                  fill={chartMetric === 'revenue' ? 'url(#colorRev)' : 'url(#colorOrd)'} 
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        {/* Quick Alerts & Sidebar Stats */}
        <div className="space-y-8">
          <div className="bg-[#0a4a34] rounded-[2.5rem] p-8 text-white relative overflow-hidden group shadow-xl">
            <h3 className="text-lg font-black tracking-tight mb-6 relative z-10">Intelligence Alerts</h3>
            <div className="space-y-4 relative z-10">
              {alertData.map((alert, i) => (
                <div key={i} className="flex items-center justify-between p-4 bg-white/5 hover:bg-white/10 rounded-2xl transition-all cursor-pointer">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-xl bg-white/10 flex items-center justify-center ${alert.color}`}>
                      <alert.icon className="w-4 h-4" />
                    </div>
                    <span className="text-xs font-bold text-emerald-50/80">{alert.label}</span>
                  </div>
                  <span className="text-sm font-black text-white">{alert.value}</span>
                </div>
              ))}
            </div>
            <div className="absolute -right-10 -bottom-10 w-40 h-40 bg-white/5 rounded-full blur-3xl" />
          </div>
        </div>

        <div className="xl:col-span-3">
          <InsightsTable 
            title="Recent Operational Activity"
            headers={['Reference', 'Entity', 'Type', 'Status', 'Value']}
            rows={data?.recentActivity?.map(row => [
              row.Reference, 
              row.Entity, 
              row.Type, 
              row.Status, 
              `₹${parseFloat(row.Value).toLocaleString()}`
            ]) || []}
          />
        </div>
      </div>
    </div>
    </div>
  );
};

export default BusinessOverview;
