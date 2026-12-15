import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import Icon from '../../components/Icon';
import { Button, Card, DataState, Input, PageHeader, Pagination, Select, StatusBadge, cx } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import { useQueryState } from '../../hooks/useQueryState';
import { qs } from '../../lib/api';
import { berat, waktu } from '../../lib/format';
import type { Daftar, OpsiResponse, SesiList as SesiListData } from '../../lib/types';

const KOLOM: [string, string, boolean?][] = [
  ['kode', 'Kode', true], ['nasabah', 'Nasabah'], ['mesin', 'Mesin'], ['totalItem', 'Item', true], ['totalGram', 'Berat', true], ['totalPoin', 'Poin', true], ['status', 'Status'], ['dibukaPada', 'Dibuka', true],
];

export default function SesiList({ tinjauan }: { tinjauan: boolean }) {
  const DEF = useMemo(() => ({ q: '', status: tinjauan ? 'DITINJAU' : '', mesinId: '', jenisId: '', dari: '', sampai: '', sort: 'dibukaPada', order: tinjauan ? 'asc' : 'desc', page: '1', limit: '10' }), [tinjauan]);
  const [f, setF] = useQueryState(DEF);
  const [cari, setCari] = useState(f.q);
  const nav = useNavigate();
  const opsi = useApi<OpsiResponse>('/opsi');
  useEffect(() => {
    const t = setTimeout(() => cari !== f.q && setF({ q: cari }), 350);
    return () => clearTimeout(t);
  }, [cari, f.q, setF]);
  const path = `/sesi${qs({ q: f.q, status: tinjauan ? 'DITINJAU' : f.status, mesinId: f.mesinId, jenisId: f.jenisId, dari: f.dari, sampai: f.sampai, sort: f.sort, order: f.order, page: f.page, limit: f.limit })}`;
  const { data, loading, error, reload } = useApi<Daftar<SesiListData>>(path, { interval: tinjauan ? 10000 : 0 });
  const list = data?.data || [];
  const adaFilter = f.q || (!tinjauan && f.status) || f.mesinId || f.jenisId || f.dari || f.sampai;
  const sortBy = (k: string) => setF({ sort: k, order: f.sort === k && f.order === 'desc' ? 'asc' : 'desc' });
  const reset = () => { setCari(''); setF({ q: '', status: DEF.status, mesinId: '', jenisId: '', dari: '', sampai: '' }); };

  return (
    <div className="animate-fade">
      <PageHeader title={tinjauan ? 'Antrean Tinjauan' : 'Sesi Setor'} desc={data ? `${data.meta.total} sesi ${tinjauan ? 'menunggu keputusan admin, terlama di atas' : 'cocok dengan filter'}` : 'Memuat…'} />
      <Card className="mb-4 p-4">
        <div className="grid grid-cols-2 gap-3 xl:grid-cols-[2fr_repeat(5,1fr)]">
          <div className="relative col-span-2 md:col-span-1">
            <Icon name="search" className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input value={cari} onChange={(e) => setCari(e.target.value)} placeholder="Cari kode sesi, nama, NRP, atau mesin" className="pl-10" aria-label="Cari" />
          </div>
          {!tinjauan && <div className="col-span-2 md:col-span-1"><Select value={f.status} onChange={(e) => setF({ status: e.target.value })} placeholder="Status: Semua" options={opsi.data?.statusSesi || []} aria-label="Status" /></div>}
          <Select value={f.mesinId} onChange={(e) => setF({ mesinId: e.target.value })} placeholder="Mesin: Semua" options={opsi.data?.mesin || []} aria-label="Mesin" />
          <Select value={f.jenisId} onChange={(e) => setF({ jenisId: e.target.value })} placeholder="Jenis: Semua" options={opsi.data?.jenisSampah || []} aria-label="Jenis sampah" />
          <Input type="date" value={f.dari} onChange={(e) => setF({ dari: e.target.value })} aria-label="Dari tanggal" />
          <Input type="date" value={f.sampai} onChange={(e) => setF({ sampai: e.target.value })} aria-label="Sampai tanggal" />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
          <span className="text-muted">Urut:</span>
          <Select value={f.sort} onChange={(e) => setF({ sort: e.target.value })} options={opsi.data?.sortSesi || []} className="!w-auto !py-1.5 !text-xs" aria-label="Urutkan" />
          <button onClick={() => setF({ order: f.order === 'desc' ? 'asc' : 'desc' })} className="rounded-full border border-line px-3 py-1.5 font-semibold">{f.order === 'desc' ? 'Terbesar/terbaru dulu' : 'Terkecil/terlama dulu'}</button>
          {adaFilter && <button onClick={reset} className="ml-auto font-semibold text-st-ditolak">Reset filter</button>}
        </div>
      </Card>

      <Card className="overflow-hidden">
        <DataState loading={loading} error={error} onRetry={reload} empty={!list.length} emptyProps={{ title: tinjauan ? 'Antrean kosong' : 'Belum ada sesi untuk filter ini', desc: tinjauan ? 'Semua sesi sudah diputuskan.' : 'Coba ubah status atau rentang tanggal, atau reset semua filter.', action: adaFilter ? <Button size="sm" variant="outline" onClick={reset}>Reset Filter</Button> : null }}>
          <div className="hidden overflow-x-auto xl:block">
            <table className="w-full text-sm">
              <thead className="bg-surface text-left text-xs text-muted">
                <tr>
                  {KOLOM.map(([k, l, s]) => (
                    <th key={k} className="whitespace-nowrap px-4 py-3 font-semibold">
                      {s ? <button onClick={() => sortBy(k)} className={cx('inline-flex items-center gap-1', f.sort === k && 'text-green-800')}>{l}{f.sort === k && <Icon name="down" className={cx('size-3', f.order === 'asc' && 'rotate-180')} />}</button> : l}
                    </th>
                  ))}
                  <th />
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {list.map((s) => (
                  <tr key={s.id} onClick={() => nav(`/admin/sesi/${s.id}`)} className="cursor-pointer hover:bg-green-50/50">
                    <td className="px-4 py-3 font-bold text-green-800">{s.kode}</td>
                    <td className="px-4 py-3"><p className="font-semibold">{s.user.nama}</p><p className="text-xs text-muted">{s.user.departemen?.nama} · {s.user.nrpNip}</p></td>
                    <td className="px-4 py-3"><p>{s.mesin.kode.replace('MSN-', '')}</p><p className="text-xs text-muted">{s.jenis.map((j) => j.nama.split(' ')[0]).join(', ') || '-'}</p></td>
                    <td className="px-4 py-3">{s.totalItem}</td>
                    <td className="px-4 py-3">{berat(s.totalGram)}</td>
                    <td className="px-4 py-3 font-semibold">{s.totalPoin}</td>
                    <td className="px-4 py-3"><StatusBadge status={s.status} /></td>
                    <td className="whitespace-nowrap px-4 py-3 text-muted">{waktu(s.dibukaPada)}</td>
                    <td className="px-4 py-3"><Link to={`/admin/sesi/${s.id}`} onClick={(e) => e.stopPropagation()} className="grid size-8 place-items-center rounded-full bg-surface" aria-label={`Detail ${s.kode}`}><Icon name="right" className="size-4" /></Link></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="divide-y divide-line xl:hidden">
            {list.map((s) => (
              <li key={s.id}><Link to={`/admin/sesi/${s.id}`} className="block px-4 py-3.5">
                <div className="flex items-center justify-between"><b className="text-green-800">{s.kode}</b><StatusBadge status={s.status} /></div>
                <p className="mt-1 text-sm font-semibold">{s.user.nama} <span className="font-normal text-muted">· {s.mesin.kode}</span></p>
                <p className="text-xs text-muted">{s.totalItem} item · {berat(s.totalGram)} · {s.totalPoin} poin · {waktu(s.dibukaPada)}</p>
              </Link></li>
            ))}
          </ul>
          <div className="flex flex-wrap items-center gap-3 border-t border-line px-4 py-3">
            <Pagination meta={data?.meta} onPage={(p) => setF({ page: String(p) }, { resetPage: false })} className="flex-1" />
            <Select value={f.limit} onChange={(e) => setF({ limit: e.target.value })} options={[10, 20, 50].map((n) => ({ value: String(n), label: `${n} / halaman` }))} className="!w-auto !py-1.5 !text-xs" aria-label="Jumlah per halaman" />
          </div>
        </DataState>
      </Card>
    </div>
  );
}
