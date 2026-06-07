import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import Layout from './components/Layout';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import Guests from './pages/Guests';
import Rooms from './pages/Rooms';
import Reservations from './pages/Reservations';
import Housekeeping from './pages/Housekeeping';
import KitchenOrders from './pages/KitchenOrders';
import MaintenanceRequests from './pages/MaintenanceRequests';
import Users from './pages/Users';
import HotelLanding from './pages/HotelLanding';
import ClientDashboard from './pages/ClientDashboard';
import { authService } from './services/authService';

const HomeRedirect: React.FC = () => {
  const user = authService.getCurrentUser();
  if (!user) return <Navigate to="/hotel" replace />;

  switch (user.role) {
    case 'Administrator':
    case 'HotelManager':
      return (
        <ProtectedRoute allowedRoles={['Administrator', 'HotelManager']}>
          <Layout>
            <Dashboard />
          </Layout>
        </ProtectedRoute>
      );
    case 'Receptionist':
      return <Navigate to="/reservations" replace />;
    case 'Housekeeping':
      return <Navigate to="/housekeeping" replace />;
    case 'KitchenStaff':
    case 'RoomServiceStaff':
      return <Navigate to="/orders" replace />;
    case 'MaintenanceStaff':
      return <Navigate to="/maintenance" replace />;
    case 'Client':
      return <Navigate to="/client-portal" replace />;
    default:
      return <Navigate to="/hotel" replace />;
  }
};

const Unauthorized: React.FC = () => (
  <div className="min-h-screen flex items-center justify-center bg-slate-950 font-sans">
    <div className="glass-panel p-8 rounded-2xl border border-slate-850 text-center max-w-sm">
      <div className="text-3xl mb-3">⚠️</div>
      <h2 className="text-lg font-bold text-slate-200">Access Denied</h2>
      <p className="text-slate-400 text-xs mt-2">
        You do not possess the required security clearance to view this module.
      </p>
      <button 
        onClick={() => window.location.href = '/'}
        className="mt-6 px-4 py-2 bg-sky-500 hover:bg-sky-400 text-white rounded-lg text-xs font-semibold"
      >
        Return to Home
      </button>
    </div>
  </div>
);

const App: React.FC = () => {
  return (
    <BrowserRouter>
      <Routes>
        {/* Public Routes */}
        <Route path="/hotel" element={<HotelLanding />} />
        <Route path="/login" element={<Login />} />
        <Route path="/unauthorized" element={<Unauthorized />} />

        {/* Root Route redirects based on auth */}
        <Route
          path="/"
          element={<HomeRedirect />}
        />

        <Route
          path="/guests"
          element={
            <ProtectedRoute allowedRoles={['Administrator', 'HotelManager', 'Receptionist']}>
              <Layout>
                <Guests />
              </Layout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/rooms"
          element={
            <ProtectedRoute allowedRoles={['Administrator', 'HotelManager', 'Receptionist', 'Housekeeping', 'MaintenanceStaff']}>
              <Layout>
                <Rooms />
              </Layout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/reservations"
          element={
            <ProtectedRoute allowedRoles={['Administrator', 'HotelManager', 'Receptionist']}>
              <Layout>
                <Reservations />
              </Layout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/housekeeping"
          element={
            <ProtectedRoute allowedRoles={['Administrator', 'HotelManager', 'Housekeeping']}>
              <Layout>
                <Housekeeping />
              </Layout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/orders"
          element={
            <ProtectedRoute allowedRoles={['Administrator', 'HotelManager', 'KitchenStaff', 'RoomServiceStaff', 'Receptionist']}>
              <Layout>
                <KitchenOrders />
              </Layout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/maintenance"
          element={
            <ProtectedRoute allowedRoles={['Administrator', 'HotelManager', 'MaintenanceStaff', 'Receptionist']}>
              <Layout>
                <MaintenanceRequests />
              </Layout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/users"
          element={
            <ProtectedRoute allowedRoles={['Administrator', 'HotelManager']}>
              <Layout>
                <Users />
              </Layout>
            </ProtectedRoute>
          }
        />

        <Route
          path="/client-portal"
          element={
            <ProtectedRoute allowedRoles={['Client', 'Administrator', 'HotelManager']}>
              <ClientDashboard />
            </ProtectedRoute>
          }
        />

        {/* Fallback */}
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
};

export default App;
