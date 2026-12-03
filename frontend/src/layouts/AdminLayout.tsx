import { useState, useEffect } from 'react';
import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { useApi } from '../hooks/useApi';
import Icon from '../components/Icon';
import { Avatar, Logo, cx } from '../components/ui';
import type { Daftar, SesiList } from '../lib/types';

const GRUP = [
  { judul: 'Monitoring', menu: [
    { to: '/admin', label: 'Dashboard', icon: 'grid', end: true },
    { to: '/admin/tinjauan', label: 'Tinjauan', icon: 'shield', badge: true },
    { to: '/admin/sesi', label: 'Sesi Setor', icon: 'list' },
    { to: '/admin/klaim', label: 'Klaim Merch', icon: 'gift' },
  ] },
  { judul: 'Data Master', menu: [
    { to: '/admin/mesin', label: 'Mesin & Wadah', icon: 'box' },
    { to: '/admin/jenis-sampah', label: 'Jenis Sampah', icon: 'recycle' },
    { to: '/admin/tenant-voucher', label: 'Tenant & Voucher', icon: 'store' },
    { to: '/admin/badge-merch', label: 'Badge & Merch', icon: 'award' },
  ] },
];

function Sidebar({ onNavigate, antrean }: { onNavigate?: () => void; antrean: number }) {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  return (
    <div className="flex h-full flex-col bg-green-900 px-4 py-6 text-white">
      <div className="px-2"><Logo light sub="Panel Pengelola" /></div>
      <nav className="mt-8 flex-1 space-y-6 overflow-y-auto">
        {GRUP.map((g) => (
          <div key={g.judul}>
            <p className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-white/45">{g.judul}</p>
            <div className="space-y-1">
              {g.menu.map((m) => (
                <NavLink key={m.to} to={m.to} end={m.end} onClick={onNavigate} className={({ isActive }) => cx('flex items-center gap-3 rounded-xl px-3 py-2.5 text-[15px] font-semibold transition-all duration-300', isActive ? 'bg-yellow-500 text-green-950' : 'text-white/85 hover:bg-white/10')}>
                  <Icon name={m.icon} className="size-5" />
                  <span className="flex-1">{m.label}</span>
                  {m.badge && antrean > 0 && <span className="grid size-5 place-items-center rounded-full bg-yellow-500 text-xs font-bold text-green-950 ring-2 ring-green-900">{antrean}</span>}
                </NavLink>
              ))}
            </div>
          </div>
        ))}
      </nav>
      <div className="mt-4 flex items-center gap-3 rounded-2xl bg-white/10 p-3">
        <Avatar nama={user?.nama} className="size-9" />
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">{user?.nama}</p>
          <p className="text-xs text-white/60">Admin</p>
        </div>
        <button aria-label="Keluar" title="Keluar" onClick={() => { logout(); nav('/'); }} className="grid size-8 place-items-center rounded-full hover:bg-white/10"><Icon name="logout" className="size-4" /></button>
      </div>
    </div>
  );
}

export default function AdminLayout() {
  const [open, setOpen] = useState(false);
  const loc = useLocation();
  const { data } = useApi<Daftar<SesiList>>('/sesi?status=DITINJAU&limit=1', { interval: 15000 });
  const antrean = data?.meta?.total || 0;
  useEffect(() => {
    setOpen(false);
  }, [loc.pathname]);
  return (
    <div className="min-h-dvh bg-surface lg:pl-64">
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 lg:block"><Sidebar antrean={antrean} /></aside>
      <header className="sticky top-0 z-30 flex h-16 items-center justify-between border-b border-line bg-white px-4 lg:hidden">
        <Logo sub="Panel Pengelola" />
        <button aria-label="Buka menu" onClick={() => setOpen(true)} className="grid size-10 place-items-center rounded-full border border-line"><Icon name="menu" /></button>
      </header>
      <div className={cx('fixed inset-0 z-50 lg:hidden', !open && 'pointer-events-none')} aria-hidden={!open}>
        <div className={cx('absolute inset-0 bg-green-950/50 transition-opacity duration-300', open ? 'opacity-100' : 'opacity-0')} onClick={() => setOpen(false)} />
        <div className={cx('absolute inset-y-0 left-0 w-72 transition-transform duration-300 ease-[cubic-bezier(.3,.8,.3,1)]', open ? 'translate-x-0' : '-translate-x-full')} inert={!open}><Sidebar antrean={antrean} onNavigate={() => setOpen(false)} /></div>
      </div>
      <main className="mx-auto max-w-[1600px] px-4 py-6 sm:px-6 lg:px-10 lg:py-8">
        <div key={loc.pathname} className="animate-fade"><Outlet /></div>
      </main>
    </div>
  );
}
