import React, { useState, useEffect } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  LineChart, Line, Legend, AreaChart, Area
} from 'recharts';
import { 
  Users, UserPlus, UserCheck, CreditCard, 
  TrendingUp, Award, Clock, Heart, Activity
} from 'lucide-react';
import StatCard from './components/StatCard';
import InsightsHeader from './components/InsightsHeader';
import InsightsTable from './components/InsightsTable';

const CustomerInsights = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchCustomerData();
  }, []);

  const fetchCustomerData = async () => {
    try {
      const token = localStorage.getItem('admin_token');
      const res = await fetch('http://localhost:5055/api/insights/customers', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error('Failed to fetch customer insights', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-slate-400">
        <Activity className="w-8 h-8 animate-spin mb-4 text-emerald-500" />
        <p className="text-[10px] font-black uppercase tracking-widest">Compiling Customer Analytics...</p>
      </div>
    );
  }

  const formatCurrency = (val) => {
    if (val >= 100000) return `₹${(val / 100000).toFixed(2)}L`;
    if (val >= 1000) return `₹${(val / 1000).toFixed(1)}k`;
    return `₹${Number(val).toFixed(0)}`;
  };

  const acquisitionData = data.channels.map(d => ({
    name: d.name,
    organic: parseInt(d.new_customers),
    referral: Math.floor(parseInt(d.new_customers) * 0.3) // Mock referral as 30% of new
  }));

  const retentionTrend = [
    { name: 'Jan', rate: 78 },
    { name: 'Feb', rate: 82 },
    { name: 'Mar', rate: 80 },
    { name: 'Apr', rate: 85 },
    { name: 'May', rate: 84 },
    { name: 'Jun', rate: data.kpis.retentionRate || 88 },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <InsightsHeader 
        title="Customer Insights" 
        subtitle="Behavioral analytics and loyalty mapping"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        <StatCard label="Total Customers" value={data.kpis.totalCustomers.toString()} trend="+12.4%" icon={Users} color="emerald" />
        <StatCard label="Frequent Buyers" value={data.kpis.frequentBuyers.toString()} trend="+8.2%" icon={UserCheck} color="blue" />
        <StatCard label="Credit Customers" value={data.kpis.creditCustomers.toString()} trend="+5.4%" icon={CreditCard} color="orange" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[2.5rem] p-8 shadow-sm">
          <h3 className="text-lg font-black text-slate-900 dark:text-white tracking-tight mb-8">Customer Acquisition Channels</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={acquisitionData}>
                <defs>
                  <linearGradient id="colorOrg" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor="#10b981" stopOpacity={0.1}/>
                    <stop offset="95%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 'bold', fill: '#94a3b8'}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 'bold', fill: '#94a3b8'}} />
                <Tooltip contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                <Legend iconType="circle" wrapperStyle={{paddingTop: '20px', fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase'}} />
                <Area type="monotone" dataKey="organic" name="Organic Growth" stroke="#10b981" fillOpacity={1} fill="url(#colorOrg)" />
                <Area type="monotone" dataKey="referral" name="Referral Program" stroke="#3b82f6" fillOpacity={0} />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[2.5rem] p-8 shadow-sm">
          <h3 className="text-lg font-black text-slate-900 dark:text-white tracking-tight mb-8">Retention Index Trend</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={retentionTrend}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 'bold', fill: '#94a3b8'}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 'bold', fill: '#94a3b8'}} domain={[60, 100]} />
                <Tooltip contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                <Line type="monotone" dataKey="rate" name="Retention %" stroke="#8b5cf6" strokeWidth={3} dot={{r: 4, fill: '#8b5cf6', strokeWidth: 2, stroke: '#fff'}} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <InsightsTable 
        title="Top Revenue Contributors"
        headers={['Customer Name', 'Total Orders', 'Revenue Share', 'Outstanding Dues', 'Loyalty Tier']}
        rows={data.topCustomers.map((c, i) => [
          c['Customer Name'] || 'Walk-in Customer',
          c['Total Orders'],
          formatCurrency(c['Revenue Share']),
          formatCurrency(c['Outstanding Dues'] || 0),
          i === 0 ? 'Platinum' : i < 3 ? 'Gold' : 'Silver'
        ])}
      />
    </div>
  );
};

export default CustomerInsights;
