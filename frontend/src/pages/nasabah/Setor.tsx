import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import Icon from '../../components/Icon';
import MesinCard from '../../components/MesinCard';
import { Button, Card, DataState, ErrorState, Field, IconButton, Input, Skeleton, StatusBadge } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import { useToast } from '../../hooks/useToast';
import { api, ApiError } from '../../lib/api';
import type { Mesin, MesinPublik, Satu, SesiBase, Statistik } from '../../lib/types';

const LANGKAH = ['Tekan Mulai Setor, lubang mesin terbuka', 'Masukkan sampah satu per satu', 'Tekan Selesai, poin masuk ke saldo'];

function PilihMesin() {
  const nav = useNavigate();
  const [kode, setKode] = useState('');
  const [err, setErr] = useState('');
  const stat = useApi<Statistik>('/opsi/statistik');
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const k = kode.trim().toUpperCase();
    if (!/^MSN-[A-Z]{3}-\d{2}$/.test(k)) return setErr('Format kode mesin: MSN-XXX-00 (tertera di bawah QR)');
    nav(`/app/setor?mesin=${k}`);
  };
  return (
    <div className="mx-auto grid max-w-5xl animate-fade gap-5 lg:grid-cols-2">
      <section className="relative overflow-hidden rounded-4xl bg-green-800 p-6 text-white sm:p-8">
        <img src="/assets/photo-scan.jpg" alt="" className="absolute inset-0 size-full object-cover opacity-25" />
        <div className="relative">
          <span className="grid size-14 place-items-center rounded-2xl bg-yellow-500 text-green-900"><Icon name="scan" className="size-7" /></span>
          <h1 className="mt-5 text-3xl font-bold">Scan QR di mesin</h1>
          <p className="mt-2 text-sm text-white/80">Arahkan kamera HP ke QR yang tertempel di mesin SetorIn. Halaman ini akan terbuka otomatis dengan mesin yang benar.</p>
          <form onSubmit={submit} className="mt-6 rounded-3xl bg-white p-4 text-ink" noValidate>
            <Field label="Atau ketik kode mesin" error={err}>
              <div className="flex gap-2">
                <Input value={kode} onChange={(e) => { setKode(e.target.value); setErr(''); }} placeholder="MSN-DTI-01" error={err} className="uppercase" />
                <Button type="submit" variant="primary">Buka</Button>
              </div>
            </Field>
          </form>
        </div>
      </section>
      <Card className="p-5 sm:p-6">
        <h2 className="font-bold">Pilih mesin terdekat</h2>
        <p className="text-sm text-muted">Mesin nonaktif tidak bisa dipakai setor.</p>
        <DataState loading={stat.loading} error={stat.error} onRetry={stat.reload} empty={!stat.data?.data?.mesin?.length}>
          <ul className="mt-4 space-y-3">
            {stat.data?.data?.mesin.map((m) => (
              <li key={m.kode}>
                <button disabled={m.status === 'NONAKTIF'} onClick={() => nav(`/app/setor?mesin=${m.kode}`)} className="flex w-full items-center gap-3 rounded-2xl border border-line p-3 text-left transition hover:border-green-600 hover:bg-green-50 disabled:cursor-not-allowed disabled:opacity-50">
                  <img src="/assets/ic-lokasi.png" alt="" className="size-10" />
                  <div className="flex-1"><p className="font-bold">{m.kode}</p><p className="text-xs text-muted">{m.lokasi}</p></div>
                  <StatusBadge status={m.status} />
                </button>
              </li>
            ))}
          </ul>
        </DataState>
      </Card>
    </div>
  );
}

export default function Setor() {
  const [sp] = useSearchParams();
  const kode = sp.get('mesin');
  const nav = useNavigate();
  const toast = useToast();
  const [busy, setBusy] = useState(false);
  const [gagal, setGagal] = useState<ApiError | null>(null);
  const mesin = useApi<Satu<MesinPublik>>(kode ? `/mesin/publik/${encodeURIComponent(kode)}` : null);
  const aktif = useApi<Satu<(SesiBase & { mesin: Mesin }) | null>>('/sesi/aktif');

  if (!kode) return <PilihMesin />;

  const mulai = async () => {
    setBusy(true);
    setGagal(null);
    try {
      const res = await api<Satu<SesiBase>>('/sesi', { method: 'POST', body: { mesin: kode } });
      toast(res.message ?? 'Sesi dibuka');
      nav(`/app/sesi/${res.data.id}`);
    } catch (e) {
      setGagal(e instanceof ApiError ? e : new ApiError(0, String(e)));
      mesin.reload();
    } finally {
      setBusy(false);
    }
  };

  const m = mesin.data?.data;
  const sesiAktif = aktif.data?.data;
  return (
    <div className="mx-auto max-w-5xl animate-fade">
      <div className="mb-5 flex items-center gap-3">
        <IconButton icon="left" label="Kembali" onClick={() => nav('/app/setor')} />
        <h1 className="text-2xl font-bold">Mesin Setor</h1>
      </div>
      {mesin.error ? (
        <Card><ErrorState error={mesin.error} onRetry={mesin.reload} /><div className="pb-8 text-center"><Link to="/app/setor" className="text-sm font-semibold text-green-700">Pilih mesin lain</Link></div></Card>
      ) : !m ? <Skeleton className="h-96 rounded-4xl" /> : (
        <div className="grid gap-5 lg:grid-cols-[1fr_1.1fr]">
          <MesinCard mesin={m} showImage />
          <div className="space-y-4">
            {sesiAktif && (
              <Link to={`/app/sesi/${sesiAktif.id}`} className="flex items-center gap-3 rounded-3xl border border-st-dibuka/30 bg-blue-50 p-4">
                <Icon name="alert" className="size-5 text-st-dibuka" />
                <p className="flex-1 text-sm"><b>Kamu masih punya sesi {sesiAktif.kode}</b> di {sesiAktif.mesin.kode}. Selesaikan dulu sebelum membuka sesi baru.</p>
                <Icon name="right" className="size-4" />
              </Link>
            )}
            <Card className="p-5 sm:p-6">
              <h2 className="font-bold">Cara setor</h2>
              <ol className="mt-4 space-y-3">
                {LANGKAH.map((l, i) => (
                  <li key={l} className="flex items-center gap-3 text-sm"><span className="grid size-7 shrink-0 place-items-center rounded-full bg-green-100 text-xs font-bold text-green-800">{i + 1}</span>{l}</li>
                ))}
              </ol>
              <div className="mt-5 grid grid-cols-5 gap-2">
                {m.wadah.map((w) => (
                  <div key={w.id} className="rounded-2xl bg-surface p-2 text-center">
                    <img src={`/assets/waste-${w.jenisSampah.kode.toLowerCase()}.png`} alt="" className="mx-auto size-9" onError={(e) => { e.currentTarget.src = '/assets/deco-recycle.png'; }} />
                    <p className="mt-1 truncate text-[11px] font-semibold">{w.jenisSampah.nama}</p>
                    <p className="text-[11px] text-green-700">{w.jenisSampah.poinPerItem} poin</p>
                  </div>
                ))}
              </div>
            </Card>
            <div className="flex items-start gap-3 rounded-2xl bg-yellow-100 p-4 text-sm text-green-950">
              <Icon name="clock" className="mt-0.5 size-4 shrink-0" />
              <p>Sesi ditutup otomatis setelah 2 menit tanpa item baru. Item dengan keyakinan deteksi rendah akan ditinjau admin.</p>
            </div>
            {m.sedangDipakai && !m.dipakaiOlehSaya && <p className="rounded-2xl bg-red-50 p-4 text-sm font-semibold text-st-ditolak">Mesin sedang dipakai nasabah lain. Tunggu sebentar lalu coba lagi.</p>}
            {m.status === 'NONAKTIF' && <p className="rounded-2xl bg-surface p-4 text-sm font-semibold text-muted">Mesin ini sedang nonaktif.</p>}
            {gagal && (
              <div className="rounded-2xl bg-red-50 p-4 text-sm text-st-ditolak" role="alert">
                <p className="font-bold">{gagal.message}</p>
                {gagal.errors?.sesiId && <Link to={`/app/sesi/${gagal.errors.sesiId}`} className="mt-1 inline-block font-semibold underline">Buka sesi yang masih terbuka</Link>}
              </div>
            )}
            <Button arrow size="lg" className="w-full" loading={busy} disabled={m.status === 'NONAKTIF' || (m.sedangDipakai && !m.dipakaiOlehSaya) || Boolean(sesiAktif)} onClick={mulai}>Mulai Setor</Button>
          </div>
        </div>
      )}
    </div>
  );
}
