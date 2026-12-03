import { Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import Icon from '../components/Icon';

export default function KasirLayout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  return (
    <div className="min-h-dvh bg-cream">
      <header className="sticky top-0 z-30 border-b border-line bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-5xl items-center gap-3 px-4">
          <img src="/assets/ic-kantin.png" alt="" className="size-10" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-bold">{user?.tenant?.nama}</p>
            <p className="truncate text-xs text-muted">Akun tenant · Mitra SetorIn</p>
          </div>
          <button aria-label="Keluar" title="Keluar" onClick={() => { logout(); nav('/'); }} className="grid size-10 place-items-center rounded-full border border-line hover:bg-green-50"><Icon name="logout" className="size-[18px]" /></button>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-6">
        <Outlet />
      </main>
    </div>
  );
}
