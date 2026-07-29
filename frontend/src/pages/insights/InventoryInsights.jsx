import React, { useState, useEffect } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend
} from 'recharts';
import { 
  Package, AlertTriangle, TrendingDown, Layers, 
  ClipboardList, PackageCheck, PackageX, History, Activity
} from 'lucide-react';
import StatCard from './components/StatCard';
import InsightsHeader from './components/InsightsHeader';
import InsightsTable from './components/InsightsTable';

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#6366f1', '#ec4899', '#8b5cf6'];

const InventoryInsights = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchInventoryData();
  }, []);

  const fetchInventoryData = async () => {
    try {
      const token = localStorage.getItem('admin_token');
      const res = await fetch('http://localhost:5055/api/insights/inventory', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error('Failed to fetch inventory insights', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-slate-400">
        <Activity className="w-8 h-8 animate-spin mb-4 text-emerald-500" />
        <p className="text-[10px] font-black uppercase tracking-widest">Compiling Inventory Analytics...</p>
      </div>
    );
  }

  const formatCurrency = (val) => {
    if (val >= 100000) return `₹${(val / 100000).toFixed(2)}L`;
    if (val >= 1000) return `₹${(val / 1000).toFixed(1)}k`;
    return `₹${Number(val).toFixed(0)}`;
  };

  const stockDistribution = data.distribution.map((d, index) => ({
    name: d.name,
    value: parseFloat(d.value),
    color: COLORS[index % COLORS.length]
  }));

  const stockLevels = data.stockLevels.map(d => ({
    name: d.name,
    current: parseInt(d.current),
    min: parseInt(d.min)
  }));

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <InsightsHeader 
        title="Inventory Insights" 
        subtitle="Real-time stock analytics and forecasting"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard label="Total Stock Value" value={formatCurrency(data.kpis.totalValuation)} trend="+5.2%" icon={Layers} color="emerald" />
        <StatCard label="Out of Stock" value={`${data.kpis.outOfStock} items`} trend={data.kpis.outOfStock > 0 ? "Alert" : "Good"} icon={PackageX} color={data.kpis.outOfStock > 0 ? "red" : "emerald"} />
        <StatCard label="Low Stock Items" value={`${data.kpis.lowStock} items`} trend="Warning" icon={AlertTriangle} color="orange" />
        <StatCard label="Damaged Stock" value={`₹${data.kpis.damagedStock}`} trend="-15%" icon={TrendingDown} color="red" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-8">
        <div className="xl:col-span-2 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[2.5rem] p-8 shadow-sm">
          <h3 className="text-lg font-black text-slate-900 dark:text-white tracking-tight mb-8">Stock Level Monitoring</h3>
          <div className="h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stockLevels}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 'bold', fill: '#94a3b8'}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 'bold', fill: '#94a3b8'}} />
                <Tooltip contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                <Legend iconType="circle" wrapperStyle={{paddingTop: '20px', fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase'}} />
                <Bar dataKey="current" name="Current Stock" fill="#10b981" radius={[8, 8, 0, 0]} />
                <Bar dataKey="min" name="Minimum Threshold" fill="#f43f5e" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[2.5rem] p-8 shadow-sm flex flex-col">
          <h3 className="text-lg font-black text-slate-900 dark:text-white tracking-tight mb-8">Inventory Distribution</h3>
          <div className="flex-1 h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={stockDistribution}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {stockDistribution.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend layout="vertical" align="right" verticalAlign="middle" iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-4 p-4 bg-orange-50 dark:bg-orange-900/10 rounded-2xl border border-orange-100 dark:border-orange-500/20">
            <div className="flex items-center gap-2 text-orange-700 dark:text-orange-400 mb-1">
              <AlertTriangle className="w-4 h-4" />
              <span className="text-[10px] font-black uppercase tracking-widest">Inventory Alert</span>
            </div>
            <p className="text-xs font-bold text-orange-600 dark:text-orange-300">Tomato stock is expected to fall below critical threshold within 48 hours.</p>
          </div>
        </div>
      </div>

      <InsightsTable 
        title="Inventory Movement Analytics (Recent)"
        headers={['Product', 'Current Stock', 'Min Threshold', 'Status']}
        rows={data.stockLevels.slice(0, 5).map(item => [
          item.name,
          `${item.current} units`,
          `${item.min} units`,
          item.current <= item.min ? 'Needs Reorder' : 'Healthy'
        ])}
      />
    </div>
  );
};

export default InventoryInsights;
