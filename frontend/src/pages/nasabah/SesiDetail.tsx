import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import Icon from '../../components/Icon';
import MesinCard from '../../components/MesinCard';
import LogTimeline from '../../components/LogTimeline';
import { Button, Card, ErrorState, IconButton, Segmented, Skeleton, StatusBadge, cx } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import { useAuth } from '../../hooks/useAuth';
import { useToast } from '../../hooks/useToast';
import { api, pesanError } from '../../lib/api';
import { angka, berat, durasi, jam, waktu } from '../../lib/format';
import { wasteImg } from '../../lib/constants';
import type { BadgeBaru, HasilTutup, Item, MesinPublik, Satu, SesiDetail as SesiDetailData, StatusSesi, Wadah } from '../../lib/types';

type SesiAktifData = SesiDetailData & { mesinWadah: Wadah[] };

function ItemList({ items, live }: { items: Item[]; live?: boolean }) {
  return (
    <Card className="overflow-hidden">
      <div className="flex items-center justify-between px-5 pt-5">
        <h2 className="font-bold">Item masuk</h2>
        {live && <span className="flex items-center gap-1.5 text-xs font-semibold text-st-dibuka"><span className="size-2 animate-pulse rounded-full bg-st-dibuka" />Live dari mesin</span>}
      </div>
      {items.length ? (
        <ul className="mt-2 divide-y divide-line">
          {[...items].reverse().map((it) => {
            const ok = it.confidence >= it.jenisSampah.minConfidence;
            return (
              <li key={it.id} className="flex animate-fade items-center gap-3 px-5 py-3">
                <span className="grid size-10 place-items-center rounded-xl border border-line"><img src={wasteImg(it.jenisSampah.kode)} alt="" className="size-7" /></span>
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-semibold">{it.jenisSampah.nama}</p>
                  <p className={cx('text-xs', ok ? 'text-muted' : 'font-semibold text-st-ditinjau')}>{it.beratGram} g · yakin {Math.round(it.confidence * 100)}%{ok ? '' : ' · perlu tinjauan'}</p>
                </div>
                <span className="hidden text-xs text-muted sm:block">{jam(it.dibuatPada)}</span>
                <span className={cx('w-10 text-right text-sm font-bold', ok ? 'text-green-700' : 'text-muted')}>+{ok ? it.poinSaatItu : 0}</span>
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="px-5 py-8 text-center text-sm text-muted">Belum ada item. Masukkan sampah ke lubang mesin.</div>
      )}
    </Card>
  );
}

// Berat rata-rata per jenis (gram), sama dengan data seed. Dipakai sebagai nilai awal simulasi.
const BERAT_RATA: Record<string, number> = { BOTOL: 30, PLASTIK: 15, KARDUS: 120, KERTAS: 40, KALENG: 15 };
const acak = (min: number, max: number) => min + Math.random() * (max - min);
type Kualitas = 'jelas' | 'ragu';

function SimulasiMesin({ sesiId, mesinKode, wadah, onMasuk }: { sesiId: number; mesinKode: string; wadah: Wadah[]; onMasuk: () => void }) {
  const toast = useToast();
  const [jenis, setJenis] = useState('');
  const [berat, setBerat] = useState('');
  const [kualitas, setKualitas] = useState<Kualitas>('jelas');
  const [jumlah, setJumlah] = useState(1);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const dipilih = wadah.find((w) => w.jenisSampah.kode === jenis);

  useEffect(() => {
    if (!jenis && wadah.length) {
      const k = wadah.find((w) => w.persen < 100)?.jenisSampah.kode ?? '';
      setJenis(k);
      setBerat(String(BERAT_RATA[k] ?? 25));
    }
  }, [wadah, jenis]);

  const pilih = (kode: string) => {
    setJenis(kode);
    setBerat(String(BERAT_RATA[kode] ?? 25));
    setErr('');
  };

  const kirim = async () => {
    const g = Number(berat);
    if (!jenis) return setErr('Pilih jenis sampah dulu');
    if (!Number.isInteger(g) || g < 1 || g > 5000) return setErr('Berat harus 1 sampai 5.000 gram');
    setBusy(true);
    setErr('');
    let masuk = 0;
    try {
      for (let i = 0; i < jumlah; i += 1) {
        // variasi kecil supaya tiap item terlihat seperti hasil sensor sungguhan
        const beratGram = Math.max(1, Math.round(g * (jumlah > 1 ? acak(0.85, 1.15) : 1)));
        const confidence = Math.round((kualitas === 'jelas' ? acak(0.86, 0.99) : acak(0.42, 0.62)) * 100) / 100;
        await api<Satu<unknown>>(`/sesi/${sesiId}/simulasi-item`, { method: 'POST', body: { jenisKode: jenis, beratGram, confidence } });
        masuk += 1;
        onMasuk();
      }
      const nama = dipilih?.jenisSampah.nama ?? jenis;
      toast(kualitas === 'jelas' ? `${masuk} × ${nama} masuk ke mesin` : `${masuk} × ${nama} masuk, keyakinan rendah (perlu tinjauan)`);
    } catch (e) {
      setErr(masuk ? `${masuk} item masuk, lalu gagal: ${pesanError(e)}` : pesanError(e));
      onMasuk();
    } finally {
      setBusy(false);
    }
  };

  return (
    <Card className="overflow-hidden border-2 border-dashed border-green-600/40 bg-green-50/60">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-green-600/20 px-5 py-4">
        <div className="flex items-center gap-3">
          <span className={cx('size-2.5 rounded-full', busy ? 'animate-ping bg-yellow-500' : 'animate-pulse bg-green-600')} />
          <p className="font-semibold text-green-800">{busy ? 'Mesin mendeteksi item…' : 'Mesin siap, masukkan item berikutnya…'}</p>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full bg-yellow-100 px-3 py-1 text-xs font-bold text-green-950"><Icon name="sparkle" className="size-3.5" />Mode simulasi IoT</span>
      </div>
      <div className="space-y-5 p-5">
        <p className="text-sm text-muted">Mesin fisik belum tersedia, jadi item dimasukkan lewat tombol di bawah. Datanya diproses sama persis seperti kiriman sensor mesin <b className="text-ink">{mesinKode}</b>.</p>
        <div>
          <p className="mb-2 text-sm font-semibold">Jenis sampah</p>
          {wadah.length ? (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-5">
              {wadah.map((w) => {
                const on = w.jenisSampah.kode === jenis;
                const penuh = w.persen >= 100;
                return (
                  <button
                    key={w.id}
                    type="button"
                    onClick={() => pilih(w.jenisSampah.kode)}
                    disabled={penuh || busy}
                    aria-pressed={on}
                    className={cx('relative flex flex-col items-center rounded-2xl border-2 bg-white px-2 py-3 text-center transition duration-200 disabled:cursor-not-allowed disabled:opacity-45', on ? 'border-green-700 shadow-md shadow-green-900/10 ring-4 ring-green-600/15' : 'border-transparent hover:-translate-y-0.5 hover:border-green-600/40')}
                  >
                    {on && <span className="absolute right-2 top-2 grid size-5 place-items-center rounded-full bg-green-700 text-white"><Icon name="check" className="size-3" strokeWidth={3} /></span>}
                    <img src={wasteImg(w.jenisSampah.kode)} alt="" className={cx('size-11 transition duration-300', on && 'scale-110')} />
                    <span className="mt-1.5 text-sm font-semibold leading-tight">{w.jenisSampah.nama}</span>
                    <span className="text-xs text-green-700">{penuh ? 'Wadah penuh' : `${w.jenisSampah.poinPerItem} poin`}</span>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-3 xl:grid-cols-5">{Array.from({ length: 5 }).map((_, i) => <Skeleton key={i} className="h-28 rounded-2xl" />)}</div>
          )}
        </div>
        <div className="grid gap-4 sm:grid-cols-[1fr_1.4fr_auto]">
          <label className="block">
            <span className="mb-1.5 block text-sm font-semibold">Berat per item</span>
            <div className="relative">
              <input type="number" min={1} max={5000} inputMode="numeric" value={berat} onChange={(e) => { setBerat(e.target.value); setErr(''); }} disabled={busy} className="w-full rounded-2xl border border-line bg-white px-4 py-2.5 pr-12 text-sm outline-none transition focus:border-green-600 focus:ring-2 focus:ring-green-600/15" />
              <span className="pointer-events-none absolute right-4 top-1/2 -translate-y-1/2 text-sm text-muted">gram</span>
            </div>
          </label>
          <div>
            <span className="mb-1.5 block text-sm font-semibold">Hasil deteksi sensor</span>
            <Segmented<Kualitas> value={kualitas} onChange={setKualitas} options={[{ value: 'jelas', label: 'Yakin tinggi' }, { value: 'ragu', label: 'Ragu-ragu' }]} />
          </div>
          <div>
            <span className="mb-1.5 block text-sm font-semibold">Jumlah</span>
            <div className="flex rounded-full border border-line bg-white p-1">
              {[1, 3, 5].map((n) => (
                <button key={n} type="button" onClick={() => setJumlah(n)} className={cx('h-9 min-w-11 rounded-full px-3 text-sm font-semibold transition', jumlah === n ? 'bg-green-800 text-white' : 'text-muted hover:text-green-800')}>{n}×</button>
              ))}
            </div>
          </div>
        </div>
        {kualitas === 'ragu' && <p className="flex gap-2 rounded-2xl bg-yellow-100 px-4 py-3 text-sm text-green-950"><Icon name="alert" className="mt-0.5 size-4 shrink-0 text-st-ditinjau" />Item dengan keyakinan di bawah ambang tidak langsung dapat poin, dan sesi akan masuk antrean tinjauan admin (BR-03).</p>}
        {err && <p className="rounded-2xl bg-red-50 px-4 py-3 text-sm font-semibold text-st-ditolak" role="alert">{err}</p>}
        <Button variant="accent" arrow size="lg" onClick={kirim} loading={busy} disabled={!jenis || !wadah.length} className="w-full">
          Simulasikan Sampah Masuk{jumlah > 1 ? ` (${jumlah} item)` : ''}
        </Button>
      </div>
    </Card>
  );
}

function SesiAktif({ s, reload, reloadMesin, onClosed }: { s: SesiAktifData; reload: () => void; reloadMesin: () => void; onClosed: (b: BadgeBaru[]) => void }) {
  const toast = useToast();
  const { refresh } = useAuth();
  const [sisa, setSisa] = useState(s.sisaDetik);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  useEffect(() => setSisa(s.sisaDetik), [s.sisaDetik, s.totalItem]);
  useEffect(() => {
    const id = setInterval(() => setSisa((x) => Math.max(0, x - 1)), 1000);
    return () => clearInterval(id);
  }, []);
  const tutup = async () => {
    setBusy(true);
    setErr('');
    try {
      const res = await api<Satu<HasilTutup>>(`/sesi/${s.id}/tutup`, { method: 'POST' });
      toast(res.message ?? 'Sesi ditutup');
      onClosed(res.data.badgeBaru || []);
      refresh();
      reload();
    } catch (e) {
      setErr(pesanError(e));
      reload();
    } finally {
      setBusy(false);
    }
  };
  return (
    <div className="grid gap-5 lg:grid-cols-[0.9fr_1.4fr]">
      <MesinCard mesin={{ ...s.mesin, wadah: s.mesinWadah }} showImage className="order-2 hidden lg:order-1 lg:block" />
      <div className="order-1 space-y-4 lg:order-2">
        <section className="relative overflow-hidden rounded-4xl bg-green-800 p-6 text-center text-white sm:p-8 lg:text-left">
          <p className="text-xs font-semibold text-yellow-400">{s.kode} · {s.mesin.kode} · poin sementara</p>
          <div className="mt-2 flex flex-col items-center gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div>
              <p className="text-6xl font-bold tracking-tight">{s.totalPoin}<span className="ml-2 text-xl text-yellow-400">poin</span></p>
              <p className="mt-1 text-sm text-white/75">{s.totalItem} item terdeteksi · {berat(s.totalGram)}</p>
            </div>
            <div className={cx('flex items-center gap-2 rounded-2xl px-4 py-2 text-sm font-semibold lg:flex-col lg:gap-0 lg:py-3', sisa <= 20 ? 'bg-st-ditolak text-white' : 'bg-yellow-100 text-green-950')}>
              <Icon name="clock" className="size-4" />
              <span className="text-lg font-bold lg:text-2xl">{durasi(sisa)}</span>
              <span className="text-xs font-medium">tutup otomatis</span>
            </div>
          </div>
        </section>
        <ItemList items={s.items} live />
        <SimulasiMesin sesiId={s.id} mesinKode={s.mesin.kode} wadah={s.mesinWadah} onMasuk={() => { reload(); reloadMesin(); }} />
        {err && <p className="rounded-2xl bg-red-50 p-3 text-sm font-semibold text-st-ditolak">{err}</p>}
        <div className="flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          {s.totalItem === 0 && <Button variant="outline" onClick={tutup} loading={busy}>Batalkan Sesi</Button>}
          <Button arrow size="lg" onClick={tutup} loading={busy} disabled={s.totalItem === 0} className="sm:min-w-56">Selesai Setor</Button>
        </div>
        <p className="text-center text-xs text-muted sm:text-right">Sesi tanpa item akan berstatus KEDALUWARSA</p>
      </div>
    </div>
  );
}

function Hasil({ s, badgeBaru = [] }: { s: SesiDetailData; badgeBaru?: BadgeBaru[] }) {
  const { user } = useAuth();
  const ok = s.status === 'DIVERIFIKASI';
  const tinjau = s.status === 'DITINJAU';
  const tolak = s.status === 'DITOLAK';
  const mutasi = s.mutasi?.[0];
  const HEAD: Record<StatusSesi, [string, string, string]> = {
    DIVERIFIKASI: ['check', 'bg-green-100 text-green-700', 'Setoran terverifikasi!'],
    DITINJAU: ['shield', 'bg-st-ditinjau text-white', 'Setoran sedang ditinjau'],
    DITOLAK: ['x', 'bg-st-ditolak text-white', 'Setoran ditolak'],
    KEDALUWARSA: ['clock', 'bg-surface text-muted', 'Sesi kedaluwarsa'],
    DIBUKA: ['clock', 'bg-blue-50 text-st-dibuka', 'Sesi masih terbuka'],
  };
  const head = HEAD[s.status];
  return (
    <div className="mx-auto grid max-w-5xl gap-5 lg:grid-cols-2">
      <div className="space-y-4">
        <Card className="p-6 text-center sm:p-8">
          <span className={cx('mx-auto grid size-20 animate-pop place-items-center rounded-full ring-8 ring-green-50', head[1])}><Icon name={head[0]} className="size-9" strokeWidth={2.6} /></span>
          <h1 className="mt-5 text-2xl font-bold">{head[2]}</h1>
          {ok && <p className="mt-2 text-5xl font-bold text-green-700">+{s.totalPoin}<span className="ml-1 text-lg">poin</span></p>}
          {tinjau && <p className="mx-auto mt-2 max-w-xs text-sm text-muted">Poin masuk setelah admin menyetujui. Kamu akan melihat hasilnya di riwayat sesi.</p>}
          {tolak && <p className="mx-auto mt-2 max-w-sm text-sm text-muted">{s.alasanTolak}</p>}
          {s.status === 'KEDALUWARSA' && <p className="mt-2 text-sm text-muted">Sesi ditutup tanpa item yang masuk.</p>}
          <div className="mt-3 flex justify-center"><StatusBadge status={s.status} /></div>
        </Card>
        {(tinjau || tolak) && s.alasanTinjauan && (
          <Card className="p-5">
            <p className="font-bold">Kenapa ditinjau?</p>
            {s.alasanTinjauan.split('\n').map((a) => <p key={a} className="mt-2 flex gap-2 text-sm text-muted"><Icon name="alert" className="mt-0.5 size-4 shrink-0 text-st-ditinjau" />{a.replace(/^BR-\d+: /, '')}</p>)}
          </Card>
        )}
        {s.ringkasJenis.length > 0 && (
          <Card className="p-5">
            <ul className="space-y-2.5">
              {s.ringkasJenis.map((r) => <li key={r.kode} className="flex justify-between text-sm"><span className="text-muted">{r.jumlah} × {r.jenis} · {berat(r.gram)}</span><span className="font-semibold">{r.poin} poin</span></li>)}
            </ul>
            {ok && mutasi && (
              <div className="mt-4 flex items-center justify-between border-t border-line pt-4 text-sm">
                <span className="font-semibold">Saldo poin</span>
                <span className="flex items-center gap-2"><span className="text-muted">{angka(mutasi.saldoSetelah - mutasi.jumlah)}</span><Icon name="arrow" className="size-4 text-muted" /><b className="text-xl text-green-700">{angka(mutasi.saldoSetelah)}</b></span>
              </div>
            )}
          </Card>
        )}
        {badgeBaru.map((b) => (
          <Link key={b.id} to="/app/badge" className="flex animate-pop items-center gap-4 rounded-3xl bg-yellow-500 p-4">
            <img src={b.gambar} alt="" className="size-14" />
            <div className="flex-1"><p className="text-xs font-semibold text-green-950/70">Badge baru terbuka</p><p className="text-lg font-bold text-green-950">{b.nama}</p><p className="text-xs text-green-950/70">Cek merchandise yang bisa diklaim</p></div>
            <Icon name="right" className="size-5 text-green-950" />
          </Link>
        ))}
        <div className="grid gap-3">
          {ok && <Button variant="accent" arrow to="/app/voucher">Tukar Voucher Kantin</Button>}
          {tinjau && <Button arrow to="/app/riwayat">Lihat Riwayat Sesi</Button>}
          <Button variant="outline" to="/app">Kembali ke Beranda</Button>
        </div>
        <p className="text-center text-xs text-muted">Saldo saat ini: {angka(user?.saldoPoin)} poin</p>
      </div>
      <div className="space-y-4">
        <Card className="p-5">
          <p className="mb-4 font-bold">Riwayat status</p>
          <LogTimeline log={s.log} pending={tinjau ? 'Keputusan admin: disetujui atau ditolak' : null} />
        </Card>
        <Card className="p-5 text-sm">
          <dl className="grid grid-cols-2 gap-y-2.5">
            <dt className="text-muted">Mesin</dt><dd className="text-right font-semibold">{s.mesin.kode} · {s.mesin.lokasi}</dd>
            <dt className="text-muted">Dibuka</dt><dd className="text-right font-semibold">{waktu(s.dibukaPada)}</dd>
            <dt className="text-muted">Ditutup</dt><dd className="text-right font-semibold">{waktu(s.ditutupPada)}</dd>
            <dt className="text-muted">Total</dt><dd className="text-right font-semibold">{s.totalItem} item · {berat(s.totalGram)}</dd>
          </dl>
        </Card>
        {s.items.length > 0 && <ItemList items={s.items} />}
      </div>
    </div>
  );
}

export default function SesiDetail() {
  const { id } = useParams();
  const nav = useNavigate();
  const [aktif, setAktif] = useState(true);
  const [badgeBaru, setBadgeBaru] = useState<BadgeBaru[]>([]);
  const { data, error, loading, reload } = useApi<Satu<SesiDetailData>>(`/sesi/${id}`, { interval: aktif ? 2000 : 0 });
  const mesin = useApi<Satu<MesinPublik>>(data?.data?.status === 'DIBUKA' ? `/mesin/publik/${data.data.mesin.kode}` : null, { interval: 5000 });
  const prev = useRef<StatusSesi | null>(null);
  const toast = useToast();
  const { refresh } = useAuth();
  const s = data?.data;

  useEffect(() => {
    if (!s) return;
    setAktif(s.status === 'DIBUKA');
    if (prev.current === 'DIBUKA' && s.status !== 'DIBUKA') {
      refresh();
      if (s.log.at(-1)?.catatan?.startsWith('Ditutup otomatis')) toast('Sesi ditutup otomatis oleh sistem');
    }
    prev.current = s.status;
  }, [s, refresh, toast]);

  return (
    <div className="animate-fade">
      <div className="mb-5 flex items-center gap-3">
        <IconButton icon="left" label="Kembali" onClick={() => nav(-1)} />
        <div className="flex-1">
          <h1 className="text-2xl font-bold sm:text-3xl">Sesi Setor</h1>
          {s && <p className="text-sm text-muted">{s.kode} · {s.mesin.lokasi}</p>}
        </div>
        {s && <StatusBadge status={s.status} />}
      </div>
      {error ? <Card><ErrorState error={error} onRetry={reload} /><div className="pb-8 text-center"><Link to="/app/riwayat" className="text-sm font-semibold text-green-700">Ke riwayat</Link></div></Card> : loading || !s ? <Skeleton className="h-96 rounded-4xl" /> : s.status === 'DIBUKA' ? (
        <SesiAktif s={{ ...s, mesinWadah: mesin.data?.data?.wadah || [] }} reload={reload} reloadMesin={mesin.reload} onClosed={setBadgeBaru} />
      ) : <Hasil s={s} badgeBaru={badgeBaru} />}
    </div>
  );
}
