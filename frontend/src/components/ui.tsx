import { useEffect, useId, useState, type ButtonHTMLAttributes, type HTMLAttributes, type InputHTMLAttributes, type ReactNode, type SelectHTMLAttributes, type TextareaHTMLAttributes } from 'react';
import { Link } from 'react-router-dom';
import Icon from './Icon';
import { STATUS_SESI } from '../lib/constants';
import type { ApiError } from '../lib/api';
import type { Meta, Opsi, Status } from '../lib/types';

export const cx = (...c: (string | false | null | undefined)[]): string => c.filter(Boolean).join(' ');

const VARIAN = {
  primary: 'bg-green-800 text-white hover:bg-green-700',
  accent: 'bg-yellow-500 text-green-950 hover:bg-yellow-400',
  outline: 'border border-green-800 text-green-800 hover:bg-green-50 bg-white/70',
  ghost: 'text-green-800 hover:bg-green-50',
  danger: 'bg-st-ditolak text-white hover:brightness-110',
  light: 'bg-white text-green-900 hover:bg-cream',
} as const;

export type Varian = keyof typeof VARIAN;

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: Varian;
  arrow?: boolean;
  size?: 'sm' | 'md' | 'lg';
  to?: string;
  href?: string;
  loading?: boolean;
};

export function Button({ variant = 'primary', arrow = false, size = 'md', to, href, className, loading, disabled, children, ...rest }: ButtonProps) {
  const sz = { sm: 'h-9 px-4 text-sm', md: 'h-11 px-5 text-sm', lg: 'h-13 px-6 text-base' }[size];
  const cls = cx(
    'inline-flex items-center justify-center gap-2 rounded-full font-semibold transition active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-50 whitespace-nowrap',
    sz, VARIAN[variant], arrow && 'justify-between pr-1.5', className,
  );
  const circle = arrow && (
    <span className={cx('grid shrink-0 place-items-center rounded-full', size === 'sm' ? 'size-7' : 'size-8', variant === 'accent' ? 'bg-green-800 text-yellow-400' : variant === 'primary' ? 'bg-yellow-500 text-green-900' : 'bg-green-800 text-white')}>
      <Icon name="arrow" className="size-4" strokeWidth={2.4} />
    </span>
  );
  const content = (
    <>
      {loading ? <span className="size-4 animate-spin rounded-full border-2 border-current border-t-transparent" /> : null}
      <span className={arrow ? 'pl-1' : undefined}>{children}</span>
      {circle}
    </>
  );
  if (to) return <Link to={to} className={cls}>{content}</Link>;
  if (href) return <a href={href} className={cls}>{content}</a>;
  return <button className={cls} disabled={disabled || loading} {...rest}>{content}</button>;
}

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { icon: string; label: string };

export function IconButton({ icon, label, className, ...rest }: IconButtonProps) {
  return (
    <button aria-label={label} title={label} className={cx('grid size-10 place-items-center rounded-full border border-line bg-white text-green-900 transition hover:bg-green-50 disabled:opacity-40', className)} {...rest}>
      <Icon name={icon} className="size-[18px]" />
    </button>
  );
}

export function Tag({ children, dark, className }: { children: ReactNode; dark?: boolean; className?: string }) {
  return <span className={cx('inline-flex items-center rounded-full border px-3 py-1 text-xs font-semibold', dark ? 'border-white/30 bg-white/10 text-white' : 'border-green-800/25 bg-green-800/[.06] text-green-800', className)}>{children}</span>;
}

export function StatusBadge({ status, className }: { status: Status | string; className?: string }) {
  const s = STATUS_SESI[status as Status] ?? { label: status, color: 'var(--color-muted)' };
  return (
    <span className={cx('inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-bold uppercase tracking-wide', className)} style={{ color: s.color, backgroundColor: `color-mix(in srgb, ${s.color} 12%, transparent)` }}>
      <span className="size-1.5 rounded-full" style={{ backgroundColor: s.color }} />
      {s.label}
    </span>
  );
}

export function Card({ className, children, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cx('card', className)} {...rest}>{children}</div>;
}

type Tone = 'green' | 'yellow' | 'orange' | 'red' | 'white';

export function Progress({ value = 0, className, tone = 'green', track = 'bg-line' }: { value?: number; className?: string; tone?: Tone; track?: string }) {
  const color = { green: 'bg-green-600', yellow: 'bg-yellow-500', orange: 'bg-st-ditinjau', red: 'bg-st-ditolak', white: 'bg-white' }[tone];
  return (
    <div className={cx('h-2 overflow-hidden rounded-full', track, className)}>
      <div className={cx('h-full rounded-full transition-all duration-500', color)} style={{ width: `${Math.max(0, Math.min(100, value))}%` }} />
    </div>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return <div className={cx('animate-pulse rounded-xl bg-line/70', className)} />;
}

export function ListSkeleton({ rows = 4 }: { rows?: number }) {
  return (
    <div className="space-y-4 p-5" aria-busy="true" aria-label="Memuat">
      {Array.from({ length: rows }).map((_, i) => (
        <div key={i} className="flex items-center gap-4">
          <Skeleton className="size-10 rounded-full" />
          <div className="flex-1 space-y-2">
            <Skeleton className="h-3 w-2/3" />
            <Skeleton className="h-3 w-1/3" />
          </div>
        </div>
      ))}
    </div>
  );
}

export type EmptyProps = { title?: string; desc?: string; action?: ReactNode; className?: string };

export function EmptyState({ title = 'Belum ada data', desc, action, className }: EmptyProps) {
  return (
    <div className={cx('flex flex-col items-center px-6 py-10 text-center', className)}>
      <img src="/assets/mascot.png" alt="" className="mb-3 h-24 w-auto animate-fade" />
      <p className="font-bold text-ink">{title}</p>
      {desc && <p className="mt-1 max-w-sm text-sm text-muted">{desc}</p>}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry, className }: { error: ApiError | null; onRetry?: () => void; className?: string }) {
  return (
    <div className={cx('flex flex-col items-center px-6 py-10 text-center', className)} role="alert">
      <span className="mb-3 grid size-14 place-items-center rounded-full bg-yellow-100 text-st-ditinjau"><Icon name="alert" className="size-7" /></span>
      <p className="font-bold">Gagal memuat data</p>
      <p className="mt-1 max-w-sm text-sm text-muted">{error?.status ? `${error.status} · ` : ''}{error?.message || 'Terjadi kesalahan'}</p>
      {onRetry && <Button size="sm" className="mt-4" onClick={onRetry}>Coba Lagi</Button>}
    </div>
  );
}

type DataStateProps = {
  loading?: boolean;
  error?: ApiError | null;
  empty?: boolean;
  onRetry?: () => void;
  emptyProps?: EmptyProps;
  skeleton?: ReactNode;
  children?: ReactNode;
};

export function DataState({ loading, error, empty, onRetry, emptyProps, skeleton, children }: DataStateProps) {
  if (loading) return <>{skeleton || <ListSkeleton />}</>;
  if (error) return <ErrorState error={error} onRetry={onRetry} />;
  if (empty) return <EmptyState {...emptyProps} />;
  return <>{children}</>;
}

export function Field({ label, error, hint, children, className }: { label?: string; error?: string; hint?: string; children: ReactNode; className?: string }) {
  return (
    <label className={cx('block', className)}>
      {label && <span className="mb-1.5 block text-sm font-semibold text-ink">{label}</span>}
      {children}
      {error ? <span className="mt-1.5 flex items-center gap-1 text-xs font-semibold text-st-ditolak"><Icon name="alert" className="size-3.5" />{error}</span> : hint ? <span className="mt-1.5 block text-xs text-muted">{hint}</span> : null}
    </label>
  );
}

const inputCls = (error?: string | boolean) => cx('w-full rounded-2xl border bg-surface px-4 py-3 text-sm outline-none transition placeholder:text-muted/70 focus:bg-white focus:ring-2', error ? 'border-st-ditolak bg-red-50/40 focus:ring-st-ditolak/20' : 'border-line focus:border-green-600 focus:ring-green-600/15');

type WithError = { error?: string | boolean };

export function Input({ error, className, ...rest }: InputHTMLAttributes<HTMLInputElement> & WithError) {
  return <input className={cx(inputCls(error), className)} aria-invalid={Boolean(error)} {...rest} />;
}

export function PasswordInput({ error, className, ...rest }: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & WithError) {
  const [lihat, setLihat] = useState(false);
  return (
    <div className="relative">
      <input type={lihat ? 'text' : 'password'} className={cx(inputCls(error), 'pr-12', className)} aria-invalid={Boolean(error)} {...rest} />
      <button
        type="button"
        onClick={() => setLihat((v) => !v)}
        aria-label={lihat ? 'Sembunyikan password' : 'Tampilkan password'}
        aria-pressed={lihat}
        title={lihat ? 'Sembunyikan password' : 'Tampilkan password'}
        className="absolute right-2 top-1/2 grid size-9 -translate-y-1/2 place-items-center rounded-full text-muted transition hover:bg-green-50 hover:text-green-800"
      >
        <Icon name={lihat ? 'eye-off' : 'eye'} className="size-5" />
      </button>
    </div>
  );
}

export function Textarea({ error, className, ...rest }: TextareaHTMLAttributes<HTMLTextAreaElement> & WithError) {
  return <textarea className={cx(inputCls(error), 'min-h-24', className)} aria-invalid={Boolean(error)} {...rest} />;
}

type SelectProps = SelectHTMLAttributes<HTMLSelectElement> & WithError & { options?: Opsi[]; placeholder?: string };

export function Select({ error, className, options = [], placeholder, ...rest }: SelectProps) {
  return (
    <div className="relative">
      <select className={cx(inputCls(error), 'appearance-none pr-10', className)} aria-invalid={Boolean(error)} {...rest}>
        {placeholder !== undefined && <option value="">{placeholder}</option>}
        {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
      </select>
      <Icon name="down" className="pointer-events-none absolute right-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
    </div>
  );
}

export function Chip({ active, children, className, ...rest }: ButtonHTMLAttributes<HTMLButtonElement> & { active?: boolean }) {
  return (
    <button type="button" className={cx('h-9 shrink-0 rounded-full border px-4 text-xs font-semibold transition', active ? 'border-green-800 bg-green-800 text-white' : 'border-line bg-white text-muted hover:border-green-600 hover:text-green-800', className)} {...rest}>
      {children}
    </button>
  );
}

type SegmentedProps<V extends string> = { value: V; onChange: (v: V) => void; options: { value: V; label: string }[]; className?: string };

export function Segmented<V extends string>({ value, onChange, options, className }: SegmentedProps<V>) {
  return (
    <div className={cx('grid rounded-full border border-line bg-white p-1', className)} style={{ gridTemplateColumns: `repeat(${options.length}, minmax(0,1fr))` }}>
      {options.map((o) => (
        <button key={o.value} type="button" onClick={() => onChange(o.value)} className={cx('h-9 rounded-full px-4 text-sm font-semibold transition', value === o.value ? 'bg-green-800 text-white' : 'text-muted hover:text-green-800')}>
          {o.label}
        </button>
      ))}
    </div>
  );
}

export function Pagination({ meta, onPage, className }: { meta?: Meta | null; onPage: (p: number) => void; className?: string }) {
  if (!meta) return null;
  const { page, totalPages, total, limit } = meta;
  const from = total ? (page - 1) * limit + 1 : 0;
  const to = Math.min(total, page * limit);
  const pages: number[] = [];
  for (let p = 1; p <= totalPages; p += 1) if (p === 1 || p === totalPages || Math.abs(p - page) <= 1) pages.push(p);
  const withGap = pages.flatMap<number | '…'>((p, i) => (i && p - (pages[i - 1] ?? p) > 1 ? ['…', p] : [p]));
  return (
    <div className={cx('flex flex-wrap items-center justify-between gap-3 text-sm', className)}>
      <span className="text-muted">Menampilkan {from}–{to} dari {total}</span>
      <div className="flex items-center gap-1">
        <IconButton icon="left" label="Sebelumnya" className="size-9" disabled={page <= 1} onClick={() => onPage(page - 1)} />
        {withGap.map((p, i) => (p === '…' ? <span key={`g${i}`} className="px-1 text-muted">…</span> : (
          <button key={p} onClick={() => onPage(p)} className={cx('size-9 rounded-full text-sm font-semibold', p === page ? 'bg-green-800 text-white' : 'hover:bg-green-50')}>{p}</button>
        )))}
        <IconButton icon="right" label="Berikutnya" className="size-9" disabled={page >= totalPages} onClick={() => onPage(page + 1)} />
      </div>
    </div>
  );
}

type ModalProps = { open: boolean; onClose: () => void; title: ReactNode; children?: ReactNode; footer?: ReactNode; wide?: boolean };

export function Modal({ open, onClose, title, children, footer, wide }: ModalProps) {
  const id = useId();
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    document.body.style.overflow = 'hidden';
    return () => {
      document.removeEventListener('keydown', onKey);
      document.body.style.overflow = '';
    };
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-green-950/40 backdrop-blur-[2px] sm:items-center sm:p-4" onMouseDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div role="dialog" aria-modal="true" aria-labelledby={id} className={cx('flex max-h-[92vh] w-full animate-fade flex-col rounded-t-4xl bg-white sm:rounded-4xl', wide ? 'sm:max-w-2xl' : 'sm:max-w-lg')}>
        <div className="flex items-center justify-between border-b border-line px-6 py-4">
          <h2 id={id} className="text-lg font-bold">{title}</h2>
          <IconButton icon="x" label="Tutup" className="size-9" onClick={onClose} />
        </div>
        <div className="overflow-y-auto px-6 py-5">{children}</div>
        {footer && <div className="flex flex-wrap justify-end gap-2 border-t border-line px-6 py-4">{footer}</div>}
      </div>
    </div>
  );
}

type ConfirmProps = { open: boolean; onClose: () => void; onConfirm: () => void; title: string; message: ReactNode; confirmText?: string; danger?: boolean; loading?: boolean };

export function ConfirmModal({ open, onClose, onConfirm, title, message, confirmText = 'Ya, lanjutkan', danger, loading }: ConfirmProps) {
  return (
    <Modal open={open} onClose={onClose} title={title} footer={<><Button variant="outline" onClick={onClose}>Batal</Button><Button variant={danger ? 'danger' : 'primary'} loading={loading} onClick={onConfirm}>{confirmText}</Button></>}>
      <p className="text-sm text-muted">{message}</p>
    </Modal>
  );
}

export function Avatar({ nama, className }: { nama?: string | null; className?: string }) {
  const ini = (nama || '?').replace(/^(Dr\.|Bu|Pak)\s+/i, '').split(/\s+/).slice(0, 2).map((s) => s[0]).join('').toUpperCase();
  return <span className={cx('grid size-10 shrink-0 place-items-center rounded-full bg-yellow-500 text-sm font-bold text-green-900', className)}>{ini}</span>;
}

export function Logo({ light, className, sub }: { light?: boolean; className?: string; sub?: string }) {
  return (
    <span className={cx('flex items-center gap-2', className)}>
      <img src="/assets/logo-mark.png" alt="" className="size-8 shrink-0" />
      <span className="leading-tight">
        <span className={cx('block text-lg font-bold', light ? 'text-white' : 'text-green-900')}>SetorIn</span>
        {sub && <span className={cx('block text-xs', light ? 'text-yellow-400' : 'text-muted')}>{sub}</span>}
      </span>
    </span>
  );
}

export function PageHeader({ title, desc, actions, back }: { title: ReactNode; desc?: ReactNode; actions?: ReactNode; back?: ReactNode }) {
  return (
    <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
      <div>
        {back}
        <h1 className="text-2xl font-bold text-ink sm:text-3xl">{title}</h1>
        {desc && <p className="mt-1 text-sm text-muted">{desc}</p>}
      </div>
      {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
    </div>
  );
}

type StatCardProps = { label: string; value: ReactNode; sub?: ReactNode; icon?: string; img?: string; className?: string; tone?: 'dark' };

export function StatCard({ label, value, sub, icon, img, className, tone }: StatCardProps) {
  const dark = tone === 'dark';
  return (
    <div className={cx('rounded-3xl border p-5', dark ? 'border-green-800 bg-green-800 text-white' : 'border-line bg-white', className)}>
      <div className="flex items-start justify-between gap-3">
        <p className={cx('text-sm font-medium', dark ? 'text-white/80' : 'text-muted')}>{label}</p>
        {img ? <img src={img} alt="" className="size-9" /> : icon ? <span className={cx('grid size-9 place-items-center rounded-full', dark ? 'bg-yellow-500 text-green-900' : 'bg-green-50 text-green-700')}><Icon name={icon} className="size-[18px]" /></span> : null}
      </div>
      <p className="mt-3 text-3xl font-bold tracking-tight">{value}</p>
      {sub && <p className={cx('mt-1 text-xs font-medium', dark ? 'text-yellow-400' : 'text-green-700')}>{sub}</p>}
    </div>
  );
}
