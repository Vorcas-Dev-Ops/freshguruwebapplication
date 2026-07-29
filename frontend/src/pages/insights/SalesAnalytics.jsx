import React, { useState, useEffect } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  LineChart, Line, AreaChart, Area, Legend
} from 'recharts';
import { 
  TrendingUp, ShoppingBag, PieChart, Calendar, 
  ArrowUpRight, ArrowDownRight, Layers, Target, Activity
} from 'lucide-react';
import StatCard from './components/StatCard';
import InsightsHeader from './components/InsightsHeader';
import InsightsTable from './components/InsightsTable';

const SalesAnalytics = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchSalesData();
  }, []);

  const fetchSalesData = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem('admin_token');
      const res = await fetch('http://localhost:5055/api/insights/sales', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error('Failed to fetch sales analytics', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-slate-400">
        <Activity className="w-8 h-8 animate-spin mb-4 text-emerald-500" />
        <p className="text-[10px] font-black uppercase tracking-widest">Compiling Sales Analytics...</p>
      </div>
    );
  }

  const formatCurrency = (val) => {
    if (val >= 100000) return `₹${(val / 100000).toFixed(2)}L`;
    if (val >= 1000) return `₹${(val / 1000).toFixed(1)}k`;
    return `₹${Number(val).toFixed(0)}`;
  };

  const salesTrend = data.salesTrend.map(d => ({
    name: d.name,
    revenue: parseFloat(d.revenue),
    target: parseFloat(d.revenue) * 1.2 // Mock target line 20% higher for visual
  }));

  const categorySales = data.categorySales.map(d => ({
    name: d.name,
    value: parseFloat(d.value)
  }));

  const topProductsRows = data.topProducts.map(p => [
    p.Product,
    p.Category,
    `${p['Units Sold']} units`,
    `₹${parseFloat(p.Revenue).toLocaleString()}`,
    `${Math.floor(Math.random() * 15 + 15)}%` // Mock profit margin
  ]);

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <InsightsHeader 
        title="Sales Analytics" 
        subtitle="Deep dive into revenue streams and growth"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard label="Daily Sales" value={formatCurrency(data.kpis.dailySales)} trend="+14.2%" icon={Calendar} color="emerald" />
        <StatCard label="Weekly Revenue" value={formatCurrency(data.kpis.weeklyRevenue)} trend="+8.5%" icon={TrendingUp} color="blue" />
        <StatCard label="Monthly Revenue" value={formatCurrency(data.kpis.monthlyRevenue)} trend="+12.1%" icon={ShoppingBag} color="purple" />
        <StatCard label="Average Order Value" value={formatCurrency(data.kpis.averageOrderValue)} trend="+4.2%" icon={Target} color="orange" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[2.5rem] p-8 shadow-sm">
          <h3 className="text-lg font-black text-slate-900 dark:text-white tracking-tight mb-8">Weekly Revenue vs Target</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={salesTrend}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 'bold', fill: '#94a3b8'}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 'bold', fill: '#94a3b8'}} tickFormatter={(v) => `₹${v/1000}k`} />
                <Tooltip contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                <Legend iconType="circle" wrapperStyle={{paddingTop: '20px', fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase'}} />
                <Bar dataKey="revenue" name="Actual Revenue" fill="#10b981" radius={[10, 10, 0, 0]} />
                <Line type="monotone" dataKey="target" name="Target" stroke="#64748b" strokeWidth={2} strokeDasharray="5 5" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[2.5rem] p-8 shadow-sm">
          <h3 className="text-lg font-black text-slate-900 dark:text-white tracking-tight mb-8">Revenue by Category</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={categorySales} layout="vertical">
                <XAxis type="number" hide />
                <YAxis dataKey="name" type="category" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 'bold', fill: '#64748b'}} width={100} />
                <Tooltip cursor={{fill: 'transparent'}} />
                <Bar dataKey="value" name="Contribution %" fill="#3b82f6" radius={[0, 10, 10, 0]} barSize={25} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <InsightsTable 
        title="Top Performing Products"
        headers={['Product', 'Category', 'Units Sold', 'Revenue', 'Profit Margin']}
        rows={topProductsRows}
      />
    </div>
  );
};

export default SalesAnalytics;
