import { BrowserRouter, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useEffect } from 'react';
import { AuthProvider } from './hooks/useAuth';
import { ToastProvider } from './hooks/useToast';
import Guard from './layouts/Guard';
import NasabahLayout from './layouts/NasabahLayout';
import AdminLayout from './layouts/AdminLayout';
import KasirLayout from './layouts/KasirLayout';
import Landing from './pages/Landing';
import Login from './pages/Login';
import NotFound from './pages/NotFound';
import Beranda from './pages/nasabah/Beranda';
import Setor from './pages/nasabah/Setor';
import SesiDetail from './pages/nasabah/SesiDetail';
import Riwayat from './pages/nasabah/Riwayat';
import Voucher from './pages/nasabah/Voucher';
import Badge from './pages/nasabah/Badge';
import Validasi from './pages/tenant/Validasi';
import Dashboard from './pages/admin/Dashboard';
import SesiList from './pages/admin/SesiList';
import AdminSesiDetail from './pages/admin/SesiDetail';
import Mesin from './pages/admin/Mesin';
import JenisSampah from './pages/admin/JenisSampah';
import TenantVoucher from './pages/admin/TenantVoucher';
import BadgeMerch from './pages/admin/BadgeMerch';
import Klaim from './pages/admin/Klaim';

function ScrollTop() {
  const { pathname } = useLocation();
  useEffect(() => { window.scrollTo(0, 0); }, [pathname]);
  return null;
}

function SetorRedirect() {
  const { search } = useLocation();
  return <Navigate to={`/app/setor${search}`} replace />;
}

export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <ToastProvider>
          <ScrollTop />
          <Routes>
            <Route path="/" element={<Landing />} />
            <Route path="/masuk" element={<Login />} />
            <Route path="/daftar" element={<Login />} />
            <Route path="/setor" element={<SetorRedirect />} />
            <Route path="/app" element={<Guard role="NASABAH"><NasabahLayout /></Guard>}>
              <Route index element={<Beranda />} />
              <Route path="setor" element={<Setor />} />
              <Route path="sesi/:id" element={<SesiDetail />} />
              <Route path="riwayat" element={<Riwayat />} />
              <Route path="voucher" element={<Voucher />} />
              <Route path="badge" element={<Badge />} />
            </Route>
            <Route path="/kasir" element={<Guard role="TENANT"><KasirLayout /></Guard>}>
              <Route index element={<Validasi />} />
            </Route>
            <Route path="/admin" element={<Guard role="ADMIN"><AdminLayout /></Guard>}>
              <Route index element={<Dashboard />} />
              <Route path="tinjauan" element={<SesiList tinjauan key="tinjauan" />} />
              <Route path="sesi" element={<SesiList tinjauan={false} key="sesi" />} />
              <Route path="sesi/:id" element={<AdminSesiDetail />} />
              <Route path="klaim" element={<Klaim />} />
              <Route path="mesin" element={<Mesin />} />
              <Route path="jenis-sampah" element={<JenisSampah />} />
              <Route path="tenant-voucher" element={<TenantVoucher />} />
              <Route path="badge-merch" element={<BadgeMerch />} />
            </Route>
            <Route path="*" element={<NotFound />} />
          </Routes>
        </ToastProvider>
      </AuthProvider>
    </BrowserRouter>
  );
}
