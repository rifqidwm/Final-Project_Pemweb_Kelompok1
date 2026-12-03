import { NavLink, Outlet, Link, useLocation, useNavigate } from 'react-router-dom';
import { useSlidingPill } from '../hooks/useSlidingPill';
import { useAuth } from '../hooks/useAuth';
import Icon from '../components/Icon';
import { Avatar, Logo, cx } from '../components/ui';
import { angka } from '../lib/format';

const MENU = [
  { to: '/app', label: 'Beranda', icon: 'home', end: true },
  { to: '/app/setor', label: 'Setor', icon: 'qr' },
  { to: '/app/riwayat', label: 'Riwayat', icon: 'list' },
  { to: '/app/voucher', label: 'Voucher', icon: 'ticket' },
  { to: '/app/badge', label: 'Badge & Merch', short: 'Badge', icon: 'award' },
];

export default function NasabahLayout() {
  const { user, logout } = useAuth();
  const nav = useNavigate();
  const { pathname } = useLocation();
  const pill = useSlidingPill<HTMLElement>(pathname);
  const keluar = () => {
    logout();
    nav('/');
  };
  return (
    <div className="min-h-dvh bg-cream pb-28 lg:pb-12">
      <header className="sticky top-0 z-30 border-b border-line/70 bg-white/90 backdrop-blur">
        <div className="container-app flex h-16 items-center justify-between gap-4 lg:h-[72px]">
          <Link to="/app" aria-label="Beranda SetorIn"><Logo /></Link>
          <nav ref={pill.ref} className="relative hidden items-center gap-1 lg:flex">
            <span aria-hidden="true" className={cx('absolute left-0 top-0 rounded-full bg-green-800 shadow-md shadow-green-900/20', pill.ready && 'transition-all duration-300 ease-[cubic-bezier(.3,.8,.3,1)]')} style={pill.style} />
            {MENU.map((m) => (
              <NavLink key={m.to} to={m.to} end={m.end} className={({ isActive }) => cx('relative z-10 rounded-full px-4 py-2 text-[15px] font-semibold transition-colors duration-300', isActive ? 'text-white' : 'text-muted hover:bg-green-50 hover:text-green-800')}>
                {m.label}
              </NavLink>
            ))}
          </nav>
          <div className="flex items-center gap-2">
            <Link to="/app/voucher" className="flex items-center gap-1 rounded-full bg-yellow-500 px-3.5 py-2 text-sm font-bold text-green-900 transition hover:bg-yellow-400">
              <Icon name="bolt" className="size-3.5" />{angka(user?.saldoPoin)} poin
            </Link>
            <div className="group relative">
              <button className="flex items-center gap-2 rounded-full" aria-label="Menu akun"><Avatar nama={user?.nama} className="size-9 bg-green-800 text-white" /></button>
              <div className="invisible absolute right-0 top-full z-40 w-64 translate-y-2 pt-2 opacity-0 transition duration-200 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100">
                <div className="card p-2 shadow-xl">
                  <div className="px-3 py-2">
                    <p className="font-bold">{user?.nama}</p>
                    <p className="text-xs text-muted">{user?.nrpNip} · {user?.departemen?.nama}</p>
                  </div>
                  <button onClick={keluar} className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-left text-sm font-semibold text-st-ditolak hover:bg-red-50">
                    <Icon name="logout" className="size-4" />Keluar
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </header>
      <main className="container-app pt-5 lg:pt-8">
        <div key={pathname} className="animate-fade"><Outlet /></div>
      </main>
      <nav className="fixed inset-x-0 bottom-0 z-30 border-t border-line bg-white/95 pb-[env(safe-area-inset-bottom)] backdrop-blur lg:hidden" aria-label="Navigasi utama">
        <div className="mx-auto grid h-[72px] max-w-md grid-cols-5 items-center px-2">
          {[MENU[0], MENU[2], MENU[1], MENU[3], MENU[4]].map((m) => (m.to === '/app/setor' ? (
            <NavLink key={m.to} to={m.to} className="flex justify-center" aria-label="Scan & Setor">
              <span className="-mt-8 grid size-16 place-items-center rounded-full border-4 border-cream bg-green-800 text-yellow-400 shadow-lg shadow-green-900/25 transition active:scale-95">
                <Icon name="qr" className="size-7" />
              </span>
            </NavLink>
          ) : (
            <NavLink key={m.to} to={m.to} end={m.end} className={({ isActive }) => cx('flex flex-col items-center gap-1 text-xs font-semibold transition-colors duration-300', isActive ? 'text-green-800' : 'text-muted')}>
              {({ isActive }) => (
                <>
                  <Icon name={m.icon} className={cx('size-[22px] transition-transform duration-300', isActive && '-translate-y-0.5 scale-110 stroke-[2.4]')} />
                  {m.short || m.label}
                </>
              )}
            </NavLink>
          )))}
        </div>
      </nav>
    </div>
  );
}
