import { useState } from 'react';
import Icon from '../../components/Icon';
import QrCode from '../../components/QrCode';
import { Button, Card, Chip, DataState, Input, Modal, Segmented, StatusBadge, cx } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { useQueryState } from '../../hooks/useQueryState';
import { api, qs, pesanError } from '../../lib/api';
import { angka, tanggal, waktu } from '../../lib/format';
import type { Daftar, KodeVoucher, OpsiResponse, Satu, Voucher as VoucherData } from '../../lib/types';

type VoucherQ = { tab: string; tenant: string; q: string; terjangkau: string };
type SetQ = (patch: Partial<Record<keyof VoucherQ, string>>) => void;
type HasilTukar = { kode: KodeVoucher; saldo: number };
const DEF_Q: VoucherQ = { tab: 'katalog', tenant: '', q: '', terjangkau: '' };

function KartuVoucher({ v, saldo, onTukar }: { v: VoucherData; saldo: number; onTukar: (v: VoucherData) => void }) {
  const habis = v.kuota <= 0;
  const kurang = saldo < v.biayaPoin;
  const disabled = habis || kurang || v.punyaKodeAktif;
  return (
    <article className="card flex flex-col overflow-hidden transition hover:-translate-y-0.5 hover:shadow-lg hover:shadow-green-900/5">
      <div className={cx('flex items-start justify-between p-4', disabled ? 'bg-surface' : 'bg-green-800 text-white')}>
        <div className="flex items-center gap-2">
          <img src="/assets/ic-kantin.png" alt="" className="size-8" />
          <div><p className="text-xs font-semibold">{v.tenant.nama}</p><p className={cx('text-xs', disabled ? 'text-muted' : 'text-yellow-400')}>s.d. {tanggal(v.berlakuSampai, { year: undefined })}</p></div>
        </div>
        <div className="text-right"><p className="text-2xl font-bold leading-none">{v.biayaPoin}</p><p className="text-xs">poin</p></div>
      </div>
      <div className="flex flex-1 flex-col p-4">
        <p className="text-lg font-bold">{v.nama}</p>
        <p className="text-sm text-muted">{v.nilaiDiskon}</p>
        <div className="mt-auto flex items-center justify-between gap-2 pt-4">
          <span className={cx('text-xs font-semibold', habis || kurang ? 'text-st-ditolak' : 'text-green-700')}>{habis ? 'Kuota habis' : kurang ? `Poin kurang ${v.biayaPoin - saldo}` : `Sisa ${v.kuota}`}</span>
          {v.punyaKodeAktif ? <span className="rounded-full bg-yellow-100 px-3 py-1.5 text-xs font-bold text-green-950">Kode aktif</span> : (
            <Button size="sm" variant={disabled ? 'outline' : 'primary'} disabled={disabled} onClick={() => onTukar(v)}>{habis ? 'Habis' : kurang ? 'Kurang' : 'Tukar Poin'}</Button>
          )}
        </div>
      </div>
    </article>
  );
}

function Katalog({ q, setQ, onSukses }: { q: VoucherQ; setQ: SetQ; onSukses: (k: KodeVoucher) => void }) {
  const { user, refresh } = useAuth();
  const toast = useToast();
  const opsi = useApi<OpsiResponse>('/opsi');
  const { data, loading, error, reload } = useApi<Daftar<VoucherData>>(`/voucher${qs({ tenantId: q.tenant, q: q.q, limit: 50, terjangkau: q.terjangkau })}`);
  const [pilih, setPilih] = useState<VoucherData | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const tukar = async () => {
    if (!pilih) return;
    setBusy(true);
    setErr('');
    try {
      const res = await api<Satu<HasilTukar>>(`/voucher/${pilih.id}/tukar`, { method: 'POST' });
      toast(res.message ?? 'Voucher ditukar');
      setPilih(null);
      refresh();
      reload();
      onSukses(res.data.kode);
    } catch (e) {
      setErr(pesanError(e));
      reload();
    } finally {
      setBusy(false);
    }
  };
  return (
    <>
      <div className="mb-5 flex flex-wrap items-center gap-3">
        <div className="scrollbar-none -mx-4 flex flex-1 gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
          <Chip active={!q.tenant} onClick={() => setQ({ tenant: '' })}>Semua kantin</Chip>
          {opsi.data?.tenant?.map((t) => <Chip key={t.value} active={q.tenant === String(t.value)} onClick={() => setQ({ tenant: String(t.value) })}>{t.label}</Chip>)}
        </div>
        <div className="flex w-full gap-2 sm:w-auto">
          <div className="relative flex-1 sm:w-56">
            <Icon name="search" className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input value={q.q} onChange={(e) => setQ({ q: e.target.value })} placeholder="Cari voucher" className="!py-2 pl-10" />
          </div>
          <Chip active={q.terjangkau === 'true'} onClick={() => setQ({ terjangkau: q.terjangkau === 'true' ? '' : 'true' })}>Poin cukup</Chip>
        </div>
      </div>
      <DataState loading={loading} error={error} onRetry={reload} empty={!data?.data?.length} emptyProps={{ title: 'Voucher tidak ditemukan', desc: 'Coba pilih kantin lain atau hapus pencarian.' }}>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {data?.data?.map((v) => <KartuVoucher key={v.id} v={v} saldo={user?.saldoPoin || 0} onTukar={(x) => { setErr(''); setPilih(x); }} />)}
        </div>
      </DataState>
      <Modal open={Boolean(pilih)} onClose={() => setPilih(null)} title="Tukar poin" footer={<><Button variant="outline" onClick={() => setPilih(null)}>Batal</Button><Button arrow loading={busy} onClick={tukar}>Tukar {pilih?.biayaPoin} Poin</Button></>}>
        {pilih && (
          <div className="space-y-4">
            <div className="flex items-center gap-4 rounded-3xl bg-yellow-100 p-4">
              <img src="/assets/coupon.png" alt="" className="size-14" />
              <div><p className="text-lg font-bold">{pilih.nama}</p><p className="text-sm text-muted">{pilih.nilaiDiskon} · {pilih.tenant.nama}</p></div>
            </div>
            <dl className="grid grid-cols-2 gap-y-2 text-sm">
              <dt className="text-muted">Saldo sekarang</dt><dd className="text-right font-semibold">{angka(user?.saldoPoin)} poin</dd>
              <dt className="text-muted">Biaya</dt><dd className="text-right font-semibold text-st-ditolak">−{pilih.biayaPoin} poin</dd>
              <dt className="text-muted">Saldo setelah tukar</dt><dd className="text-right font-bold text-green-700">{angka((user?.saldoPoin || 0) - pilih.biayaPoin)} poin</dd>
            </dl>
            <p className="text-xs text-muted">Kode berlaku 7 hari dan hanya bisa dipakai sekali di {pilih.tenant.nama}. Kode kedaluwarsa tidak mengembalikan poin.</p>
            {err && <p className="rounded-2xl bg-red-50 p-3 text-sm font-semibold text-st-ditolak" role="alert">{err}</p>}
          </div>
        )}
      </Modal>
    </>
  );
}

function Saya({ baru }: { baru: string }) {
  const { data, loading, error, reload } = useApi<Daftar<KodeVoucher>>('/kode-voucher/saya', { interval: 15000 });
  const list = data?.data || [];
  const aktif = list.filter((k) => k.status === 'AKTIF');
  const riwayat = list.filter((k) => k.status !== 'AKTIF');
  const [salin, setSalin] = useState('');
  const copy = (k: string) => {
    navigator.clipboard?.writeText(k);
    setSalin(k);
    setTimeout(() => setSalin(''), 1500);
  };
  return (
    <DataState loading={loading} error={error} onRetry={reload} empty={!list.length} emptyProps={{ title: 'Belum punya voucher', desc: 'Tukar poin di tab Katalog untuk mendapatkan kode diskon.' }}>
      <div className="grid items-start gap-5 lg:grid-cols-[1.2fr_1fr]">
        <div className="space-y-4">
          {aktif.length ? aktif.map((k) => (
            <article key={k.id} className={cx('overflow-hidden rounded-4xl bg-green-800 p-5 text-white sm:p-6', baru === k.kode && 'animate-pop ring-4 ring-yellow-500')}>
              <div className="flex items-start justify-between">
                <div><p className="text-xl font-bold">{k.voucher.nama}</p><p className="text-xs text-yellow-400">{k.voucher.tenant.nama} · {k.voucher.nilaiDiskon}</p></div>
                <StatusBadge status="AKTIF" className="!bg-yellow-500 !text-green-950" />
              </div>
              <div className="mt-5 flex flex-col items-center gap-4 rounded-3xl bg-white p-5 text-ink sm:flex-row">
                <QrCode value={k.kode} size={150} className="rounded-xl" />
                <div className="text-center sm:text-left">
                  <p className="text-xs text-muted">Kode voucher</p>
                  <p className="text-4xl font-bold tracking-wider">{k.kode}</p>
                  <p className="mt-1 text-xs text-muted">Tunjukkan kode ini ke kasir tenant</p>
                  <button onClick={() => copy(k.kode)} className="mt-3 inline-flex items-center gap-1.5 rounded-full border border-line px-3 py-1.5 text-xs font-semibold text-green-800"><Icon name={salin === k.kode ? 'check' : 'copy'} className="size-3.5" />{salin === k.kode ? 'Tersalin' : 'Salin kode'}</button>
                </div>
              </div>
              <p className="mt-4 flex items-center justify-center gap-2 text-xs text-white/80 sm:justify-start"><Icon name="clock" className="size-4" />Berlaku sampai {waktu(k.kedaluwarsaPada)}</p>
            </article>
          )) : <Card className="p-6 text-center text-sm text-muted">Tidak ada kode aktif.</Card>}
        </div>
        <div className="space-y-4">
          <Card className="overflow-hidden">
            <p className="px-5 pt-5 font-bold">Riwayat voucher</p>
            {riwayat.length ? (
              <ul className="mt-2 divide-y divide-line">
                {riwayat.map((k) => (
                  <li key={k.id} className="flex items-center gap-3 px-5 py-3">
                    <span className="grid size-10 place-items-center rounded-full bg-surface"><Icon name="ticket" className="size-5 text-muted" /></span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{k.voucher.nama} · {k.kode}</p>
                      <p className="truncate text-xs text-muted">{k.voucher.tenant.nama} · {k.status === 'DIPAKAI' ? `dipakai ${waktu(k.dipakaiPada)}` : `kedaluwarsa ${tanggal(k.kedaluwarsaPada)}`}</p>
                    </div>
                    <StatusBadge status={k.status} />
                  </li>
                ))}
              </ul>
            ) : <p className="px-5 py-6 text-sm text-muted">Belum ada riwayat.</p>}
          </Card>
          <p className="flex gap-2 rounded-2xl bg-yellow-100 p-4 text-xs text-green-950"><Icon name="alert" className="size-4 shrink-0" />Kode kedaluwarsa mengembalikan kuota voucher, tapi poin tidak kembali.</p>
        </div>
      </div>
    </DataState>
  );
}

export default function Voucher() {
  const [q, setQ] = useQueryState(DEF_Q);
  const { user } = useAuth();
  const [baru, setBaru] = useState('');
  return (
    <div className="animate-fade">
      <section className="relative mb-6 overflow-hidden rounded-4xl bg-yellow-500 p-6 sm:p-8">
        <img src="/assets/pattern-leaf.jpg" alt="" className="absolute inset-0 size-full object-cover opacity-15 mix-blend-multiply" />
        <img src="/assets/coupon.png" alt="" className="absolute -bottom-4 right-4 hidden h-36 w-auto sm:block lg:right-12 lg:h-44" />
        <div className="relative max-w-xl">
          <h1 className="text-2xl font-bold text-green-950 sm:text-4xl">Tukar poin jadi diskon makan</h1>
          <p className="mt-2 text-sm text-green-950/80">Berlaku di 4 mitra kantin ITS. Kode aktif 7 hari setelah ditukar.</p>
          <span className="mt-4 inline-flex items-center gap-1.5 rounded-full bg-green-800 px-4 py-2 text-sm font-bold text-white"><Icon name="bolt" className="size-4 text-yellow-400" />Saldo kamu {angka(user?.saldoPoin)} poin</span>
        </div>
      </section>
      <Segmented value={q.tab} onChange={(v) => setQ({ tab: v })} options={[{ value: 'katalog', label: 'Katalog' }, { value: 'saya', label: 'Voucher Saya' }]} className="mb-5 w-full sm:w-80" />
      {q.tab === 'saya' ? <Saya baru={baru} /> : <Katalog q={q} setQ={setQ} onSukses={(k) => { setBaru(k.kode); setQ({ tab: 'saya' }); }} />}
    </div>
  );
}
