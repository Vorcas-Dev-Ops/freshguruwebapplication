import React, { useState } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { 
  Download, 
  Filter, 
  FileText, 
  Calendar, 
  ChevronDown,
  LayoutDashboard,
  TrendingUp,
  Package,
  Users,
  Wallet,
  Truck,
  Building2,
  Tag,
  Landmark,
  Sparkles
} from 'lucide-react';

const InsightsHeader = ({ title, subtitle, onExportPDF, onDateChange, selectedDateRange = '30days' }) => {
  const navigate = useNavigate();
  const location = useLocation();
  const [isOpen, setIsOpen] = useState(false);
  const [isDateOpen, setIsDateOpen] = useState(false);

  const reports = [
    { label: 'Real-Time Overview', path: '/insights/overview', icon: LayoutDashboard },
    { label: 'Inventory Insights', path: '/insights/inventory', icon: Package },
    { label: 'Customer Insights', path: '/insights/customers', icon: Users },
    { label: 'Payment Insights', path: '/insights/payments', icon: Wallet },
    { label: 'Delivery Insights', path: '/insights/delivery', icon: Truck },
    { label: 'Product Performance', path: '/insights/products', icon: Tag },
    { label: 'Financial Insights', path: '/insights/financial', icon: Landmark },
    { label: 'Forecast & Trends', path: '/insights/forecast', icon: Sparkles },
  ];

  const dateRanges = [
    { value: '7days', label: 'Last 7 Days' },
    { value: '30days', label: 'Last 30 Days' },
    { value: 'thisMonth', label: 'This Month' },
    { value: 'allTime', label: 'All Time' }
  ];

  const currentDateRangeLabel = dateRanges.find(d => d.value === selectedDateRange)?.label || 'Last 30 Days';

  const currentReport = reports.find(r => r.path === location.pathname) || reports[0];

  const Icon = currentReport?.icon || LayoutDashboard;

  return (
    <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-6 mb-8 relative">
      <div className="flex items-center gap-6">
        <div className="flex items-start gap-3">
          
          <div>
            <h2 className="text-3xl font-black text-slate-900 dark:text-white tracking-tighter leading-none">{title}</h2>
            
          </div>
        </div>

        {/* Switch Report Dropdown */}
        <div className="relative">
          <button 
            onClick={() => setIsOpen(!isOpen)}
            className="group flex items-center gap-3 px-5 py-2.5 bg-emerald-50 dark:bg-emerald-900/20 border border-emerald-100 dark:border-emerald-500/30 text-emerald-700 dark:text-emerald-400 rounded-2xl text-[11px] font-black uppercase tracking-widest hover:bg-emerald-100 dark:hover:bg-emerald-900/40 transition-all shadow-sm active:scale-95"
          >
            <currentReport.icon className="w-4 h-4" />
            <span>Switch Analytics</span>
            <ChevronDown className={`w-3.5 h-3.5 transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`} />
          </button>

          {isOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setIsOpen(false)} />
              <div className="absolute left-0 mt-3 w-72 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl shadow-2xl shadow-emerald-900/20 z-50 py-3 animate-in fade-in slide-in-from-top-2 duration-300">
                <div className="px-5 py-2 mb-2">
                  <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">Select Report Category</p>
                </div>
                <div className="max-h-[400px] overflow-y-auto no-scrollbar">
                  {reports.map((report) => (
                    <button
                      key={report.path}
                      onClick={() => {
                        navigate(report.path);
                        setIsOpen(false);
                      }}
                      className={`w-full flex items-center gap-3 px-5 py-3 text-left transition-all ${
                        location.pathname === report.path 
                          ? 'bg-emerald-50 dark:bg-emerald-900/20 text-emerald-700 dark:text-emerald-400 font-bold' 
                          : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      <div className={`p-2 rounded-xl ${location.pathname === report.path ? 'bg-emerald-100 dark:bg-emerald-800/40' : 'bg-slate-50 dark:bg-slate-800'}`}>
                        <report.icon className="w-4 h-4" />
                      </div>
                      <span className="text-[13px] font-semibold">{report.label}</span>
                    </button>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {/* Date Range Picker Dropdown */}
        <div className="relative">
          <button 
            onClick={() => setIsDateOpen(!isDateOpen)}
            className="flex items-center gap-2 px-4 py-2.5 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 text-slate-500 rounded-xl text-[10px] font-black uppercase tracking-widest hover:border-emerald-500 transition-all shadow-sm"
          >
            <Calendar className="w-4 h-4 text-emerald-600" />
            {currentDateRangeLabel}
            <ChevronDown className={`w-3 h-3 ml-1 transition-transform ${isDateOpen ? 'rotate-180' : ''}`} />
          </button>
          
          {isDateOpen && (
            <>
              <div className="fixed inset-0 z-40" onClick={() => setIsDateOpen(false)} />
              <div className="absolute right-0 mt-2 w-48 bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-2xl shadow-xl z-50 py-2">
                {dateRanges.map((range) => (
                  <button
                    key={range.value}
                    onClick={() => {
                      onDateChange?.(range.value);
                      setIsDateOpen(false);
                    }}
                    className={`w-full text-left px-4 py-2 text-xs font-bold transition-colors ${
                      selectedDateRange === range.value 
                        ? 'text-emerald-600 bg-emerald-50 dark:bg-emerald-900/20' 
                        : 'text-slate-600 dark:text-slate-400 hover:bg-slate-50 dark:hover:bg-slate-800'
                    }`}
                  >
                    {range.label}
                  </button>
                ))}
              </div>
            </>
          )}
        </div>

        <div className="flex items-center gap-1">
          <button 
            onClick={onExportPDF}
            className="flex items-center gap-2 px-4 py-2.5 bg-slate-800 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-slate-900 transition-all shadow-lg"
          >
            <FileText className="w-4 h-4" /> Download PDF
          </button>
        </div>
      </div>
    </div>
  );
};

export default InsightsHeader;
