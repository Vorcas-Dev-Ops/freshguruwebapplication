import React, { useState, useEffect } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  PieChart, Pie, Cell, Legend, LineChart, Line
} from 'recharts';
import { 
  Wallet, CreditCard, Banknote, QrCode, 
  TrendingUp, Clock, AlertCircle, ShieldCheck, Activity
} from 'lucide-react';
import StatCard from './components/StatCard';
import InsightsHeader from './components/InsightsHeader';
import InsightsTable from './components/InsightsTable';

const COLORS = ['#10b981', '#3b82f6', '#f59e0b', '#f43f5e', '#8b5cf6'];

const PaymentInsights = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchPaymentData();
  }, []);

  const fetchPaymentData = async () => {
    try {
      const token = localStorage.getItem('admin_token');
      const res = await fetch('http://localhost:5055/api/insights/payments', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error('Failed to fetch payment insights', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-slate-400">
        <Activity className="w-8 h-8 animate-spin mb-4 text-emerald-500" />
        <p className="text-[10px] font-black uppercase tracking-widest">Compiling Payment Analytics...</p>
      </div>
    );
  }

  const formatCurrency = (val) => {
    if (val >= 100000) return `₹${(val / 100000).toFixed(2)}L`;
    if (val >= 1000) return `₹${(val / 1000).toFixed(1)}k`;
    return `₹${Number(val).toFixed(0)}`;
  };

  const paymentMethods = data.methods.map((m, idx) => ({
    name: m.name,
    value: parseFloat(m.value),
    color: COLORS[idx % COLORS.length]
  }));

  const collectionEfficiency = [
    { name: 'Jan', efficiency: 92 },
    { name: 'Feb', efficiency: 88 },
    { name: 'Mar', efficiency: 94 },
    { name: 'Apr', efficiency: 91 },
    { name: 'May', efficiency: 95 },
    { name: 'Jun', efficiency: 97 },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <InsightsHeader 
        title="Payment Insights" 
        subtitle="Financial collections and credit monitoring"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard label="Total Collections" value={formatCurrency(data.kpis.totalCollections)} trend="+15.4%" icon={Wallet} color="emerald" />
        <StatCard label="Pending Payments" value={formatCurrency(data.kpis.pendingPayments)} trend="-8.2%" icon={Clock} color="orange" />
        <StatCard label="Overdue Invoices" value={data.kpis.overdueInvoices.toString()} trend={data.kpis.overdueInvoices > 0 ? "Alert" : "Good"} icon={AlertCircle} color={data.kpis.overdueInvoices > 0 ? "red" : "emerald"} />
        <StatCard label="Credit Utilization" value={`${data.kpis.creditUtilization}%`} trend="+4.1%" icon={CreditCard} color="blue" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[2.5rem] p-8 shadow-sm">
          <h3 className="text-lg font-black text-slate-900 dark:text-white tracking-tight mb-8">Collection Efficiency (%)</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={collectionEfficiency}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 'bold', fill: '#94a3b8'}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 'bold', fill: '#94a3b8'}} domain={[80, 100]} />
                <Tooltip contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                <Line type="monotone" dataKey="efficiency" stroke="#10b981" strokeWidth={3} dot={{r: 4, fill: '#10b981'}} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[2.5rem] p-8 shadow-sm flex flex-col">
          <h3 className="text-lg font-black text-slate-900 dark:text-white tracking-tight mb-8">Payment Method Usage</h3>
          <div className="flex-1 h-[250px]">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={paymentMethods}
                  cx="50%"
                  cy="50%"
                  innerRadius={60}
                  outerRadius={80}
                  paddingAngle={5}
                  dataKey="value"
                >
                  {paymentMethods.map((entry, index) => (
                    <Cell key={`cell-${index}`} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip />
                <Legend layout="vertical" align="right" verticalAlign="middle" iconType="circle" />
              </PieChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <InsightsTable 
        title="Due Aging Analysis"
        headers={['Partner', 'Days Overdue', 'Outstanding Amount', 'Last Paid', 'Status']}
        rows={data.dueAnalysis.map(d => [
          d['Partner'] || 'Unknown Partner',
          `${Math.floor(d['Days Overdue'] || 0)} Days`,
          formatCurrency(d['Outstanding Amount']),
          new Date(d['Last Paid']).toLocaleDateString('en-GB'),
          (d['Days Overdue'] > 30) ? 'Critical' : (d['Days Overdue'] > 7) ? 'Warning' : 'Healthy'
        ])}
      />
    </div>
  );
};

export default PaymentInsights;
