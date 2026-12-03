import { useState, type ChangeEvent, type FormEvent } from 'react';
import { Link, Navigate, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import Icon from '../components/Icon';
import { Button, Field, Input, Logo, PasswordInput, Segmented, Select } from '../components/ui';
import { useAuth, homeFor } from '../hooks/useAuth';
import { useApi } from '../hooks/useApi';
import { errorField, pesanError } from '../lib/api';
import type { FieldErrors, OpsiResponse } from '../lib/types';

type Mode = 'masuk' | 'daftar';
type FormLogin = { email: string; password: string; nama: string; nrpNip: string; departemenId: string };

const DEMO: [string, string][] = [
  ['Nasabah', 'dinda@student.its.ac.id'],
  ['Admin', 'admin@its.ac.id'],
  ['Kasir', 'kasir.pusat@its.ac.id'],
];

export default function Login() {
  const { user, ready, login, register } = useAuth();
  const loc = useLocation();
  const [sp] = useSearchParams();
  const nav = useNavigate();
  const [mode, setMode] = useState<Mode>(loc.pathname === '/daftar' ? 'daftar' : 'masuk');
  const [form, setForm] = useState<FormLogin>({ email: '', password: '', nama: '', nrpNip: '', departemenId: '' });
  const [errors, setErrors] = useState<FieldErrors>({});
  const [pesan, setPesan] = useState('');
  const [busy, setBusy] = useState(false);
  const { data: opsi } = useApi<OpsiResponse>(mode === 'daftar' ? '/opsi' : null);

  if (ready && user) return <Navigate to={sp.get('next') || homeFor(user.role)} replace />;

  const set = (k: keyof FormLogin) => (e: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
    setForm({ ...form, [k]: e.target.value });
    setErrors({ ...errors, [k]: undefined });
  };

  const validasi = () => {
    const e: FieldErrors = {};
    if (!/^\S+@\S+\.\S+$/.test(form.email)) e.email = 'Format email tidak valid';
    if (mode === 'masuk' && !form.password) e.password = 'Password wajib diisi';
    if (mode === 'daftar') {
      if (form.password.length < 6) e.password = 'Password minimal 6 karakter';
      if (form.nama.trim().length < 3) e.nama = 'Nama minimal 3 karakter';
      if (form.nrpNip.trim().length < 5) e.nrpNip = 'NRP/NIP minimal 5 karakter';
      if (!form.departemenId) e.departemenId = 'Pilih departemen';
    }
    return e;
  };

  const submit = async (ev: FormEvent) => {
    ev.preventDefault();
    setPesan('');
    const e = validasi();
    setErrors(e);
    if (Object.keys(e).length) return;
    setBusy(true);
    try {
      const u = mode === 'masuk'
        ? await login(form.email, form.password)
        : await register({ nama: form.nama, email: form.email, password: form.password, nrpNip: form.nrpNip, departemenId: Number(form.departemenId) });
      nav(sp.get('next') || homeFor(u.role), { replace: true });
    } catch (err) {
      setErrors(errorField(err));
      setPesan(pesanError(err));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-dvh bg-green-900 lg:grid-cols-2">
      <div className="relative hidden overflow-hidden lg:block">
        <img src="/assets/scene-selasar.jpg" alt="" className="absolute inset-0 size-full object-cover" />
        <div className="absolute inset-0 bg-gradient-to-t from-green-950 via-green-900/60 to-green-900/10" />
        <img src="/assets/kiosk-front34-b.png" alt="" className="absolute bottom-24 right-10 h-[52%] w-auto drop-shadow-2xl" />
        <div className="absolute inset-x-12 bottom-12 text-white">
          <p className="text-3xl font-bold leading-tight">Satu botol hari ini,<br />satu diskon makan besok.</p>
          <p className="mt-3 max-w-md text-sm text-white/75">Bank sampah pintar kampus ITS. Mesin di Lobi DTI, Perpustakaan Pusat, dan Kantin Pusat.</p>
        </div>
      </div>
      <div className="flex flex-col px-5 py-8 sm:px-10 lg:justify-center lg:bg-cream">
        <div className="mx-auto w-full max-w-md">
          <div className="flex items-center justify-between gap-3">
            <Link to="/" className="group inline-flex items-center gap-2 rounded-full border border-white/40 py-1.5 pl-1.5 pr-4 text-sm font-semibold text-white transition hover:bg-white/10 lg:border-line lg:bg-white lg:text-green-900 lg:hover:border-green-700 lg:hover:bg-green-50">
              <span className="grid size-8 place-items-center rounded-full bg-white/15 transition group-hover:-translate-x-0.5 lg:bg-green-800 lg:text-white"><Icon name="left" className="size-4" strokeWidth={2.4} /></span>
              <span><span className="hidden min-[400px]:inline">Kembali ke </span>Beranda</span>
            </Link>
            <Link to="/" className="inline-block lg:hidden" aria-label="SetorIn"><Logo light /></Link>
            <Link to="/" className="hidden lg:inline-block" aria-label="SetorIn"><Logo /></Link>
          </div>
          <h1 className="mt-8 text-3xl font-bold text-white lg:text-ink">{mode === 'masuk' ? 'Masuk untuk mulai setor' : 'Daftar akun nasabah'}</h1>
          <p className="mt-3 text-sm leading-relaxed text-white/75 lg:text-muted">{mode === 'masuk' ? 'Pakai akun kampus yang sudah terdaftar. Sesi setor akan otomatis terhubung ke mesin yang kamu pindai.' : 'Gunakan email ITS. Setelah daftar, kamu bisa langsung scan QR mesin.'}</p>
          <form onSubmit={submit} noValidate className="mt-7 space-y-4 rounded-4xl bg-white p-6 shadow-xl shadow-green-950/20 lg:border lg:border-line lg:shadow-none">
            <Segmented value={mode} onChange={(m) => { setMode(m); setErrors({}); setPesan(''); nav({ pathname: `/${m}`, search: loc.search }, { replace: true }); }} options={[{ value: 'masuk', label: 'Masuk' }, { value: 'daftar', label: 'Daftar' }]} />
            {mode === 'daftar' && (
              <>
                <Field label="Nama lengkap" error={errors.nama}><Input value={form.nama} onChange={set('nama')} error={errors.nama} placeholder="Nama sesuai KTM" autoComplete="name" /></Field>
                <div className="grid gap-4 sm:grid-cols-2">
                  <Field label="NRP / NIP" error={errors.nrpNip}><Input value={form.nrpNip} onChange={set('nrpNip')} error={errors.nrpNip} inputMode="numeric" /></Field>
                  <Field label="Departemen" error={errors.departemenId}><Select value={form.departemenId} onChange={set('departemenId')} error={errors.departemenId} placeholder="Pilih" options={opsi?.departemen || []} /></Field>
                </div>
              </>
            )}
            <Field label="Email kampus" error={errors.email}><Input type="email" value={form.email} onChange={set('email')} error={errors.email} placeholder="nama@student.its.ac.id" autoComplete="email" /></Field>
            <Field label="Password" error={errors.password}><PasswordInput value={form.password} onChange={set('password')} error={errors.password} placeholder={mode === 'masuk' ? 'Masukkan password' : 'Minimal 6 karakter'} autoComplete={mode === 'masuk' ? 'current-password' : 'new-password'} /></Field>
            {pesan && !Object.keys(errors).length && <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-st-ditolak" role="alert">{pesan}</p>}
            <Button type="submit" arrow className="w-full" loading={busy}>{mode === 'masuk' ? 'Masuk' : 'Buat Akun'}</Button>
            {mode === 'masuk' && (
              <div className="border-t border-line pt-4">
                <p className="text-xs text-muted">Akun demo dari data seed, password <b>setorin123</b>:</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  {DEMO.map(([l, e]) => (
                    <button key={e} type="button" onClick={() => { setForm({ ...form, email: e, password: 'setorin123' }); setErrors({}); }} className="rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-green-800 hover:bg-green-50">{l}</button>
                  ))}
                </div>
              </div>
            )}
          </form>
        </div>
      </div>
    </div>
  );
}
