import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Layout from './components/Layout';
import Dashboard from './pages/Dashboard';
import Partners from './pages/Partners';
import PartnerDetails from './pages/PartnerDetails';
import Inventory from './pages/Inventory';
import Orders from './pages/Orders';
import OrderDetails from './pages/OrderDetails';
import CODSettlements from './pages/CODSettlements';
import Delivery from './pages/Delivery';
import DriverDetails from './pages/DriverDetails';
import Expenses from './pages/Expenses';
import Reports from './pages/Reports';
import Backup from './pages/Backup';
import Banners from './pages/Banners';
import InvoiceCustomization from './pages/InvoiceCustomization';

import Logs from './pages/Logs';
import FarmInventory from './pages/FarmInventory';
import Settings from './pages/Settings';
import Login from './pages/Login';
import ResetPassword from './pages/ResetPassword';
import Invoice from './pages/Invoice';
import CreateInvoice from './pages/CreateInvoice';
import SupportChats from './pages/SupportChats';
import PublicInvoice from './pages/PublicInvoice';


import BusinessOverview from './pages/insights/BusinessOverview';
import SalesAnalytics from './pages/insights/SalesAnalytics';
import InventoryInsights from './pages/insights/InventoryInsights';
import CustomerInsights from './pages/insights/CustomerInsights';
import PaymentInsights from './pages/insights/PaymentInsights';
import DeliveryInsights from './pages/insights/DeliveryInsights';
import ProductPerformance from './pages/insights/ProductPerformance';
import FinancialInsights from './pages/insights/FinancialInsights';
import ForecastTrends from './pages/insights/ForecastTrends';
import ProtectedRoute from './components/ProtectedRoute';
import { UserProvider, useUser } from './context/UserContext';
const AppContent = () => {
  const { loading } = useUser();

  if (loading) {
    return null;
  }

  return (
    <Router future={{ v7_startTransition: true, v7_relativeSplatPath: true }}>
      <Routes>
        <Route path="/login" element={<Login />} />
        <Route path="/reset-password" element={<ResetPassword />} />
        <Route path="/public-invoice/:id" element={<PublicInvoice />} />

        {/* Protected Routes */}
        <Route element={<ProtectedRoute />}>
          <Route path="/invoice/:id" element={<Invoice />} />
          <Route path="/" element={<Layout />}>
            <Route index element={<Navigate to="/dashboard" replace />} />
            <Route path="dashboard" element={<Dashboard />} />
            <Route path="partners" element={<Partners />} />
            <Route path="partners/:id" element={<PartnerDetails />} />
            <Route path="inventory" element={<Inventory />} />
            <Route path="orders" element={<Orders />} />
            <Route path="orders/:id" element={<OrderDetails />} />
            <Route path="create-invoice" element={<CreateInvoice />} />
            <Route path="cod-settlements" element={<CODSettlements />} />
            <Route path="delivery" element={<Delivery />} />
            <Route path="delivery/:id" element={<DriverDetails />} />
            <Route path="expenses" element={<Expenses />} />
            <Route path="banners" element={<Banners />} />
            <Route path="reports" element={<Reports />} />
            <Route path="insights">
              <Route index element={<Navigate to="overview" replace />} />
              <Route path="overview" element={<BusinessOverview />} />
              <Route path="sales" element={<SalesAnalytics />} />
              <Route path="inventory" element={<InventoryInsights />} />
              <Route path="customers" element={<CustomerInsights />} />
              <Route path="payments" element={<PaymentInsights />} />
              <Route path="delivery" element={<DeliveryInsights />} />
              <Route path="products" element={<ProductPerformance />} />
              <Route path="financial" element={<FinancialInsights />} />
              <Route path="forecast" element={<ForecastTrends />} />
            </Route>

            <Route path="logs" element={<Logs />} />
            <Route path="farm-inventory" element={<FarmInventory />} />
            <Route path="settings" element={<Settings />} />
            <Route path="backup" element={<Backup />} />
            <Route path="invoice-customization" element={<InvoiceCustomization />} />
            <Route path="support" element={<SupportChats />} />
          </Route>
        </Route>

        {/* Catch all */}
        <Route path="*" element={<Navigate to="/dashboard" replace />} />
      </Routes>
    </Router>
  );
};

function App() {
  return (
    <UserProvider>
      <AppContent />
    </UserProvider>
  );
}

export default App;
