import type { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import type { Role } from '../lib/types';
import { useAuth, homeFor } from '../hooks/useAuth';

export function FullLoader() {
  return (
    <div className="grid min-h-dvh place-items-center bg-cream">
      <div className="flex flex-col items-center gap-3">
        <img src="/assets/logo-mark.png" alt="" className="size-14 animate-pulse" />
        <p className="text-sm font-semibold text-muted">Memuat SetorIn…</p>
      </div>
    </div>
  );
}

export default function Guard({ role, children }: { role?: Role; children: ReactNode }) {
  const { user, ready } = useAuth();
  const loc = useLocation();
  if (!ready) return <FullLoader />;
  if (!user) return <Navigate to={`/masuk?next=${encodeURIComponent(loc.pathname + loc.search)}`} replace />;
  if (role && user.role !== role) return <Navigate to={homeFor(user.role)} replace />;
  return children;
}
