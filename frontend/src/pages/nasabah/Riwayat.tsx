import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../../components/Icon';
import SesiItem from '../../components/SesiItem';
import LogTimeline from '../../components/LogTimeline';
import { Card, Chip, DataState, Input, PageHeader, Pagination, Segmented, Select, StatusBadge, Skeleton, cx } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import { useQueryState } from '../../hooks/useQueryState';
import { qs } from '../../lib/api';
import { angka, relatif, waktu } from '../../lib/format';
import { wasteImg } from '../../lib/constants';
import type { Daftar, Mutasi, Satu, SesiDetail, SesiList } from '../../lib/types';

const STATUS = [['', 'Semua'], ['DIVERIFIKASI', 'Diverifikasi'], ['DITINJAU', 'Ditinjau'], ['DITOLAK', 'Ditolak'], ['KEDALUWARSA', 'Kedaluwarsa']];
type RiwayatQ = { tab: string; status: string; page: string; sort: string; order: string; dari: string; sampai: string; pilih: string; tipe: string };
type SetQ = (patch: Partial<Record<keyof RiwayatQ, string | number>>, opt?: { resetPage?: boolean }) => void;
const DEF: RiwayatQ = { tab: 'sesi', status: '', page: '1', sort: 'dibukaPada', order: 'desc', dari: '', sampai: '', pilih: '', tipe: '' };

function PanelDetail({ id }: { id?: number | string }) {
  const { data, loading, error, reload } = useApi<Satu<SesiDetail>>(id ? `/sesi/${id}` : null);
  const s = data?.data;
  if (!id) return <Card className="hidden p-8 text-center text-sm text-muted lg:block"><img src="/assets/mascot.png" alt="" className="mx-auto mb-3 h-20" />Pilih sesi untuk melihat detail</Card>;
  return (
    <Card className="hidden p-5 lg:block">
      <DataState loading={loading} error={error} onRetry={reload} skeleton={<Skeleton className="h-80" />}>
        {s && (
          <div className="space-y-4">
            <div className="flex items-start justify-between">
              <div><p className="text-xl font-bold">{s.kode}</p><p className="text-xs text-muted">{s.mesin.kode} · {s.mesin.lokasi} · {waktu(s.dibukaPada)}</p></div>
              <StatusBadge status={s.status} />
            </div>
            {s.alasanTinjauan && (
              <div className={cx('rounded-2xl p-3 text-xs', s.status === 'DITOLAK' ? 'bg-red-50 text-st-ditolak' : 'bg-yellow-100 text-green-950')}>
                <p className="mb-1 flex items-center gap-1.5 font-bold"><Icon name="alert" className="size-3.5" />{s.status === 'DITOLAK' ? 'Ditolak admin' : s.status === 'DITINJAU' ? 'Sedang ditinjau admin' : 'Sempat ditinjau'}</p>
                {s.status === 'DITOLAK' && <p className="mb-1 font-semibold">{s.alasanTolak}</p>}
                {s.alasanTinjauan.split('\n').map((a) => <p key={a}>{a}</p>)}
              </div>
            )}
            <div>
              <p className="mb-2 text-xs font-semibold text-muted">Item</p>
              <ul className="space-y-2">
                {s.items.map((it) => {
                  const ok = it.confidence >= it.jenisSampah.minConfidence;
                  return (
                    <li key={it.id} className="flex items-center gap-2 text-sm">
                      <img src={wasteImg(it.jenisSampah.kode)} alt="" className="size-6" />
                      <span className="flex-1">{it.jenisSampah.nama}</span>
                      <span className="text-xs text-muted">{it.beratGram} g</span>
                      <span className={cx('w-16 text-right text-xs font-bold', ok ? 'text-green-700' : 'text-st-ditinjau')}>{ok ? `+${it.poinSaatItu}` : 'ditinjau'}</span>
                    </li>
                  );
                })}
                {!s.items.length && <li className="text-sm text-muted">Tidak ada item.</li>}
              </ul>
            </div>
            <div className="flex justify-between border-t border-line pt-3 text-sm"><span className="text-muted">{s.status === 'DITINJAU' ? 'Poin jika disetujui' : 'Total poin'}</span><b className="text-lg text-green-700">{s.totalPoin} poin</b></div>
            <div className="border-t border-line pt-4"><LogTimeline log={s.log} /></div>
            <Link to={`/app/sesi/${s.id}`} className="block text-center text-sm font-semibold text-green-700">Buka halaman detail</Link>
          </div>
        )}
      </DataState>
    </Card>
  );
}

function Mutasi({ q, setQ }: { q: RiwayatQ; setQ: SetQ }) {
  const { data, loading, error, reload } = useApi<Daftar<Mutasi> & { ringkasan: { masuk: number; keluar: number; saldo: number } }>(`/poin/mutasi${qs({ page: q.page, limit: 10, tipe: q.tipe })}`);
  const r = data?.ringkasan;
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-3 gap-3">
        {([['Poin masuk', r?.masuk, 'text-green-700'], ['Poin keluar', r?.keluar, 'text-st-ditolak'], ['Saldo', r?.saldo, 'text-ink']] as [string, number | undefined, string][]).map(([l, v, c]) => (
          <Card key={l} className="p-4"><p className="text-xs text-muted">{l}</p><p className={cx('mt-1 text-xl font-bold sm:text-2xl', c)}>{v === undefined ? '-' : angka(v)}</p></Card>
        ))}
      </div>
      <div className="flex gap-2">
        {[['', 'Semua'], ['MASUK', 'Masuk'], ['KELUAR', 'Keluar']].map(([v, l]) => <Chip key={l} active={q.tipe === v} onClick={() => setQ({ tipe: v })}>{l}</Chip>)}
      </div>
      <Card className="overflow-hidden">
        <DataState loading={loading} error={error} onRetry={reload} empty={!data?.data?.length} emptyProps={{ title: 'Belum ada mutasi poin' }}>
          <ul className="divide-y divide-line">
            {data?.data?.map((m) => (
              <li key={m.id} className="flex items-center gap-3 px-5 py-3.5">
                <span className={cx('grid size-10 place-items-center rounded-full', m.tipe === 'MASUK' ? 'bg-green-100 text-green-700' : 'bg-red-50 text-st-ditolak')}><Icon name={m.tipe === 'MASUK' ? 'recycle' : 'ticket'} className="size-5" /></span>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold">{m.sesi ? <Link to={`/app/sesi/${m.sesi.id}`} className="hover:underline">{m.keterangan}</Link> : m.keterangan}</p>
                  <p className="text-xs text-muted">{relatif(m.dibuatPada)} · saldo {angka(m.saldoSetelah)}</p>
                </div>
                <span className={cx('font-bold', m.tipe === 'MASUK' ? 'text-green-700' : 'text-st-ditolak')}>{m.tipe === 'MASUK' ? '+' : '−'}{angka(m.jumlah)}</span>
              </li>
            ))}
          </ul>
          <Pagination meta={data?.meta} onPage={(p) => setQ({ page: p })} className="border-t border-line px-5 py-3" />
        </DataState>
      </Card>
    </div>
  );
}

export default function Riwayat() {
  const [q, setQ] = useQueryState(DEF);
  const path = useMemo(() => `/sesi${qs({ status: q.status, page: q.page, limit: 8, sort: q.sort, order: q.order, dari: q.dari, sampai: q.sampai })}`, [q.status, q.page, q.sort, q.order, q.dari, q.sampai]);
  const { data, loading, error, reload } = useApi<Daftar<SesiList>>(q.tab === 'sesi' ? path : null);
  const list = data?.data || [];
  const adaFilter = q.status || q.dari || q.sampai;

  return (
    <div className="animate-fade">
      <PageHeader title="Riwayat" desc={data ? `${data.meta.total} sesi setor${adaFilter ? ' cocok dengan filter' : ''}` : 'Semua setoran dan mutasi poinmu'} actions={<Segmented value={q.tab} onChange={(v) => setQ({ tab: v })} options={[{ value: 'sesi', label: 'Sesi Setor' }, { value: 'mutasi', label: 'Mutasi Poin' }]} className="w-72" />} />
      {q.tab === 'mutasi' ? <Mutasi q={q} setQ={setQ} /> : (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-3">
            <div className="scrollbar-none -mx-4 flex flex-1 gap-2 overflow-x-auto px-4 sm:mx-0 sm:px-0">
              {STATUS.map(([v, l]) => <Chip key={l} active={q.status === v} onClick={() => setQ({ status: v, pilih: '' })}>{l}</Chip>)}
            </div>
            <div className="flex w-full flex-wrap gap-2 sm:w-auto">
              <Input type="date" value={q.dari} onChange={(e) => setQ({ dari: e.target.value })} className="!w-auto !py-2" aria-label="Dari tanggal" />
              <Input type="date" value={q.sampai} onChange={(e) => setQ({ sampai: e.target.value })} className="!w-auto !py-2" aria-label="Sampai tanggal" />
              <Select value={`${q.sort}:${q.order}`} onChange={(e) => { const [sort, order] = e.target.value.split(':'); setQ({ sort, order }); }} className="!py-2" aria-label="Urutkan" options={[{ value: 'dibukaPada:desc', label: 'Terbaru' }, { value: 'dibukaPada:asc', label: 'Terlama' }, { value: 'totalPoin:desc', label: 'Poin terbanyak' }, { value: 'totalGram:desc', label: 'Terberat' }]} />
            </div>
          </div>
          <div className="grid items-start gap-5 lg:grid-cols-[1.5fr_1fr]">
            <Card className="overflow-hidden">
              <DataState loading={loading} error={error} onRetry={reload} empty={!list.length} emptyProps={{ title: adaFilter ? 'Tidak ada sesi untuk filter ini' : 'Belum ada setoran', desc: adaFilter ? 'Coba ubah status atau rentang tanggal.' : 'Scan QR mesin untuk setoran pertamamu.', action: adaFilter ? <button onClick={() => setQ({ status: '', dari: '', sampai: '' })} className="rounded-full border border-green-800 px-4 py-2 text-sm font-semibold text-green-800">Reset Filter</button> : null }}>
                <div className="divide-y divide-line">
                  {list.map((s) => (
                    <div key={s.id}>
                      <div className="lg:hidden"><SesiItem s={s} /></div>
                      <button onClick={() => setQ({ pilih: String(s.id) }, { resetPage: false })} className="hidden w-full text-left lg:block">
                        <div className="pointer-events-none"><SesiItem s={s} to="#" active={String(q.pilih || list[0]?.id) === String(s.id)} /></div>
                      </button>
                    </div>
                  ))}
                </div>
                <Pagination meta={data?.meta} onPage={(p) => setQ({ page: p, pilih: '' }, { resetPage: false })} className="border-t border-line px-5 py-3" />
              </DataState>
            </Card>
            <div className="sticky top-24"><PanelDetail id={q.pilih || list[0]?.id} /></div>
          </div>
        </>
      )}
    </div>
  );
}
