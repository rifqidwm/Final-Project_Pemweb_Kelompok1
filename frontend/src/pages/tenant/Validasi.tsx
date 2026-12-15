import { useState, type FormEvent } from 'react';
import Icon from '../../components/Icon';
import { Button, Card, DataState, Pagination, StatusBadge } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import { useToast } from '../../hooks/useToast';
import { api, qs, pesanError } from '../../lib/api';
import { jam, relatif, waktu } from '../../lib/format';
import type { Daftar, KodeVoucher, Satu } from '../../lib/types';

type KodeDipakai = KodeVoucher & { user: { id: number; nama: string } };
type Hasil = { ok: true; data: KodeDipakai; pesan: string } | { ok: false; pesan: string; kode: string };

export default function Validasi() {
  const toast = useToast();
  const [kode, setKode] = useState('');
  const [cek, setCek] = useState<KodeVoucher | null>(null);
  const [hasil, setHasil] = useState<Hasil | null>(null);
  const [err, setErr] = useState('');
  const [busy, setBusy] = useState(false);
  const [page, setPage] = useState(1);
  const riwayat = useApi<Daftar<KodeVoucher> & { ringkasan: { hariIni: number; total: number } }>(`/tenant/riwayat${qs({ page, limit: 8 })}`, { interval: 20000 });

  const periksa = async (e: FormEvent) => {
    e.preventDefault();
    setHasil(null);
    setCek(null);
    const k = kode.trim().toUpperCase();
    if (k.length < 4) return setErr('Masukkan kode voucher, contoh STR-7KQ2');
    setErr('');
    setBusy(true);
    try {
      const res = await api<Satu<KodeVoucher>>(`/kode-voucher/cek/${encodeURIComponent(k)}`);
      setCek(res.data);
    } catch (e2) {
      setHasil({ ok: false, pesan: pesanError(e2), kode: k });
    } finally {
      setBusy(false);
    }
  };

  const pakai = async () => {
    if (!cek) return;
    setBusy(true);
    try {
      const res = await api<Satu<KodeDipakai>>('/kode-voucher/pakai', { method: 'POST', body: { kode: cek.kode } });
      const pesan = res.message ?? 'Voucher dipakai';
      setHasil({ ok: true, data: res.data, pesan });
      toast(pesan);
      setCek(null);
      setKode('');
      riwayat.reload();
    } catch (e2) {
      setHasil({ ok: false, pesan: pesanError(e2), kode: cek.kode });
      setCek(null);
    } finally {
      setBusy(false);
    }
  };

  const valid = cek && cek.status === 'AKTIF' && new Date(cek.kedaluwarsaPada) > new Date();

  return (
    <div className="grid animate-fade items-start gap-5 lg:grid-cols-[1fr_1fr]">
      <div className="space-y-4">
        <section className="rounded-4xl bg-green-800 p-6 text-white">
          <h1 className="text-2xl font-bold">Validasi kode voucher</h1>
          <p className="mt-1 text-sm text-white/75">Ketik kode dari HP pelanggan atau baca kode di bawah QR-nya.</p>
          <form onSubmit={periksa} noValidate className="mt-5 space-y-3">
            <div className="flex gap-2">
              <input value={kode} onChange={(e) => { setKode(e.target.value.toUpperCase()); setErr(''); setCek(null); }} placeholder="STR-7KQ2" aria-label="Kode voucher" className="h-14 min-w-0 flex-1 rounded-2xl bg-white px-5 text-xl font-bold tracking-wider text-ink outline-none placeholder:font-medium placeholder:text-muted/50 focus:ring-4 focus:ring-yellow-500/50" />
              <span className="grid size-14 shrink-0 place-items-center rounded-full bg-yellow-500 text-green-900"><Icon name="qr" className="size-6" /></span>
            </div>
            {err && <p className="flex items-center gap-1 text-sm font-semibold text-yellow-400"><Icon name="alert" className="size-4" />{err}</p>}
            <Button type="submit" variant="accent" arrow className="w-full" loading={busy && !cek}>Periksa Kode</Button>
          </form>
        </section>

        {cek && (
          <Card className="animate-fade p-5">
            <div className="flex items-start justify-between">
              <div><p className="text-xs text-muted">Kode</p><p className="text-2xl font-bold tracking-wider">{cek.kode}</p></div>
              <StatusBadge status={cek.status} />
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-y-2 text-sm">
              <dt className="text-muted">Voucher</dt><dd className="text-right font-semibold">{cek.voucher.nama}</dd>
              <dt className="text-muted">Diskon</dt><dd className="text-right font-bold text-green-700">{cek.voucher.nilaiDiskon}</dd>
              <dt className="text-muted">Pemilik</dt><dd className="text-right font-semibold">{cek.user?.nama}</dd>
              <dt className="text-muted">Berlaku sampai</dt><dd className="text-right font-semibold">{waktu(cek.kedaluwarsaPada)}</dd>
            </dl>
            <div className="mt-5 grid grid-cols-2 gap-2">
              <Button variant="outline" onClick={() => setCek(null)}>Batal</Button>
              <Button variant="accent" arrow disabled={!valid} loading={busy} onClick={pakai}>Pakai Voucher</Button>
            </div>
            {!valid && <p className="mt-3 text-xs font-semibold text-st-ditolak">Kode ini tidak bisa dipakai ({cek.status === 'AKTIF' ? 'sudah lewat masa berlaku' : cek.status.toLowerCase()}).</p>}
          </Card>
        )}

        {hasil && (
          <div className={`flex animate-pop gap-3 rounded-3xl border p-5 ${hasil.ok ? 'border-green-600/40 bg-green-50' : 'border-st-ditolak/40 bg-red-50'}`} role="status">
            <span className={`grid size-9 shrink-0 place-items-center rounded-full text-white ${hasil.ok ? 'bg-green-700' : 'bg-st-ditolak'}`}><Icon name={hasil.ok ? 'check' : 'x'} className="size-5" /></span>
            <div>
              <p className={`font-bold ${hasil.ok ? 'text-green-800' : 'text-st-ditolak'}`}>{hasil.ok ? 'Voucher berhasil dipakai' : 'Kode tidak bisa dipakai'}</p>
              <p className="mt-1 text-sm text-muted">{hasil.ok ? `${hasil.data.voucher.nilaiDiskon} · ${hasil.data.user.nama} · ${jam(hasil.data.dipakaiPada)}` : `${hasil.kode}: ${hasil.pesan}`}</p>
            </div>
          </div>
        )}
      </div>

      <Card className="overflow-hidden">
        <div className="flex items-center justify-between px-5 pt-5">
          <h2 className="font-bold">Voucher terpakai</h2>
          <span className="text-xs font-semibold text-green-700">{riwayat.data?.ringkasan?.hariIni ?? 0} hari ini · {riwayat.data?.ringkasan?.total ?? 0} total</span>
        </div>
        <DataState loading={riwayat.loading} error={riwayat.error} onRetry={riwayat.reload} empty={!riwayat.data?.data?.length} emptyProps={{ title: 'Belum ada voucher terpakai', desc: 'Kode yang berhasil divalidasi akan muncul di sini.' }}>
          <ul className="mt-2 divide-y divide-line">
            {riwayat.data?.data?.map((k) => (
              <li key={k.id} className="flex items-center justify-between gap-3 px-5 py-3">
                <div className="min-w-0"><p className="text-sm font-bold">{k.kode}</p><p className="truncate text-xs text-muted">{k.voucher.nilaiDiskon} · {k.user?.nama}</p></div>
                <span className="shrink-0 whitespace-nowrap text-xs text-muted">{relatif(k.dipakaiPada)}</span>
              </li>
            ))}
          </ul>
          <Pagination meta={riwayat.data?.meta} onPage={setPage} className="border-t border-line px-5 py-3" />
        </DataState>
      </Card>
    </div>
  );
}
