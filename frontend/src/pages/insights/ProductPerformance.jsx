import React, { useState, useEffect } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  Cell, PieChart, Pie, Legend
} from 'recharts';
import { 
  ShoppingBag, Star, TrendingUp, TrendingDown, 
  Package, Tag, Award, BarChart3, Activity
} from 'lucide-react';
import StatCard from './components/StatCard';
import InsightsHeader from './components/InsightsHeader';
import InsightsTable from './components/InsightsTable';

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#6366f1', '#ec4899', '#8b5cf6'];

const ProductPerformance = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchProductData();
  }, []);

  const fetchProductData = async () => {
    try {
      const token = localStorage.getItem('admin_token');
      const res = await fetch('http://localhost:5055/api/insights/products', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error('Failed to fetch product insights', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-slate-400">
        <Activity className="w-8 h-8 animate-spin mb-4 text-emerald-500" />
        <p className="text-[10px] font-black uppercase tracking-widest">Compiling Product Analytics...</p>
      </div>
    );
  }

  const formatCurrency = (val) => {
    if (val >= 100000) return `₹${(val / 100000).toFixed(2)}L`;
    if (val >= 1000) return `₹${(val / 1000).toFixed(1)}k`;
    return `₹${Number(val).toFixed(0)}`;
  };

  const topProducts = data.topProducts.map(p => ({
    name: p.name,
    sales: parseFloat(p.sales),
    profit: parseFloat(p.profit)
  }));

  const categoryPerformance = data.categoryPerformance.map((c, idx) => ({
    name: c.name,
    value: parseFloat(c.value),
    color: COLORS[idx % COLORS.length]
  }));

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <InsightsHeader 
        title="Product Performance" 
        subtitle="SKU-level profitability and sales analytics"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard label="Top Selling SKU" value={data.kpis.topSellingSku} sub={`${data.kpis.topSellingVolume} units`} icon={Award} color="emerald" />
        <StatCard label="Highest Margin" value={data.kpis.highestMargin} sub={data.kpis.highestMarginVal} icon={TrendingUp} color="blue" />
        <StatCard label="Slowest Mover" value={data.kpis.slowestMover} sub="Low turn" icon={TrendingDown} color="red" />
        <StatCard label="Total SKU Count" value={data.kpis.totalSkus.toString()} trend="Active" icon={Tag} color="purple" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[2.5rem] p-8 shadow-sm">
          <h3 className="text-lg font-black text-slate-900 dark:text-white tracking-tight mb-8">Top Products: Sales vs Profit</h3>
          <div className="h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topProducts}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 'bold', fill: '#94a3b8'}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 'bold', fill: '#94a3b8'}} />
                <Tooltip contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                <Legend iconType="circle" wrapperStyle={{paddingTop: '20px', fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase'}} />
                <Bar dataKey="sales" name="Sales Volume" fill="#10b981" radius={[8, 8, 0, 0]} />
                <Bar dataKey="profit" name="Gross Profit" fill="#3b82f6" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[2.5rem] p-8 shadow-sm">
          <h3 className="text-lg font-black text-slate-900 dark:text-white tracking-tight mb-8">Category Revenue Share</h3>
          <div className="h-[350px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={categoryPerformance}
                  cx="50%"
                  cy="50%"
                  innerRadius={70}
                  outerRadius={100}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {categoryPerformance.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <InsightsTable 
        title="SKU Profitability Matrix"
        headers={['Product Name', 'Cost Price', 'Selling Price', 'Profit/Unit', 'Sales Velocity']}
        rows={data.skuMatrix.map(s => [
          s['Product Name'],
          `₹${s['Cost Price']}`,
          `₹${s['Selling Price']}`,
          `₹${s['Profit/Unit']}`,
          parseInt(s['Volume']) > 100 ? 'High' : parseInt(s['Volume']) > 50 ? 'Medium' : 'Low'
        ])}
      />
    </div>
  );
};

export default ProductPerformance;
