import { useState } from 'react';
import Icon from '../../components/Icon';
import { Button, Chip, DataState, Modal, Progress, Skeleton, StatusBadge, cx } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import { useToast } from '../../hooks/useToast';
import { api, pesanError } from '../../lib/api';
import { angka, berat, tanggal } from '../../lib/format';
import { lockImg } from '../../lib/constants';
import type { BadgeProgres as BadgeP, Daftar, Klaim, Merchandise, StatusKlaim } from '../../lib/types';

type MerchItem = Merchandise & { klaim: Klaim | null; badge: BadgeP };
type FilterKlaim = '' | StatusKlaim;

const FILTER_KLAIM: [FilterKlaim, string][] = [['', 'Semua'], ['DIAJUKAN', 'Diajukan'], ['SIAP_DIAMBIL', 'Siap diambil'], ['DIAMBIL', 'Diambil'], ['DITOLAK', 'Ditolak']];
// Urutan tampil: yang perlu ditindaklanjuti (siap diambil) paling atas, lalu diajukan, diambil, ditolak.
const URUT_KLAIM: Record<StatusKlaim, number> = { SIAP_DIAMBIL: 0, DIAJUKAN: 1, DIAMBIL: 2, DITOLAK: 3 };
const urutMerch = (m: MerchItem): number => (m.klaim ? URUT_KLAIM[m.klaim.status] : 4);

const satuan = (b: BadgeP, n: number): string => (b.tipeSyarat === 'TOTAL_GRAM_JENIS' ? berat(n) : b.tipeSyarat === 'MINGGU_AKTIF' ? `${n} minggu` : b.tipeSyarat === 'HARI_BERTURUT' ? `${n} hari` : `${angka(n)} item`);

export default function Badge() {
  const toast = useToast();
  const { data, loading, error, reload } = useApi<Daftar<BadgeP>>('/badge/progres');
  const [pilih, setPilih] = useState<MerchItem | null>(null);
  const [busy, setBusy] = useState(false);
  const [err, setErr] = useState('');
  const [filter, setFilter] = useState<FilterKlaim>('');
  const badges = data?.data || [];
  const terbuka = badges.filter((b) => b.dimiliki).length;
  // Merchandise yang sudah diklaim naik ke atas katalog.
  const merch: MerchItem[] = badges.flatMap((b) => b.merchandise.map((m) => ({ ...m, badge: b }))).sort((a, b) => urutMerch(a) - urutMerch(b));
  const diklaim = merch
    .filter((m) => m.klaim)
    .sort((a, b) => urutMerch(a) - urutMerch(b) || new Date(b.klaim!.dibuatPada).getTime() - new Date(a.klaim!.dibuatPada).getTime());
  const jumlah = (s: FilterKlaim) => (s ? diklaim.filter((m) => m.klaim!.status === s).length : diklaim.length);
  const klaimTampil = filter ? diklaim.filter((m) => m.klaim!.status === filter) : diklaim;

  const klaim = async () => {
    if (!pilih) return;
    setBusy(true);
    setErr('');
    try {
      const res = await api<{ message: string }>(`/merch/${pilih.id}/klaim`, { method: 'POST' });
      toast(res.message);
      setPilih(null);
      reload();
    } catch (e) {
      setErr(pesanError(e));
      reload();
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="animate-fade space-y-8">
      <section className="relative overflow-hidden rounded-4xl bg-green-800 p-6 text-white sm:p-8">
        <img src="/assets/deco-sparkle-1.png" alt="" className="absolute right-40 top-8 hidden w-6 sm:block" />
        <img src="/assets/mascot.png" alt="" className="absolute -bottom-2 right-6 h-28 w-auto sm:h-40 lg:right-16" />
        <div className="relative max-w-lg pr-24 sm:pr-0">
          {loading ? <Skeleton className="h-10 w-60 bg-white/20" /> : <h1 className="text-2xl font-bold sm:text-4xl">{terbuka} dari {badges.length} badge terbuka</h1>}
          <p className="mt-2 text-sm text-white/75">Setiap badge membuka satu merchandise resmi ITS. Klaim lalu ambil di Sekretariat Bank Sampah ITS.</p>
          <Progress value={badges.length ? (terbuka / badges.length) * 100 : 0} tone="yellow" track="bg-white/20" className="mt-5 max-w-xs" />
        </div>
      </section>

      <DataState loading={loading} error={error} onRetry={reload} skeleton={<div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">{Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-48 rounded-3xl" />)}</div>}>
        {diklaim.length > 0 && (
          <section>
            <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
              <h2 className="text-xl font-bold">Klaim saya</h2>
              <p className="text-xs text-muted">Ambil di Sekretariat Bank Sampah ITS saat status <b>Siap diambil</b></p>
            </div>
            <div className="-mx-1 mb-4 flex gap-2 overflow-x-auto px-1 pb-1">
              {FILTER_KLAIM.map(([v, l]) => (
                <Chip key={l} active={filter === v} onClick={() => setFilter(v)}>{l} <span className="ml-1 opacity-70">{jumlah(v)}</span></Chip>
              ))}
            </div>
            {klaimTampil.length ? (
              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                {klaimTampil.map((m) => (
                  <article key={m.id} className="card flex items-start gap-4 p-4">
                    <div className="grid size-16 shrink-0 place-items-center rounded-2xl bg-yellow-100 p-2">
                      <img src={m.gambar} alt="" className="size-full object-contain" loading="lazy" />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="font-bold leading-tight">{m.nama}</p>
                        <StatusBadge status={m.klaim!.status} className="shrink-0" />
                      </div>
                      <p className="mt-1 flex items-center gap-1 text-xs text-green-700"><Icon name="award" className="size-3.5" />Badge {m.badge.nama}</p>
                      <p className="mt-0.5 text-xs text-muted">Diklaim {tanggal(m.klaim!.dibuatPada)}</p>
                      {m.klaim!.catatan && <p className={cx('mt-2 text-xs', m.klaim!.status === 'DITOLAK' ? 'text-st-ditolak' : 'text-muted')}>{m.klaim!.status === 'DITOLAK' ? 'Alasan: ' : ''}{m.klaim!.catatan}</p>}
                    </div>
                  </article>
                ))}
              </div>
            ) : (
              <p className="rounded-3xl border border-dashed border-line p-6 text-center text-sm text-muted">Tidak ada klaim dengan status ini.</p>
            )}
          </section>
        )}

        <section>
          <h2 className="mb-4 text-xl font-bold">Koleksi badge</h2>
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
            {badges.map((b) => (
              <div key={b.id} className={cx('flex flex-col items-center rounded-3xl border p-4 text-center', b.dimiliki ? 'border-green-600 bg-green-50' : 'border-line bg-white')}>
                <img src={b.dimiliki ? b.gambar : lockImg(b.gambar)} alt="" className="size-20" />
                <p className="mt-2 text-sm font-bold">{b.nama}</p>
                <p className="text-xs text-muted">{b.deskripsi}</p>
                <div className="mt-auto w-full pt-3">
                  {b.dimiliki ? (
                    <span className="rounded-full bg-green-100 px-2.5 py-1 text-xs font-bold text-green-800">Terbuka {tanggal(b.diraihPada, { year: undefined })}</span>
                  ) : (
                    <>
                      <Progress value={b.persen * 100} className="h-1.5" />
                      <p className="mt-1.5 text-xs text-muted">{satuan(b, b.nilai)} / {satuan(b, b.nilaiSyarat)}</p>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>

        <section>
          <div className="mb-4 flex flex-wrap items-end justify-between gap-2">
            <h2 className="text-xl font-bold">Katalog merchandise ITS</h2>
            <p className="text-xs text-muted">Sumber: Katalog ITS Merch 2025</p>
          </div>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {merch.map((m) => {
              const st = m.klaim && m.klaim.status !== 'DITOLAK' ? m.klaim.status : null;
              const bisa = m.badge.dimiliki && !st && m.stok > 0;
              return (
                <article key={m.id} className="card flex flex-col overflow-hidden">
                  <div className={cx('aspect-[4/3] overflow-hidden p-4', m.badge.dimiliki ? 'bg-yellow-100' : 'bg-surface')}>
                    <img src={m.gambar} alt={m.nama} className={cx('size-full object-contain', !m.badge.dimiliki && 'opacity-60 grayscale-[40%]')} loading="lazy" />
                  </div>
                  <div className="flex flex-1 flex-col p-4">
                    <p className="font-bold leading-tight">{m.nama}</p>
                    <p className="mt-1 flex items-center gap-1 text-xs text-green-700"><Icon name="award" className="size-3.5" />Badge {m.badge.nama}</p>
                    <div className="mt-auto flex items-center justify-between gap-2 pt-3">
                      <span className={cx('text-xs', m.stok ? 'text-muted' : 'font-semibold text-st-ditolak')}>{m.stok ? `Stok ${m.stok}` : 'Stok habis'}</span>
                      {st ? <StatusBadge status={st} /> : bisa ? (
                        <Button size="sm" variant="accent" onClick={() => { setErr(''); setPilih(m); }}>Klaim</Button>
                      ) : <span className="rounded-full bg-surface px-3 py-1 text-xs font-semibold text-muted">{m.badge.dimiliki ? 'Habis' : 'Terkunci'}</span>}
                    </div>
                    {m.klaim?.status === 'DITOLAK' && <p className="mt-2 text-xs text-st-ditolak">Klaim sebelumnya ditolak: {m.klaim.catatan}</p>}
                    {m.klaim?.status === 'SIAP_DIAMBIL' && m.klaim.catatan && <p className="mt-2 text-xs text-muted">{m.klaim.catatan}</p>}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      </DataState>

      <Modal open={Boolean(pilih)} onClose={() => setPilih(null)} title="Klaim merchandise" footer={<><Button variant="outline" onClick={() => setPilih(null)}>Batal</Button><Button arrow variant="accent" loading={busy} onClick={klaim}>Klaim {pilih?.nama}</Button></>}>
        {pilih && (
          <div className="space-y-4">
            <div className="flex items-center gap-4 rounded-3xl bg-yellow-100 p-4">
              <img src={pilih.gambar} alt="" className="size-20 object-contain" />
              <div><p className="text-lg font-bold">{pilih.nama}</p><p className="text-sm text-muted">Dari badge {pilih.badge.nama} · stok {pilih.stok}</p></div>
            </div>
            <p className="text-sm text-muted">Setiap merchandise hanya bisa diklaim sekali. Admin akan menyiapkan barang dan mengubah status menjadi <b>Siap diambil</b>.</p>
            {err && <p className="rounded-2xl bg-red-50 p-3 text-sm font-semibold text-st-ditolak" role="alert">{err}</p>}
          </div>
        )}
      </Modal>
    </div>
  );
}
