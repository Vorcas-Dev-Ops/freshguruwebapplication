import React, { useState, useEffect } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, 
  LineChart, Line, Legend, AreaChart, Area
} from 'recharts';
import { 
  Truck, Clock, MapPin, CheckCircle2, 
  AlertCircle, Activity, TrendingUp, User
} from 'lucide-react';
import StatCard from './components/StatCard';
import InsightsHeader from './components/InsightsHeader';
import InsightsTable from './components/InsightsTable';

const DeliveryInsights = () => {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetchDeliveryData();
  }, []);

  const fetchDeliveryData = async () => {
    try {
      const token = localStorage.getItem('admin_token');
      const res = await fetch('http://localhost:5055/api/insights/delivery', {
        headers: { Authorization: `Bearer ${token}` }
      });
      if (res.ok) {
        const json = await res.json();
        setData(json);
      }
    } catch (err) {
      console.error('Failed to fetch delivery insights', err);
    } finally {
      setLoading(false);
    }
  };

  if (loading || !data) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] text-slate-400">
        <Activity className="w-8 h-8 animate-spin mb-4 text-emerald-500" />
        <p className="text-[10px] font-black uppercase tracking-widest">Compiling Delivery Analytics...</p>
      </div>
    );
  }

  const deliveryPerformance = data.dailyStatus.map(d => ({
    name: d.name,
    successful: parseInt(d.successful),
    failed: parseInt(d.failed)
  }));

  const avgTimeTrend = [
    { name: 'Week 1', time: 42 },
    { name: 'Week 2', time: 38 },
    { name: 'Week 3', time: 35 },
    { name: 'Week 4', time: 32 },
  ];

  return (
    <div className="space-y-8 animate-in fade-in duration-700">
      <InsightsHeader 
        title="Delivery Insights" 
        subtitle="Logistics performance and driver efficiency"
      />

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        <StatCard label="Total Deliveries" value={data.kpis.totalDeliveries.toString()} trend="+12.4%" icon={Truck} color="emerald" />
        <StatCard label="Active Drivers" value={data.kpis.activeDrivers.toString()} trend="+2" icon={User} color="blue" />
        <StatCard label="Success Rate" value={`${data.kpis.successRate}%`} trend="+1.2%" icon={CheckCircle2} color="emerald" />
        <StatCard label="Failed Deliveries" value={data.kpis.failedDeliveries.toString()} trend="-2" icon={AlertCircle} color="red" />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-8">
        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[2.5rem] p-8 shadow-sm">
          <h3 className="text-lg font-black text-slate-900 dark:text-white tracking-tight mb-8">Daily Delivery Status</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={deliveryPerformance}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 'bold', fill: '#94a3b8'}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 'bold', fill: '#94a3b8'}} />
                <Tooltip contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                <Legend iconType="circle" wrapperStyle={{paddingTop: '20px', fontSize: '10px', fontWeight: 'bold', textTransform: 'uppercase'}} />
                <Bar dataKey="successful" name="Successful" fill="#10b981" radius={[8, 8, 0, 0]} />
                <Bar dataKey="failed" name="Failed" fill="#f43f5e" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-[2.5rem] p-8 shadow-sm">
          <h3 className="text-lg font-black text-slate-900 dark:text-white tracking-tight mb-8">Average Delivery Time Trend (Min)</h3>
          <div className="h-[300px]">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={avgTimeTrend}>
                <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#f1f5f9" />
                <XAxis dataKey="name" axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 'bold', fill: '#94a3b8'}} dy={10} />
                <YAxis axisLine={false} tickLine={false} tick={{fontSize: 10, fontWeight: 'bold', fill: '#94a3b8'}} />
                <Tooltip contentStyle={{ borderRadius: '16px', border: 'none', boxShadow: '0 10px 15px -3px rgb(0 0 0 / 0.1)' }} />
                <Line type="monotone" dataKey="time" stroke="#8b5cf6" strokeWidth={3} dot={{r: 4, fill: '#8b5cf6'}} />
              </LineChart>
            </ResponsiveContainer>
          </div>
        </div>
      </div>

      <InsightsTable 
        title="Driver Performance Ledger"
        headers={['Driver Name', 'Total Trips', 'Success Rate', 'Avg Time', 'Rating']}
        rows={data.driverPerformance.map(d => [
          d['Driver Name'],
          d['Total Trips'],
          `${d['Success Rate'] || 0}%`,
          d['Avg Time'],
          d['Rating']
        ])}
      />
    </div>
  );
};

export default DeliveryInsights;
