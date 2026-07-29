import React, { useState, useRef, useEffect } from 'react';
import { useSearchParams } from 'react-router-dom';
import InvoiceCustomization from './InvoiceCustomization';
import Backup from './Backup';
import { useUser } from '../context/UserContext';
import {
  Building2, Users2, Percent, BellRing, Save, ChevronRight,
  CheckCircle2, Plus, ShieldCheck, Mail, MessageSquare, Smartphone,
  Globe, MapPin, FileText, Clock, Trash2, Lock, Eye, Edit3,
  Truck, Package, ShoppingCart, CreditCard, Gift, Bell,
  Database, Shield, Upload, Camera, Phone, Hash, AlignLeft,
  ToggleLeft, Wallet, QrCode, Banknote, Star, AlertTriangle,
  Key, History, Monitor, Zap, Settings as SettingsIcon, X,
  ChevronDown, Info, Check, IndianRupee, Layers, BarChart3
} from 'lucide-react';

// ─── Animated Toggle ──────────────────────────────────────────────────────────
const Toggle = ({ value, onChange, color = '#0a4a34' }) => (
  <button
    onClick={() => onChange(!value)}
    className={`relative w-12 h-6 rounded-full transition-all duration-300 flex-shrink-0 ${value ? 'shadow-lg' : 'bg-slate-200'}`}
    style={value ? { backgroundColor: color } : {}}
  >
    <div className={`absolute top-1 w-4 h-4 rounded-full bg-white shadow-md transition-all duration-300 ${value ? 'left-7' : 'left-1'}`} />
  </button>
);

// ─── Reusable UI Atoms ────────────────────────────────────────────────────────
const Label = ({ children }) => (
  <label className="block text-[9px] font-black text-slate-400 uppercase tracking-widest ml-1 mb-1.5">{children}</label>
);

const Input = ({ icon: Icon, className = '', ...props }) => (
  <div className="relative">
    {Icon && <Icon className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-300" />}
    <input
      className={`w-full ${Icon ? 'pl-11' : 'px-5'} pr-5 py-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-2xl text-[13px] font-bold text-slate-900 dark:text-white outline-none focus:ring-4 focus:ring-emerald-500/10 focus:bg-white dark:focus:bg-slate-900 transition-all placeholder:text-slate-300 ${className}`}
      {...props}
    />
  </div>
);

const Select = ({ children, ...props }) => (
  <select
    className="w-full px-5 py-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-2xl text-[13px] font-bold text-slate-900 dark:text-white outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all appearance-none"
    {...props}
  >
    {children}
  </select>
);

const Card = ({ children, className = '' }) => (
  <div className={`bg-white dark:bg-slate-900 border border-slate-100 dark:border-slate-800 rounded-3xl p-6 shadow-sm ${className}`}>
    {children}
  </div>
);

const CardHeader = ({ title, desc, icon: Icon, color = '#0a4a34' }) => (
  <div className="flex items-center gap-3 mb-6 pb-5 border-b border-slate-50 dark:border-slate-800">
    <div className="w-9 h-9 rounded-xl flex items-center justify-center" style={{ backgroundColor: color + '15' }}>
      <Icon className="w-4.5 h-4.5" style={{ color }} />
    </div>
    <div>
      <h4 className="text-[12px] font-black text-slate-900 dark:text-white uppercase tracking-tight">{title}</h4>
      {desc && <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">{desc}</p>}
    </div>
  </div>
);

const SaveBar = ({ onSave, saving }) => {
  const [showSaved, setShowSaved] = useState(false);
  const prevSaving = useRef(saving);

  useEffect(() => {
    if (prevSaving.current === true && saving === false) {
      setShowSaved(true);
      const t = setTimeout(() => setShowSaved(false), 2000);
      return () => clearTimeout(t);
    }
    prevSaving.current = saving;
  }, [saving]);

  return (
    <div className="sticky bottom-0 bg-white/90 dark:bg-slate-900/90 backdrop-blur-sm border-t border-slate-100 dark:border-slate-800 px-6 py-4 -mx-6 -mb-6 rounded-b-3xl flex items-center justify-between z-10">
      <p className="text-[9px] font-black text-slate-400 uppercase tracking-widest">
        {showSaved ? <span className="text-emerald-500 transition-colors">Changes Saved Successfully</span> : 'Unsaved changes will be lost'}
      </p>
      <button
        onClick={onSave}
        disabled={saving || showSaved}
        className={`flex items-center gap-2 px-6 py-3 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all active:scale-95 disabled:opacity-60 ${showSaved ? 'bg-emerald-600' : 'bg-[#0a4a34] hover:bg-emerald-900'}`}
      >
        {saving ? <Clock className="w-3.5 h-3.5 animate-spin" /> : (showSaved ? <CheckCircle2 className="w-3.5 h-3.5" /> : <Save className="w-3.5 h-3.5" />)}
        {saving ? 'Saving...' : (showSaved ? 'Saved' : 'Save Changes')}
      </button>
    </div>
  );
};

const ToggleRow = ({ label, desc, value, onChange }) => (
  <div className="flex items-center justify-between py-4 border-b border-slate-50 dark:border-slate-800 last:border-0">
    <div className="pr-6">
      <p className="text-[12px] font-black text-slate-800 dark:text-white uppercase tracking-tight">{label}</p>
      {desc && <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">{desc}</p>}
    </div>
    <Toggle value={value} onChange={onChange} />
  </div>
);

const SectionTitle = ({ title, desc }) => null;

// ─── NAV ITEMS ────────────────────────────────────────────────────────────────
const NAV = [
  { id: 'general',       label: 'General Settings',         icon: SettingsIcon,  color: '#0a4a34' },
  { id: 'invoice',       label: 'Invoice Designer',          icon: FileText,      color: '#6366f1' },
  { id: 'backup',        label: 'Backup & Restore',          icon: Database,      color: '#0ea5e9' },
  { id: 'roles',         label: 'Roles & Permissions',       icon: Users2,        color: '#f59e0b' },
  { id: 'inventory',     label: 'Inventory Settings',        icon: Package,       color: '#8b5cf6' },
  { id: 'orders',        label: 'Order Rules',               icon: ShoppingCart,  color: '#ef4444' },
  { id: 'payments',      label: 'Payment Settings',          icon: CreditCard,    color: '#f97316' },
  { id: 'notifications', label: 'Notifications',             icon: BellRing,      color: '#14b8a6' },
  { id: 'security',      label: 'Security Settings',         icon: Shield,        color: '#64748b' },
];

// ═══════════════════════════════════════════════════════════════
//  SECTION: GENERAL SETTINGS
// ═══════════════════════════════════════════════════════════════
const BusinessProfile = () => {
  const [saving, setSaving] = useState(false);
  const [adminSaving, setAdminSaving] = useState(false);
  const { profile } = useUser();
  const [adminForm, setAdminForm] = useState({ name: '', image_url: '' });
  const adminFileRef = useRef();

  const [form, setForm] = useState({
    name: '', gstin: '', phone: '', email: '', website: '',
    address: '', city: '', state: '', pincode: '', logo_url: '',
    referral_coins: 50, credit_limit: 10000, per_order_coins: 5
  });
  const fileRef = useRef();

  useEffect(() => {
    if (profile) {
      setAdminForm({ name: profile.name || '', image_url: profile.image_url || '' });
    }
  }, [profile]);

  useEffect(() => {
    const fetchProfile = async () => {
      try {
        const res = await fetch('http://localhost:5055/api/settings/profile', {
          headers: { Authorization: `Bearer ${localStorage.getItem('admin_token')}` }
        });
        if (res.ok) {
          const data = await res.json();
          if (data && data.id) {
            setForm({
              name: data.business_name || '',
              gstin: data.gstin || '',
              phone: data.phone || '',
              email: data.email || '',
              website: data.website || '',
              address: data.address || '',
              city: data.city || '',
              state: data.state || '',
              pincode: data.pincode || '',
              logo_url: data.logo_url || '',
              referral_coins: data.referral_coins ?? 50,
              credit_limit: data.credit_limit ?? 10000,
              per_order_coins: data.per_order_coins ?? 5
            });
          }
        }
      } catch (_) {}
    };
    fetchProfile();
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      await fetch('http://localhost:5055/api/settings/profile', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('admin_token')}` },
        body: JSON.stringify({
          business_name: form.name,
          gstin: form.gstin,
          phone: form.phone,
          email: form.email,
          website: form.website,
          address: form.address,
          city: form.city,
          state: form.state,
          pincode: form.pincode,
          logo_url: form.logo_url,
          referral_coins: parseInt(form.referral_coins) || 0,
          credit_limit: parseFloat(form.credit_limit) || 0,
          per_order_coins: parseInt(form.per_order_coins) || 0
        })
      });
      window.location.reload();
    } catch (_) {}
    setTimeout(() => setSaving(false), 1200);
  };

  const saveAdmin = async () => {
    setAdminSaving(true);
    try {
      await fetch('http://localhost:5055/api/auth/profile', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('admin_token')}` },
        body: JSON.stringify({ name: adminForm.name, image_url: adminForm.image_url })
      });
      window.location.reload();
    } catch (_) {}
    setTimeout(() => setAdminSaving(false), 1200);
  };

  const set = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));
  
  const handleLogoUpload = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = () => setForm(f => ({ ...f, logo_url: String(reader.result || '') }));
      reader.readAsDataURL(file);
    }
  };

  return (
    <div className="space-y-6 animate-in slide-in-from-right-4 duration-400">
      <SectionTitle title="General Settings" desc="Core identity, location metadata, and reward limits for your ERP" />

      {/* Admin Profile Card */}
      <Card>
        <CardHeader title="Admin Profile" desc="Super Admin Identity & Avatar" icon={Users2} color="#6366f1" />
        <div className="flex flex-col md:flex-row items-start md:items-center gap-6 mb-6">
          <div className="w-24 h-24 bg-gradient-to-br from-indigo-50 to-indigo-100 rounded-full flex items-center justify-center border-2 border-dashed border-indigo-200 cursor-pointer hover:border-indigo-400 transition-colors overflow-hidden" onClick={() => adminFileRef.current?.click()}>
            {adminForm.image_url ? (
              <img src={adminForm.image_url} alt="Admin" className="w-full h-full object-cover" />
            ) : (
              <Camera className="w-8 h-8 text-indigo-400" />
            )}
          </div>
          <input ref={adminFileRef} type="file" accept="image/*" className="hidden" onChange={(e) => {
            const file = e.target.files?.[0];
            if (file) {
              const reader = new FileReader();
              reader.onload = () => setAdminForm(f => ({ ...f, image_url: String(reader.result || '') }));
              reader.readAsDataURL(file);
            }
          }} />
          <div className="flex-1 w-full">
            <Label>Admin Full Name</Label>
            <Input icon={Users2} value={adminForm.name} onChange={(e) => setAdminForm(f => ({ ...f, name: e.target.value }))} placeholder="Admin Name" />
          </div>
        </div>
        <SaveBar onSave={saveAdmin} saving={adminSaving} />
      </Card>

      {/* Logo Card */}
      <Card>
        <CardHeader title="Brand Identity" desc="Logo & visual branding" icon={Camera} color="#0a4a34" />
        <div className="flex items-center gap-6">
          <div className="w-24 h-24 bg-gradient-to-br from-emerald-50 to-emerald-100 rounded-2xl flex items-center justify-center border-2 border-dashed border-emerald-200 cursor-pointer hover:border-emerald-400 transition-colors overflow-hidden" onClick={() => fileRef.current?.click()}>
            {form.logo_url ? (
              <img src={form.logo_url} alt="Logo" className="w-full h-full object-contain" />
            ) : (
              <Camera className="w-8 h-8 text-emerald-400" />
            )}
          </div>
          <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleLogoUpload} />
          <div>
            <p className="text-[13px] font-black text-slate-900 dark:text-white">Upload Business Logo</p>
            <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">PNG, SVG or JPG — Max 2MB</p>
            <button onClick={() => fileRef.current?.click()} className="mt-3 px-5 py-2 bg-[#0a4a34] text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-emerald-900 transition-all">
              Choose File
            </button>
          </div>
        </div>
      </Card>

      {/* Business Details */}
      <Card>
        <CardHeader title="Business Information" desc="Name, tax, and contact details" icon={Building2} color="#0a4a34" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <Label>Business Name</Label>
            <Input icon={Building2} value={form.name} onChange={set('name')} placeholder="Your Business Name" />
          </div>
          <div>
            <Label>GSTIN</Label>
            <Input icon={Hash} value={form.gstin} onChange={set('gstin')} placeholder="29AAAAA0000A1Z5" />
          </div>
          <div>
            <Label>Phone Number</Label>
            <Input icon={Phone} value={form.phone} onChange={set('phone')} placeholder="+91 XXXXX XXXXX" />
          </div>
          <div>
            <Label>Email Address</Label>
            <Input icon={Mail} value={form.email} onChange={set('email')} placeholder="ops@yourbusiness.in" />
          </div>
          <div className="md:col-span-2">
            <Label>Website</Label>
            <Input icon={Globe} value={form.website} onChange={set('website')} placeholder="www.yourbusiness.in" />
          </div>
        </div>
        <SaveBar onSave={save} saving={saving} />
      </Card>

      {/* Address */}
      <Card>
        <CardHeader title="Business Address" desc="Warehouse and operational location" icon={MapPin} color="#6366f1" />
        <div className="space-y-4">
          <div>
            <Label>Full Address</Label>
            <div className="relative">
              <MapPin className="absolute left-4 top-4 w-4 h-4 text-slate-300" />
              <textarea value={form.address} onChange={set('address')} rows={3}
                className="w-full pl-11 pr-5 py-3.5 bg-slate-50 dark:bg-slate-950 border border-slate-100 dark:border-slate-800 rounded-2xl text-[13px] font-bold text-slate-900 dark:text-white outline-none focus:ring-4 focus:ring-emerald-500/10 transition-all resize-none" />
            </div>
          </div>
          <div className="grid grid-cols-3 gap-4">
            <div><Label>City</Label><Input value={form.city} onChange={set('city')} /></div>
            <div><Label>State</Label><Input value={form.state} onChange={set('state')} /></div>
            <div><Label>Pincode</Label><Input value={form.pincode} onChange={set('pincode')} /></div>
          </div>
        </div>
      </Card>

      {/* Rewards & Limits Card */}
      <Card>
        <CardHeader title="Rewards & Limits" desc="Configure Loyalty Coins and Credit Limits" icon={Gift} color="#14b8a6" />
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div>
            <Label>Referral Coins</Label>
            <Input icon={Gift} type="number" value={form.referral_coins} onChange={set('referral_coins')} placeholder="50" />
            <p className="text-[9px] text-slate-400 mt-1 font-semibold">Coins given for using a referral code</p>
          </div>
          <div>
            <Label>Credit Limit (₹)</Label>
            <Input icon={IndianRupee} type="number" value={form.credit_limit} onChange={set('credit_limit')} placeholder="10000" />
            <p className="text-[9px] text-slate-400 mt-1 font-semibold">Max credit limit for a partner</p>
          </div>
          <div>
            <Label>Coins per Order</Label>
            <Input icon={Gift} type="number" value={form.per_order_coins} onChange={set('per_order_coins')} placeholder="5" />
            <p className="text-[9px] text-slate-400 mt-1 font-semibold">Coins earned for every order</p>
          </div>
        </div>
      </Card>

      <SaveBar onSave={save} saving={saving} />
    </div>
  );
};

// InvoiceDesigner and BackupRestore are handled by imported components.

// ═══════════════════════════════════════════════════════════════
//  SECTION: ROLES & PERMISSIONS
// ═══════════════════════════════════════════════════════════════
const RolesPermissions = () => {
  const [saving, setSaving] = useState(false);
  const [users, setUsers] = useState([]);
  const [editingUserId, setEditingUserId] = useState(null);
  const [selectedRole, setSelectedRole] = useState('Admin');

  const fetchUsers = async () => {
    try {
      const res = await fetch('http://localhost:5055/api/settings/roles', {
        headers: { Authorization: `Bearer ${localStorage.getItem('admin_token')}` }
      });
      if (res.ok) {
        const data = await res.json();
        setUsers(data);
      }
    } catch (_) {}
  };

  useEffect(() => {
    fetchUsers();
  }, []);

  const handleUpdateRole = async (userId, newRole) => {
    setSaving(true);
    try {
      const res = await fetch('http://localhost:5055/api/settings/roles', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('admin_token')}` },
        body: JSON.stringify({ id: userId, role: newRole })
      });
      if (res.ok) {
        fetchUsers();
        setEditingUserId(null);
      }
    } catch (_) {}
    setTimeout(() => setSaving(false), 800);
  };

  const rolesInfo = {
    'Super Admin': { color: '#ef4444', pages: 'All Pages · All Modules' },
    'Main Admin': { color: '#f59e0b', pages: 'Dashboard · Inventory · Orders · Reports' },
    'Delivery Manager': { color: '#10b981', pages: 'Dashboard · Delivery · Orders' },
    'Inventory Staff': { color: '#6366f1', pages: 'Inventory · Farm Inventory' },
  };

  const permissions = ['Dashboard', 'Inventory', 'Farm Inventory', 'Orders', 'Delivery', 'Expenses', 'Reports', 'Partners', 'Banners', 'Insights', 'Settings'];

  return (
    <div className="space-y-6 animate-in slide-in-from-right-4 duration-400">
      <SectionTitle title="Roles & Permissions" desc="Control who accesses what in your system" />

      <Card>
        <div className="flex items-center justify-between mb-6 pb-5 border-b border-slate-50 dark:border-slate-800">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-amber-50 flex items-center justify-center"><Users2 className="w-4.5 h-4.5 text-amber-600" /></div>
            <div>
              <h4 className="text-[12px] font-black text-slate-900 dark:text-white uppercase tracking-tight">System Users & Roles</h4>
              <p className="text-[9px] text-slate-400 font-bold uppercase tracking-widest mt-0.5">Manage administrative credentials</p>
            </div>
          </div>
        </div>
        <div className="space-y-3">
          {users.map((user) => {
            const roleDetails = rolesInfo[user.role] || { color: '#64748b', pages: 'Dashboard' };
            return (
              <div key={user.id} className="flex items-center justify-between p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl hover:bg-slate-100 dark:hover:bg-slate-700 transition-colors">
                <div className="flex items-center gap-3">
                  <div className="w-3 h-3 rounded-full" style={{ backgroundColor: roleDetails.color }} />
                  <div>
                    <p className="text-[12px] font-black text-slate-900 dark:text-white uppercase">{user.name}</p>
                    <p className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{user.email} · {roleDetails.pages}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  {editingUserId === user.id ? (
                    <div className="flex items-center gap-2">
                      <select 
                        value={selectedRole}
                        onChange={(e) => setSelectedRole(e.target.value)}
                        className="border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white rounded-lg px-2.5 py-1.5 text-xs font-semibold focus:border-emerald-600 outline-none"
                      >
                        <option value="Super Admin">Super Admin</option>
                        <option value="Main Admin">Main Admin</option>
                        <option value="Delivery Manager">Delivery Manager</option>
                        <option value="Inventory Staff">Inventory Staff</option>
                      </select>
                      <button 
                        onClick={() => handleUpdateRole(user.id, selectedRole)}
                        className="px-3 py-1.5 bg-[#0a4a34] text-white text-[10px] font-black uppercase tracking-widest rounded-lg hover:bg-emerald-950 transition-colors"
                      >
                        Save
                      </button>
                      <button 
                        onClick={() => setEditingUserId(null)}
                        className="px-3 py-1.5 bg-slate-200 text-slate-700 text-[10px] font-black uppercase tracking-widest rounded-lg hover:bg-slate-300 transition-colors"
                      >
                        Cancel
                      </button>
                    </div>
                  ) : (
                    <>
                      <span className="text-[9px] font-black text-slate-500 uppercase">{user.role}</span>
                      <button 
                        onClick={() => {
                          setEditingUserId(user.id);
                          setSelectedRole(user.role);
                        }}
                        className="p-1.5 text-slate-350 hover:text-[#0a4a34] dark:hover:text-emerald-400 transition-colors"
                      >
                        <Edit3 className="w-3.5 h-3.5" />
                      </button>
                    </>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </Card>

      <Card>
        <CardHeader title="Page Access Matrix" desc="Control module-level visibility per role (Visual Guide)" icon={ShieldCheck} color="#6366f1" />
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="border-b border-slate-50 dark:border-slate-800">
                <th className="pb-3 text-[9px] font-black text-slate-400 uppercase tracking-widest">Module</th>
                {Object.keys(rolesInfo).map(rName => <th key={rName} className="pb-3 text-[9px] font-black text-slate-400 uppercase tracking-widest text-center px-3">{rName.split(' ')[0]}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50 dark:divide-slate-800">
              {permissions.map(pg => (
                <tr key={pg} className="hover:bg-slate-50/50 dark:hover:bg-slate-800/30">
                  <td className="py-3 text-[11px] font-bold text-slate-700 dark:text-slate-300">{pg}</td>
                  {Object.entries(rolesInfo).map(([rName, rDetails], i) => (
                    <td key={i} className="py-3 text-center px-3">
                      <Toggle value={rDetails.pages.includes('All Pages') || rDetails.pages.includes(pg)} onChange={() => {}} color={rDetails.color} />
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
//  SECTION: GST SETTINGS
// ═══════════════════════════════════════════════════════════════
const GSTSettings = () => {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    gst_enabled: true,
    default_gst_rate: 5,
    hsn_sac_mandatory: true,
    inclusive_pricing: false,
    composite_scheme: false,
  });

  const fetchSettings = async () => {
    try {
      const res = await fetch('http://localhost:5055/api/settings/tax', {
        headers: { Authorization: `Bearer ${localStorage.getItem('admin_token')}` }
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.id) {
          setForm({
            gst_enabled: data.gst_enabled ?? true,
            default_gst_rate: Number(data.default_gst_rate || 5),
            hsn_sac_mandatory: data.hsn_sac_mandatory ?? true,
            inclusive_pricing: data.inclusive_pricing ?? false,
            composite_scheme: data.composite_scheme ?? false,
          });
        }
      }
    } catch (_) {}
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      await fetch('http://localhost:5055/api/settings/tax', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('admin_token')}` },
        body: JSON.stringify(form)
      });
    } catch (_) {}
    setTimeout(() => setSaving(false), 1200);
  };

  const toggle = (k) => setForm(f => ({ ...f, [k]: !f[k] }));
  const setVal = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <div className="space-y-6 animate-in slide-in-from-right-4 duration-400">
      <SectionTitle title="GST & Taxation" desc="Configure tax rates, HSN codes, and pricing rules" />

      <Card>
        <CardHeader title="Tax Configuration" desc="General GST rules and enforcement" icon={Percent} color="#10b981" />
        <ToggleRow label="Enable GST" desc="Calculate and apply GST on invoices" value={form.gst_enabled} onChange={() => toggle('gst_enabled')} />
        <ToggleRow label="Mandatory HSN/SAC" desc="Require HSN/SAC codes for all products" value={form.hsn_sac_mandatory} onChange={() => toggle('hsn_sac_mandatory')} />
        <ToggleRow label="Inclusive Pricing" desc="Product prices include GST by default" value={form.inclusive_pricing} onChange={() => toggle('inclusive_pricing')} />
        <ToggleRow label="Composite Scheme" desc="Enable if registered under GST composition scheme" value={form.composite_scheme} onChange={() => toggle('composite_scheme')} />
        
        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 mt-4">
          <div><Label>Default GST Rate (%)</Label><Input type="number" value={form.default_gst_rate} onChange={setVal('default_gst_rate')} /></div>
        </div>
        <SaveBar onSave={save} saving={saving} />
      </Card>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
//  SECTION: INVENTORY SETTINGS
// ═══════════════════════════════════════════════════════════════
const InventorySettings = () => {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    low_stock_alert: true,
    auto_deduct: true,
    damaged_stock_tracking: false,
    threshold_vegetables: 10,
    threshold_fruits: 10,
    threshold_dairy: 10,
    threshold_grains: 10,
    threshold_herbs: 10,
    threshold_organic: 10,
  });

  const fetchSettings = async () => {
    try {
      const res = await fetch('http://localhost:5055/api/settings/inventory', {
        headers: { Authorization: `Bearer ${localStorage.getItem('admin_token')}` }
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.id) {
          setForm({
            low_stock_alert: data.low_stock_alert,
            auto_deduct: data.auto_deduct,
            damaged_stock_tracking: data.damaged_stock_tracking,
            threshold_vegetables: Number(data.threshold_vegetables),
            threshold_fruits: Number(data.threshold_fruits),
            threshold_dairy: Number(data.threshold_dairy),
            threshold_grains: Number(data.threshold_grains),
            threshold_herbs: Number(data.threshold_herbs),
            threshold_organic: Number(data.threshold_organic),
          });
        }
      }
    } catch (_) {}
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      await fetch('http://localhost:5055/api/settings/inventory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('admin_token')}` },
        body: JSON.stringify(form)
      });
    } catch (_) {}
    setTimeout(() => setSaving(false), 1200);
  };

  const toggle = (k) => setForm(f => ({ ...f, [k]: !f[k] }));
  const setVal = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <div className="space-y-6 animate-in slide-in-from-right-4 duration-400">
      <SectionTitle title="Inventory Settings" desc="Configure stock rules, alerts, and thresholds" />

      <Card>
        <CardHeader title="Stock Automation" desc="Rules for automatic stock management" icon={Package} color="#8b5cf6" />
        <ToggleRow label="Low Stock Alerts" desc="Notify when stock falls below threshold" value={form.low_stock_alert} onChange={() => toggle('low_stock_alert')} />
        <ToggleRow label="Auto Deduct on Delivery" desc="Reduce stock automatically when order delivered" value={form.auto_deduct} onChange={() => toggle('auto_deduct')} />
        <ToggleRow label="Damaged Stock Tracking" desc="Log and track damaged/expired items" value={form.damaged_stock_tracking} onChange={() => toggle('damaged_stock_tracking')} />
        <SaveBar onSave={save} saving={saving} />
      </Card>

      <Card>
        <CardHeader title="Stock Thresholds" desc="Set minimum stock levels per category" icon={AlertTriangle} color="#f59e0b" />
        <div className="grid grid-cols-2 gap-4">
          <div><Label>Vegetables Min Qty</Label><Input type="number" value={form.threshold_vegetables} onChange={setVal('threshold_vegetables')} /></div>
          <div><Label>Fruits Min Qty</Label><Input type="number" value={form.threshold_fruits} onChange={setVal('threshold_fruits')} /></div>
          <div><Label>Dairy Min Qty</Label><Input type="number" value={form.threshold_dairy} onChange={setVal('threshold_dairy')} /></div>
          <div><Label>Grains Min Qty</Label><Input type="number" value={form.threshold_grains} onChange={setVal('threshold_grains')} /></div>
          <div><Label>Herbs Min Qty</Label><Input type="number" value={form.threshold_herbs} onChange={setVal('threshold_herbs')} /></div>
          <div><Label>Organic Min Qty</Label><Input type="number" value={form.threshold_organic} onChange={setVal('threshold_organic')} /></div>
        </div>
        <SaveBar onSave={save} saving={saving} />
      </Card>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
//  SECTION: ORDER RULES
// ═══════════════════════════════════════════════════════════════
const OrderRules = () => {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    cancel_after_pack: false,
    partial_delivery: true,
    moq_enforced: true,
    lock_packed: true,
    min_order_amount: 100,
    max_order_amount: 50000,
    default_moq: 1,
    cancellation_window: 2,
  });

  const fetchSettings = async () => {
    try {
      const res = await fetch('http://localhost:5055/api/settings/orders', {
        headers: { Authorization: `Bearer ${localStorage.getItem('admin_token')}` }
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.id) {
          setForm({
            cancel_after_pack: data.cancel_after_pack,
            partial_delivery: data.partial_delivery,
            moq_enforced: data.moq_enforced,
            lock_packed: data.lock_packed,
            min_order_amount: Number(data.min_order_amount),
            max_order_amount: Number(data.max_order_amount),
            default_moq: Number(data.default_moq),
            cancellation_window: Number(data.cancellation_window),
          });
        }
      }
    } catch (_) {}
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      await fetch('http://localhost:5055/api/settings/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('admin_token')}` },
        body: JSON.stringify(form)
      });
    } catch (_) {}
    setTimeout(() => setSaving(false), 1200);
  };

  const toggle = (k) => setForm(f => ({ ...f, [k]: !f[k] }));
  const setVal = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <div className="space-y-6 animate-in slide-in-from-right-4 duration-400">
      <SectionTitle title="Order Rules" desc="Configure cancellation, MOQ, and workflow rules" />

      <Card>
        <CardHeader title="Order Workflow (Visual Steps)" icon={ShoppingCart} color="#ef4444" />
        <div className="flex items-center gap-2 flex-wrap mb-6">
          {['Pending', 'Approved', 'Packed', 'Dispatched', 'Delivered'].map((step, i, arr) => (
            <React.Fragment key={step}>
              <span className="px-3 py-1.5 bg-slate-50 dark:bg-slate-800 text-slate-700 dark:text-slate-300 rounded-xl text-[10px] font-black uppercase tracking-widest">{step}</span>
              {i < arr.length - 1 && <ChevronRight className="w-3.5 h-3.5 text-slate-300" />}
            </React.Fragment>
          ))}
        </div>
        <ToggleRow label="Allow Cancel After Packing" desc="Customer can cancel even after order is packed" value={form.cancel_after_pack} onChange={() => toggle('cancel_after_pack')} />
        <ToggleRow label="Partial Delivery" desc="Allow delivering only part of an order" value={form.partial_delivery} onChange={() => toggle('partial_delivery')} />
        <ToggleRow label="Enforce MOQ" desc="Block orders below minimum order quantity" value={form.moq_enforced} onChange={() => toggle('moq_enforced')} />
        <ToggleRow label="Lock Packed Orders" desc="Prevent editing after packing stage" value={form.lock_packed} onChange={() => toggle('lock_packed')} />
        <SaveBar onSave={save} saving={saving} />
      </Card>

      <Card>
        <CardHeader title="Order Limits" desc="Quantity and amount rules" icon={Hash} color="#f97316" />
        <div className="grid grid-cols-2 gap-5">
          <div><Label>Minimum Order Amount (₹)</Label><Input type="number" value={form.min_order_amount} onChange={setVal('min_order_amount')} /></div>
          <div><Label>Maximum Order Amount (₹)</Label><Input type="number" value={form.max_order_amount} onChange={setVal('max_order_amount')} /></div>
          <div><Label>Default MOQ (units)</Label><Input type="number" value={form.default_moq} onChange={setVal('default_moq')} /></div>
          <div><Label>Cancellation Window (hours)</Label><Input type="number" value={form.cancellation_window} onChange={setVal('cancellation_window')} /></div>
        </div>
        <SaveBar onSave={save} saving={saving} />
      </Card>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
//  SECTION: PAYMENT SETTINGS
// ═══════════════════════════════════════════════════════════════
const PaymentSettings = () => {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    cod_enabled: true,
    credit_enabled: true,
    upi_enabled: true,
    card_enabled: false,
    upi_id: 'freshguru@upi',
    account_holder: 'Fresh Guru Wholesale',
    bank_name: 'HDFC Bank',
    account_number: '',
    ifsc_code: ''
  });

  const fetchSettings = async () => {
    try {
      const res = await fetch('http://localhost:5055/api/settings/payments', {
        headers: { Authorization: `Bearer ${localStorage.getItem('admin_token')}` }
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.id) {
          setForm({
            cod_enabled: data.cod_enabled,
            credit_enabled: data.credit_enabled,
            upi_enabled: data.upi_enabled,
            card_enabled: data.card_enabled,
            upi_id: data.upi_id || '',
            account_holder: data.account_holder || '',
            bank_name: data.bank_name || '',
            account_number: data.account_number || '',
            ifsc_code: data.ifsc_code || ''
          });
        }
      }
    } catch (_) {}
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      await fetch('http://localhost:5055/api/settings/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('admin_token')}` },
        body: JSON.stringify(form)
      });
    } catch (_) {}
    setTimeout(() => setSaving(false), 1200);
  };

  const toggle = (k) => setForm(f => ({ ...f, [k]: !f[k] }));
  const setVal = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <div className="space-y-6 animate-in slide-in-from-right-4 duration-400">
      <SectionTitle title="Payment Settings" desc="Configure payment methods and billing" />

      <Card>
        <CardHeader title="Payment Methods" desc="Enable or disable payment channels" icon={CreditCard} color="#f97316" />
        <ToggleRow label="Cash on Delivery (COD)" desc="Accept payment at delivery time" value={form.cod_enabled} onChange={() => toggle('cod_enabled')} />
        <ToggleRow label="Credit Billing" desc="Allow customers to buy on credit" value={form.credit_enabled} onChange={() => toggle('credit_enabled')} />
        <ToggleRow label="UPI / QR Code" desc="Accept UPI payments via QR" value={form.upi_enabled} onChange={() => toggle('upi_enabled')} />
        <ToggleRow label="Card Payments" desc="Accept debit/credit card payments" value={form.card_enabled} onChange={() => toggle('card_enabled')} />
        <SaveBar onSave={save} saving={saving} />
      </Card>

      <Card>
        <CardHeader title="UPI & Bank Details" desc="Configure payment collection details" icon={QrCode} color="#6366f1" />
        <div className="space-y-5">
          <div><Label>UPI ID</Label><Input icon={QrCode} placeholder="yourname@upi" value={form.upi_id} onChange={setVal('upi_id')} /></div>
          <div><Label>Account Holder Name</Label><Input icon={Users2} placeholder="Business Name" value={form.account_holder} onChange={setVal('account_holder')} /></div>
          <div className="grid grid-cols-2 gap-4">
            <div><Label>Account Number</Label><Input type="text" placeholder="XXXX XXXX XXXX" value={form.account_number} onChange={setVal('account_number')} /></div>
            <div><Label>IFSC Code</Label><Input placeholder="SBIN0001234" value={form.ifsc_code} onChange={setVal('ifsc_code')} /></div>
          </div>
          <div><Label>Bank Name</Label><Input icon={Banknote} placeholder="State Bank of India" value={form.bank_name} onChange={setVal('bank_name')} /></div>
        </div>
        <SaveBar onSave={save} saving={saving} />
      </Card>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
//  SECTION: LOYALTY & CREDIT
// ═══════════════════════════════════════════════════════════════
const LoyaltyCredit = () => {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    loyalty_enabled: true,
    auto_apply: false,
    overdue_alert: true,
    reward_percent: 5,
    point_value: 1,
    min_redemption: 100,
    max_redeem_per_order: 500,
    credit_limit: 10000,
    credit_period: 30,
    late_fee_percent: 2,
    overdue_alert_days: 3
  });

  const fetchSettings = async () => {
    try {
      const res = await fetch('http://localhost:5055/api/settings/loyalty', {
        headers: { Authorization: `Bearer ${localStorage.getItem('admin_token')}` }
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.id) {
          setForm({
            loyalty_enabled: data.loyalty_enabled,
            auto_apply: data.auto_apply,
            overdue_alert: data.overdue_alert,
            reward_percent: Number(data.reward_percent),
            point_value: Number(data.point_value),
            min_redemption: Number(data.min_redemption),
            max_redeem_per_order: Number(data.max_redeem_per_order),
            credit_limit: Number(data.credit_limit),
            credit_period: Number(data.credit_period),
            late_fee_percent: Number(data.late_fee_percent),
            overdue_alert_days: Number(data.overdue_alert_days)
          });
        }
      }
    } catch (_) {}
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      await fetch('http://localhost:5055/api/settings/loyalty', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('admin_token')}` },
        body: JSON.stringify(form)
      });
    } catch (_) {}
    setTimeout(() => setSaving(false), 1200);
  };

  const toggle = (k) => setForm(f => ({ ...f, [k]: !f[k] }));
  const setVal = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <div className="space-y-6 animate-in slide-in-from-right-4 duration-400">
      <SectionTitle title="Loyalty & Credit" desc="Reward your customers and manage credit limits" />

      <div className="bg-gradient-to-br from-pink-50 to-rose-100 dark:from-pink-900/20 dark:to-rose-900/10 border border-pink-100 dark:border-pink-800/30 rounded-3xl p-6">
        <div className="flex items-center gap-3 mb-3">
          <Star className="w-5 h-5 text-pink-500" />
          <p className="text-[11px] font-black text-pink-800 dark:text-pink-300 uppercase tracking-widest">Example: ₹5000 purchase → 5% reward → 250 loyalty points</p>
        </div>
        <p className="text-[10px] font-bold text-pink-600 dark:text-pink-400">Points can be redeemed on next purchases at checkout.</p>
      </div>

        <Card>
          <CardHeader title="Loyalty Program" desc="Points and reward configuration" icon={Gift} color="#ec4899" />
          <ToggleRow label="Loyalty Points Active" desc="Enable earning and spending points" value={form.loyalty_enabled} onChange={() => toggle('loyalty_enabled')} />
          <ToggleRow label="Auto Apply Points" desc="Automatically redeem points at checkout" value={form.auto_apply} onChange={() => toggle('auto_apply')} />
          
          <div className="mt-6 border-t border-slate-100 dark:border-slate-800 pt-4">
            <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-4">Reward Settings</h4>
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Reward % Per Purchase</Label><Input type="number" value={form.reward_percent} onChange={setVal('reward_percent')} /></div>
              <div><Label>Point Value (₹ per point)</Label><Input type="number" value={form.point_value} onChange={setVal('point_value')} /></div>
            </div>
          </div>

          <div className="mt-6 border-t border-slate-100 dark:border-slate-800 pt-4">
            <h4 className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mb-4">Redemption Limits</h4>
            <div className="grid grid-cols-2 gap-4">
              <div><Label>Min Redemption (points)</Label><Input type="number" value={form.min_redemption} onChange={setVal('min_redemption')} /></div>
              <div><Label>Max Redeem Per Order</Label><Input type="number" value={form.max_redeem_per_order} onChange={setVal('max_redeem_per_order')} /></div>
            </div>
          </div>
          <SaveBar onSave={save} saving={saving} />
        </Card>

      <Card>
        <CardHeader title="Credit Settings" desc="Customer credit limit and overdue rules" icon={Wallet} color="#f59e0b" />
        <ToggleRow label="Overdue Payment Alerts" desc="Alert when customer credit is past due" value={form.overdue_alert} onChange={() => toggle('overdue_alert')} />
        <div className="grid grid-cols-2 gap-4 mt-4">
          <div><Label>Default Credit Limit (₹)</Label><Input type="number" value={form.credit_limit} onChange={setVal('credit_limit')} /></div>
          <div><Label>Credit Period (days)</Label><Input type="number" value={form.credit_period} onChange={setVal('credit_period')} /></div>
          <div><Label>Late Fee (%)</Label><Input type="number" value={form.late_fee_percent} onChange={setVal('late_fee_percent')} /></div>
          <div><Label>Overdue Alert (days before)</Label><Input type="number" value={form.overdue_alert_days} onChange={setVal('overdue_alert_days')} /></div>
        </div>
        <SaveBar onSave={save} saving={saving} />
      </Card>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
//  SECTION: NOTIFICATION SETTINGS
// ═══════════════════════════════════════════════════════════════
const NotificationSettings = () => {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    whatsapp_enabled: true,
    sms_enabled: false,
    email_enabled: true,
    push_enabled: true,
    order_alert: true,
    delivery_alert: true,
    payment_reminder: true,
    low_stock_alert: true,
    whatsapp_token: '',
    twilio_sid: '',
    firebase_key: '',
    smtp_email: ''
  });

  const fetchSettings = async () => {
    try {
      const res = await fetch('http://localhost:5055/api/settings/notifications', {
        headers: { Authorization: `Bearer ${localStorage.getItem('admin_token')}` }
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.id) {
          setForm({
            whatsapp_enabled: data.whatsapp_enabled,
            sms_enabled: data.sms_enabled,
            email_enabled: data.email_enabled,
            push_enabled: data.push_enabled,
            order_alert: data.order_alert,
            delivery_alert: data.delivery_alert,
            payment_reminder: data.payment_reminder,
            low_stock_alert: data.low_stock_alert,
            whatsapp_token: data.whatsapp_token || '',
            twilio_sid: data.twilio_sid || '',
            firebase_key: data.firebase_key || '',
            smtp_email: data.smtp_email || ''
          });
        }
      }
    } catch (_) {}
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      await fetch('http://localhost:5055/api/settings/notifications', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('admin_token')}` },
        body: JSON.stringify(form)
      });
    } catch (_) {}
    setTimeout(() => setSaving(false), 1200);
  };

  const toggle = (k) => setForm(f => ({ ...f, [k]: !f[k] }));
  const setVal = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  return (
    <div className="space-y-6 animate-in slide-in-from-right-4 duration-400">
      <SectionTitle title="Notification Settings" desc="Configure alerts across all communication channels" />

      <Card>
        <CardHeader title="Communication Channels" desc="Enable notification delivery methods" icon={Bell} color="#14b8a6" />
        <ToggleRow label="WhatsApp Notifications" desc="Send alerts via WhatsApp Business API" value={form.whatsapp_enabled} onChange={() => toggle('whatsapp_enabled')} />
        <ToggleRow label="SMS Alerts" desc="Send SMS via Twilio or MSG91" value={form.sms_enabled} onChange={() => toggle('sms_enabled')} />
        <ToggleRow label="Email Notifications" desc="Send alerts via SMTP/SendGrid" value={form.email_enabled} onChange={() => toggle('email_enabled')} />
        <ToggleRow label="Push Notifications" desc="In-app push via Firebase FCM" value={form.push_enabled} onChange={() => toggle('push_enabled')} />
        <SaveBar onSave={save} saving={saving} />
      </Card>

      <Card>
        <CardHeader title="Alert Types" desc="Choose what events trigger notifications" icon={BellRing} color="#6366f1" />
        <ToggleRow label="New Order Alerts" desc="Notify on every new order placed" value={form.order_alert} onChange={() => toggle('order_alert')} />
        <ToggleRow label="Delivery Status Updates" desc="Alert on dispatch and delivery events" value={form.delivery_alert} onChange={() => toggle('delivery_alert')} />
        <ToggleRow label="Payment Reminders" desc="Alert customer for unpaid invoices" value={form.payment_reminder} onChange={() => toggle('payment_reminder')} />
        <ToggleRow label="Low Stock Alerts" desc="Alert admin when stock falls below threshold" value={form.low_stock_alert} onChange={() => toggle('low_stock_alert')} />
        <SaveBar onSave={save} saving={saving} />
      </Card>

      <Card>
        <CardHeader title="API Configuration" desc="Connect notification service providers" icon={Zap} color="#f59e0b" />
        <div className="space-y-4">
          <div><Label>WhatsApp API Token</Label><Input type="password" placeholder="••••••••••••••" value={form.whatsapp_token} onChange={setVal('whatsapp_token')} /></div>
          <div><Label>Twilio API SID</Label><Input placeholder="ACxxxxxxxx" value={form.twilio_sid} onChange={setVal('twilio_sid')} /></div>
          <div><Label>Firebase Server Key</Label><Input type="password" placeholder="••••••••••••••" value={form.firebase_key} onChange={setVal('firebase_key')} /></div>
          <div><Label>SMTP Email (From)</Label><Input type="email" placeholder="noreply@freshguru.in" value={form.smtp_email} onChange={setVal('smtp_email')} /></div>
        </div>
        <SaveBar onSave={save} saving={saving} />
      </Card>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
//  SECTION: TAX & GST SETTINGS
// ═══════════════════════════════════════════════════════════════
const TaxGST = () => {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    gst_enabled: true,
    inclusive_pricing: false,
    cgst_split: true,
    igst_enabled: false,
    default_tax_rate: 5,
    default_hsn: '0702'
  });

  const fetchSettings = async () => {
    try {
      const res = await fetch('http://localhost:5055/api/settings/tax', {
        headers: { Authorization: `Bearer ${localStorage.getItem('admin_token')}` }
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.id) {
          setForm({
            gst_enabled: data.gst_enabled,
            inclusive_pricing: data.inclusive_pricing,
            cgst_split: data.cgst_split,
            igst_enabled: data.igst_enabled,
            default_tax_rate: Number(data.default_tax_rate),
            default_hsn: data.default_hsn || '0702'
          });
        }
      }
    } catch (_) {}
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      await fetch('http://localhost:5055/api/settings/tax', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('admin_token')}` },
        body: JSON.stringify(form)
      });
    } catch (_) {}
    setTimeout(() => setSaving(false), 1200);
  };

  const toggle = (k) => setForm(f => ({ ...f, [k]: !f[k] }));
  const setVal = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const slabs = [
    { rate: '0%', desc: 'Exempted Essentials', skus: 142, color: '#10b981' },
    { rate: '5%', desc: 'Basic Grocery', skus: 482, color: '#6366f1' },
    { rate: '12%', desc: 'Processed Food', skus: 124, color: '#f59e0b' },
    { rate: '18%', desc: 'Industrial Items', skus: 45, color: '#ef4444' },
  ];

  return (
    <div className="space-y-6 animate-in slide-in-from-right-4 duration-400">
      <SectionTitle title="Tax & GST Settings" desc="Configure Indian GST compliance and tax slabs" />

      <Card>
        <CardHeader title="GST Configuration" desc="Core tax settings" icon={Percent} color="#84cc16" />
        <ToggleRow label="GST Enabled" desc="Enable GST calculation on all orders" value={form.gst_enabled} onChange={() => toggle('gst_enabled')} />
        <ToggleRow label="Inclusive Pricing" desc="Prices shown include GST (MRP-style)" value={form.inclusive_pricing} onChange={() => toggle('inclusive_pricing')} />
        <ToggleRow label="CGST / SGST Split" desc="Show tax as CGST 9% + SGST 9% on invoice" value={form.cgst_split} onChange={() => toggle('cgst_split')} />
        <ToggleRow label="IGST (Inter-state)" desc="Apply IGST for cross-state orders" value={form.igst_enabled} onChange={() => toggle('igst_enabled')} />
        <div className="grid grid-cols-2 gap-4 mt-4">
          <div><Label>Default Tax Rate (%)</Label><Input type="number" value={form.default_tax_rate} onChange={setVal('default_tax_rate')} /></div>
          <div><Label>HSN Code (Default)</Label><Input value={form.default_hsn} onChange={setVal('default_hsn')} /></div>
        </div>
        <SaveBar onSave={save} saving={saving} />
      </Card>

      <Card>
        <CardHeader title="Tax Slabs" desc="Active GST rates by category" icon={Layers} color="#6366f1" />
        <div className="grid grid-cols-2 gap-4">
          {slabs.map((s, i) => (
            <div key={i} className="flex items-center gap-4 p-4 bg-slate-50 dark:bg-slate-800 rounded-2xl">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ backgroundColor: s.color + '15' }}>
                <Percent className="w-4 h-4" style={{ color: s.color }} />
              </div>
              <div className="flex-1">
                <div className="flex items-center justify-between">
                  <p className="text-[12px] font-black text-slate-900 dark:text-white">GST {s.rate}</p>
                  <p className="text-[9px] font-black" style={{ color: s.color }}>{s.skus} SKUs</p>
                </div>
                <p className="text-[9px] font-bold text-slate-400 uppercase">{s.desc}</p>
              </div>
            </div>
          ))}
        </div>
        <button className="mt-4 flex items-center gap-2 text-[10px] font-black text-emerald-600 uppercase tracking-widest hover:text-emerald-800 transition-colors">
          <Plus className="w-3.5 h-3.5" /> Add Custom Tax Slab
        </button>
      </Card>
    </div>
  );
};

// ═══════════════════════════════════════════════════════════════
//  SECTION: SECURITY SETTINGS
// ═══════════════════════════════════════════════════════════════
const SecuritySettings = () => {
  const [saving, setSaving] = useState(false);
  const [form, setForm] = useState({
    two_factor: false,
    session_timeout: true,
    login_history: true,
    device_tracking: false,
    session_timeout_mins: 60,
    min_password_length: 8,
    max_login_attempts: 5,
    lockout_duration_mins: 30
  });

  const fetchSettings = async () => {
    try {
      const res = await fetch('http://localhost:5055/api/settings/security', {
        headers: { Authorization: `Bearer ${localStorage.getItem('admin_token')}` }
      });
      if (res.ok) {
        const data = await res.json();
        if (data && data.id) {
          setForm({
            two_factor: data.two_factor,
            session_timeout: data.session_timeout,
            login_history: data.login_history,
            device_tracking: data.device_tracking,
            session_timeout_mins: Number(data.session_timeout_mins),
            min_password_length: Number(data.min_password_length),
            max_login_attempts: Number(data.max_login_attempts),
            lockout_duration_mins: Number(data.lockout_duration_mins)
          });
        }
      }
    } catch (_) {}
  };

  useEffect(() => {
    fetchSettings();
  }, []);

  const save = async () => {
    setSaving(true);
    try {
      await fetch('http://localhost:5055/api/settings/security', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${localStorage.getItem('admin_token')}` },
        body: JSON.stringify(form)
      });
    } catch (_) {}
    setTimeout(() => setSaving(false), 1200);
  };

  const toggle = (k) => setForm(f => ({ ...f, [k]: !f[k] }));
  const setVal = (k) => (e) => setForm(f => ({ ...f, [k]: e.target.value }));

  const [logins, setLogins] = useState([
    { id: 1, device: 'Chrome / Windows', location: 'Bangalore, IN', time: '25 May 2026, 2:45 PM', status: 'Active' },
    { id: 2, device: 'Safari / iPhone', location: 'Bangalore, IN', time: '24 May 2026, 9:10 AM', status: 'Closed' },
    { id: 3, device: 'Chrome / MacOS', location: 'Mumbai, IN', time: '22 May 2026, 6:30 PM', status: 'Closed' },
  ]);

  const removeLogin = (id) => {
    setLogins(logins.filter(l => l.id !== id));
  };

  return (
    <div className="space-y-6 animate-in slide-in-from-right-4 duration-400">
      <SectionTitle title="Security Settings" desc="Manage access control, sessions and login policies" />

      <Card>
        <CardHeader title="Security Policies" desc="Password and authentication rules" icon={Shield} color="#64748b" />
        <ToggleRow label="Two-Factor Authentication" desc="Require OTP on every login" value={form.two_factor} onChange={() => toggle('two_factor')} />
        <ToggleRow label="Session Timeout" desc="Auto-logout after inactivity" value={form.session_timeout} onChange={() => toggle('session_timeout')} />
        <ToggleRow label="Login History" desc="Track all login events" value={form.login_history} onChange={() => toggle('login_history')} />
        <ToggleRow label="Device Tracking" desc="Remember and verify trusted devices" value={form.device_tracking} onChange={() => toggle('device_tracking')} />
        <div className="grid grid-cols-2 gap-4 mt-4">
          <div><Label>Session Timeout (minutes)</Label><Input type="number" value={form.session_timeout_mins} onChange={setVal('session_timeout_mins')} /></div>
          <div><Label>Min Password Length</Label><Input type="number" value={form.min_password_length} onChange={setVal('min_password_length')} /></div>
          <div><Label>Max Login Attempts</Label><Input type="number" value={form.max_login_attempts} onChange={setVal('max_login_attempts')} /></div>
          <div><Label>Lockout Duration (min)</Label><Input type="number" value={form.lockout_duration_mins} onChange={setVal('lockout_duration_mins')} /></div>
        </div>
        <SaveBar onSave={save} saving={saving} />
      </Card>

      <Card>
        <CardHeader title="Active Sessions" desc="Recent login history and device tracking" icon={Monitor} color="#6366f1" />
        <div className="divide-y divide-slate-50 dark:divide-slate-800">
          {logins.map((l, i) => (
            <div key={i} className="flex items-center justify-between py-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 bg-slate-50 dark:bg-slate-800 rounded-xl flex items-center justify-center">
                  <Monitor className="w-4 h-4 text-slate-400" />
                </div>
                <div>
                  <p className="text-[11px] font-black text-slate-800 dark:text-white">{l.device}</p>
                  <p className="text-[9px] font-bold text-slate-400 uppercase">{l.location} · {l.time}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span className={`px-2 py-1 text-[9px] font-black uppercase rounded-lg ${l.status === 'Active' ? 'bg-emerald-50 text-emerald-600' : 'bg-slate-50 text-slate-400'}`}>{l.status}</span>
                {l.status === 'Active' && <button onClick={() => removeLogin(l.id)} className="p-1.5 text-slate-300 hover:text-red-500 transition-colors"><X className="w-3.5 h-3.5" /></button>}
              </div>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
};


const GeneralSettings = () => (
  <div className="space-y-12">
    <div>
      <h2 className="text-xl font-black text-slate-800 dark:text-white mb-4 uppercase tracking-tight">General Settings</h2>
      <BusinessProfile />
    </div>

    <div>
      <h2 className="text-xl font-black text-slate-800 dark:text-white mb-4 uppercase tracking-tight">Loyalty & Credit</h2>
      <LoyaltyCredit />
    </div>
  </div>
);

// ═══════════════════════════════════════════════════════════════
//  MAIN SETTINGS COMPONENT
// ═══════════════════════════════════════════════════════════════
const Settings = () => {
  const [searchParams] = useSearchParams();
  const [activeSection, setActiveSection] = useState(searchParams.get('tab') || 'general');

  useEffect(() => {
    const tab = searchParams.get('tab');
    if (tab) setActiveSection(tab);
  }, [searchParams]);

  const SECTIONS = {
    general: <GeneralSettings />,
    invoice: <InvoiceCustomization nested={true} />,
    backup: <Backup />,
    roles: <RolesPermissions />,
    inventory: <InventorySettings />,
    orders: <OrderRules />,
    payments: <PaymentSettings />,
    notifications: <NotificationSettings />,
    security: <SecuritySettings />,
  };

  const activeNav = NAV.find(n => n.id === activeSection);

  return (
    <div className="max-w-[1400px] mx-auto animate-in fade-in duration-500 pb-10">
      {/* Page Header */}
      <div className="flex items-center gap-4 mb-8 pb-6 border-b border-slate-100 dark:border-slate-800">
        <div
          className="w-12 h-12 rounded-2xl flex items-center justify-center shadow-lg"
          style={{ backgroundColor: (activeNav?.color || '#0a4a34') + '20' }}
        >
          {activeNav ? (
            <activeNav.icon className="w-6 h-6" style={{ color: activeNav.color }} />
          ) : (
            <SettingsIcon className="w-6 h-6 text-emerald-700" />
          )}
        </div>
        <div>
          <h2 className="text-3xl font-black text-slate-900 dark:text-white uppercase tracking-tighter">
            {activeNav?.label || 'Settings'}
          </h2>
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-widest mt-0.5">
            System Configuration · Fresh Guru ERP
          </p>
        </div>
      </div>

      {/* Active Section Content */}
      <div className="animate-in fade-in duration-300">
        {SECTIONS[activeSection]}
      </div>
    </div>
  );
};

export default Settings;
