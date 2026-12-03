import { useEffect } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/Icon';
import SesiItem from '../../components/SesiItem';
import { Button, Card, DataState, Progress, Skeleton, StatusBadge, cx } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import { useAuth } from '../../hooks/useAuth';
import { angka, berat, tanggal } from '../../lib/format';
import type { BadgeProgres, Daftar, KodeVoucher, RingkasanNasabah, Satu, Statistik, Voucher } from '../../lib/types';

const AKSI = [
  { to: '/app/setor', label: 'Scan', icon: 'qr', primary: true },
  { to: '/app/voucher', label: 'Voucher', icon: 'ticket' },
  { to: '/app/badge', label: 'Badge', icon: 'award' },
  { to: '/app/riwayat', label: 'Riwayat', icon: 'list' },
];

export default function Beranda() {
  const { user, refresh } = useAuth();
  const ring = useApi<Satu<RingkasanNasabah>>('/me/ringkasan', { interval: 20000 });
  const badge = useApi<Daftar<BadgeProgres>>('/badge/progres');
  const kode = useApi<Daftar<KodeVoucher>>('/kode-voucher/saya?status=AKTIF');
  const stat = useApi<Statistik>('/opsi/statistik');
  const vch = useApi<Daftar<Voucher>>('/voucher?limit=50&terjangkau=true');

  useEffect(() => { refresh(); }, [refresh]);

  const d = ring.data?.data;
  const badges = badge.data?.data || [];
  const berikut = badges.filter((b) => !b.dimiliki).sort((a, b) => b.persen - a.persen)[0];
  const dimiliki = badges.filter((b) => b.dimiliki).length;
  const kodeAktif = kode.data?.data || [];
  const bisaTukar = vch.data?.meta?.total ?? 0;
  const maxMinggu = Math.max(1, ...(d?.mingguan || []).map((h) => h.poin));

  if (ring.error) return <Card><DataState error={ring.error} onRetry={ring.reload} /></Card>;

  return (
    <div className="animate-fade space-y-5">
      {d?.sesiAktif && (
        <Link to={`/app/sesi/${d.sesiAktif.id}`} className="flex items-center gap-3 rounded-3xl border border-st-dibuka/30 bg-blue-50 p-4">
          <span className="relative grid size-10 place-items-center rounded-full bg-st-dibuka text-white"><Icon name="qr" className="size-5" /><span className="absolute -right-0.5 -top-0.5 size-3 animate-ping rounded-full bg-st-dibuka" /></span>
          <div className="flex-1"><p className="text-sm font-bold">Sesi {d.sesiAktif.kode} masih terbuka</p><p className="text-xs text-muted">{d.sesiAktif.mesin.lokasi} · lanjutkan atau selesaikan setoran</p></div>
          <Icon name="right" className="size-5 text-st-dibuka" />
        </Link>
      )}

      <div className="grid gap-5 lg:grid-cols-[1.65fr_1fr]">
        <section className="relative overflow-hidden rounded-4xl bg-green-800 p-6 text-white sm:p-8">
                    <img src="/assets/kiosk-front34-c.png" alt="" className="absolute -bottom-6 right-2 hidden h-56 w-auto drop-shadow-xl sm:block lg:right-6 lg:h-64" />
          <img src="/assets/deco-sparkle-1.png" alt="" className="absolute right-44 top-8 hidden w-5 sm:block" />
          <div className="relative sm:max-w-[60%]">
            <div className="flex items-center justify-between gap-3">
              <p className="text-sm text-white/80"><span className="hidden sm:inline">Halo, </span><span className="text-lg font-bold text-white sm:text-base">{user?.nama?.split(' ')[0]}</span><span className="sm:hidden"> · Saldo poin</span></p>
              {bisaTukar > 0 && <span className="rounded-full bg-yellow-500 px-3 py-1 text-xs font-bold text-green-950 sm:hidden">{bisaTukar} voucher bisa ditukar</span>}
            </div>
            <p className="mt-2 text-6xl font-bold tracking-tight">{angka(user?.saldoPoin)}<span className="ml-2 text-xl font-semibold text-yellow-400">poin</span></p>
            <p className="mt-2 hidden text-sm text-white/75 sm:block">{bisaTukar ? `Cukup untuk ${bisaTukar} voucher diskon di mitra kantin.` : 'Setor lagi untuk membuka voucher diskon kantin.'}</p>
            <div className="mt-6 hidden flex-wrap gap-3 sm:flex">
              <Button variant="accent" arrow to="/app/setor">Scan & Setor</Button>
              <Button variant="outline" to="/app/voucher" className="!border-white !bg-transparent !text-white hover:!bg-white/10">Tukar Voucher</Button>
            </div>
            <div className="mt-5 grid grid-cols-3 border-t border-white/20 pt-4 sm:hidden">
              {[[d?.totalSesi ?? '-', 'sesi'], [berat(d?.totalGram), 'disetor'], [dimiliki, 'badge']].map(([v, l]) => (
                <div key={l}><p className="text-xl font-bold">{v}</p><p className="text-xs text-yellow-400">{l}</p></div>
              ))}
            </div>
          </div>
        </section>

        <div className="grid grid-cols-4 gap-3 sm:hidden">
          {AKSI.map((a) => (
            <Link key={a.to} to={a.to} className={cx('flex flex-col items-center gap-1.5 rounded-2xl border py-3 text-xs font-semibold', a.primary ? 'border-yellow-500 bg-yellow-500 text-green-950' : 'border-line bg-white text-ink')}>
              <Icon name={a.icon} className="size-5" />{a.label}
            </Link>
          ))}
        </div>

        <Card className="p-5 sm:p-6">
          <p className="text-xs font-semibold text-muted">Badge berikutnya</p>
          {badge.loading ? <Skeleton className="mt-4 h-24" /> : berikut ? (
            <>
              <div className="mt-3 flex items-center gap-4">
                <img src={berikut.gambar.replace('/badge-', '/lock-')} alt="" className="size-16" />
                <div><p className="text-lg font-bold">{berikut.nama}</p><p className="text-sm text-muted">{berikut.deskripsi}</p></div>
              </div>
              <div className="mt-5 flex justify-between text-xs font-semibold"><span>{angka(berikut.nilai)} dari {angka(berikut.nilaiSyarat)}</span><span className="text-green-700">{Math.round(berikut.persen * 100)}%</span></div>
              <Progress value={berikut.persen * 100} className="mt-2" />
              {berikut.merchandise[0] && <p className="mt-3 text-xs text-muted">Hadiah: {berikut.merchandise.map((m) => m.nama).join(', ')}</p>}
            </>
          ) : (
            <div className="mt-3 flex items-center gap-3"><img src="/assets/badge-pahlawan-hijau.png" alt="" className="size-14" /><p className="text-sm font-semibold">Semua badge sudah terbuka. Keren!</p></div>
          )}
        </Card>
      </div>

      <div className="hidden grid-cols-2 gap-4 sm:grid lg:grid-cols-4">
        {([
          ['Total sesi', d?.totalSesi, `${d?.mingguan?.filter((h) => h.item).length ?? 0} hari aktif minggu ini`, '/assets/ic-riwayat.png'],
          ['Sampah disetor', berat(d?.totalGram), `≈ ${d?.co2Kg ?? 0} kg CO₂ dicegah`, '/assets/ic-mesin.png'],
          ['Poin terkumpul', angka(d?.totalPoin), `${kodeAktif.length} voucher aktif`, '/assets/ic-poin.png'],
          ['Badge', `${dimiliki} / ${badges.length || 6}`, `${badges.filter((b) => b.dimiliki).flatMap((b) => b.merchandise).length} merch bisa diklaim`, '/assets/ic-badge.png'],
        ] as [string, string | number | undefined, string, string][]).map(([l, v, s, img]) => (
          <Card key={l} className="p-5">
            <div className="flex items-start justify-between"><p className="text-xs font-semibold text-muted">{l}</p><img src={img} alt="" className="size-9" /></div>
            {ring.loading ? <Skeleton className="mt-3 h-8 w-20" /> : <p className="mt-2 text-3xl font-bold">{v}</p>}
            <p className="mt-1 text-xs text-muted">{s}</p>
          </Card>
        ))}
      </div>

      <div className="grid gap-5 lg:grid-cols-[1.65fr_1fr]">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between px-5 pt-5">
            <h2 className="font-bold">Sesi terakhir</h2>
            <Link to="/app/riwayat" className="text-xs font-semibold text-green-700">Lihat semua riwayat</Link>
          </div>
          <DataState loading={ring.loading} empty={!d?.terbaru?.length} emptyProps={{ title: 'Belum ada setoran', desc: 'Scan QR di mesin terdekat untuk setoran pertamamu.', action: <Button size="sm" arrow to="/app/setor">Mulai Setor</Button> }}>
            <div className="mt-2 divide-y divide-line">
              {d?.terbaru?.map((s) => <SesiItem key={s.id} s={s} />)}
            </div>
          </DataState>
          {d?.mingguan && (
            <div className="border-t border-line px-5 py-4">
              <p className="mb-3 text-xs font-semibold text-muted">Poin 7 hari terakhir</p>
              <div className="flex h-24 items-end gap-2">
                {d.mingguan.map((h) => (
                  <div key={h.tanggal} className="flex h-full flex-1 flex-col items-center justify-end gap-1">
                    <div className="w-full rounded-t-lg bg-green-600 transition-all" style={{ height: `${(h.poin / maxMinggu) * 75}%`, minHeight: h.poin ? 4 : 2, opacity: h.poin ? 1 : 0.2 }} title={`${h.poin} poin`} />
                    <span className="text-[11px] text-muted">{new Date(h.tanggal).toLocaleDateString('id-ID', { weekday: 'short', timeZone: 'Asia/Jakarta' })}</span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </Card>

        <div className="space-y-5">
          <Link to="/app/voucher?tab=saya" className="block rounded-4xl bg-yellow-500 p-5 transition hover:brightness-105">
            <div className="flex items-center justify-between">
              <p className="text-xs font-semibold text-green-950/75">Voucher aktif</p>
              <span className="rounded-full bg-green-800 px-2.5 py-0.5 text-xs font-bold text-white">{kodeAktif.length} kode</span>
            </div>
            {kodeAktif[0] ? (
              <>
                <p className="mt-2 text-xl font-bold text-green-950">{kodeAktif[0].voucher.nama}</p>
                <p className="mt-1 text-xs text-green-950/75">{kodeAktif[0].voucher.tenant.nama} · Kode {kodeAktif[0].kode}</p>
                <p className="mt-1 text-xs text-green-950/75">Berlaku sampai {tanggal(kodeAktif[0].kedaluwarsaPada)}</p>
              </>
            ) : (
              <div className="mt-2 flex items-center gap-3"><img src="/assets/coupon.png" alt="" className="size-12" /><p className="text-sm font-semibold text-green-950">Belum ada kode aktif. Tukar poinmu jadi diskon kantin.</p></div>
            )}
          </Link>

          <Card className="p-5">
            <h2 className="font-bold">Mesin terdekat</h2>
            <ul className="mt-3 space-y-3">
              {(stat.data?.data?.mesin || []).map((m) => (
                <li key={m.kode} className="flex items-center gap-3">
                  <img src="/assets/ic-lokasi.png" alt="" className="size-8" />
                  <div className="min-w-0 flex-1"><p className="text-sm font-bold">{m.kode}</p><p className="truncate text-xs text-muted">{m.lokasi}</p></div>
                  {m.status === 'NONAKTIF' ? <StatusBadge status="NONAKTIF" /> : <Link to={`/app/setor?mesin=${m.kode}`} className="rounded-full bg-green-100 px-3 py-1 text-xs font-bold text-green-800 hover:bg-green-800 hover:text-white">{m.status === 'PENUH' ? 'Penuh' : 'Setor'}</Link>}
                </li>
              ))}
            </ul>
          </Card>
        </div>
      </div>
    </div>
  );
}
