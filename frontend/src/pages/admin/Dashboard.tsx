import { Link } from 'react-router-dom';
import Icon from '../../components/Icon';
import { Card, DataState, Input, PageHeader, Select, Skeleton, StatCard, cx } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import { useQueryState } from '../../hooks/useQueryState';
import { qs } from '../../lib/api';
import { STATUS_SESI } from '../../lib/constants';
import { angka, berat, jam, relatif } from '../../lib/format';
import type { Dashboard as DashboardData, OpsiResponse, Satu, StatusKode, StatusSesi } from '../../lib/types';

const KODE_STATUS: StatusKode[] = ['AKTIF', 'DIPAKAI', 'KEDALUWARSA'];

const ORDER: StatusSesi[] = ['DIVERIFIKASI', 'DITINJAU', 'DITOLAK', 'KEDALUWARSA', 'DIBUKA'];

export default function Dashboard() {
  const [f, setF] = useQueryState({ dari: '', sampai: '', mesinId: '' });
  const filter = qs({ dari: f.dari, sampai: f.sampai, mesinId: f.mesinId });
  const { data, loading, error, reload } = useApi<Satu<DashboardData>>(`/dashboard/ringkasan${filter}`, { interval: 10000 });
  const opsi = useApi<OpsiResponse>('/opsi');
  const d = data?.data;
  const totalStatus = d?.perStatus.reduce((a, s) => a + s.jumlah, 0) || 0;
  const maxJenis = Math.max(1, ...(d?.perJenis || []).map((j) => j.gram));
  const maxHari = Math.max(1, ...(d?.harian || []).map((h) => h.sesi));
  const maxTenant = Math.max(1, ...(d?.voucherPerTenant || []).map((t) => t.dipakai));
  const ambil = (s: StatusSesi) => d?.perStatus.find((p) => p.status === s) ?? { status: s, jumlah: 0, poin: 0, item: 0, gram: 0 };
  const link = (status: StatusSesi) => `/admin/sesi${qs({ status, dari: f.dari, sampai: f.sampai, mesinId: f.mesinId })}`;

  return (
    <div className="animate-fade">
      <PageHeader
        title="Dashboard Monitoring"
        desc="Ringkasan setoran, poin, dan kondisi mesin. Rekap dihitung dari seluruh data yang cocok dengan filter."
        actions={(
          <>
            <span className="flex items-center gap-1.5 rounded-full bg-green-100 px-3 py-2 text-xs font-semibold text-green-800"><span className="size-2 animate-pulse rounded-full bg-green-600" />Diperbarui otomatis · 10 dtk{d && ` · ${jam(d.diperbarui)}`}</span>
            <Input type="date" value={f.dari} onChange={(e) => setF({ dari: e.target.value })} className="!w-auto !bg-white !py-2" aria-label="Dari tanggal" />
            <Input type="date" value={f.sampai} onChange={(e) => setF({ sampai: e.target.value })} className="!w-auto !bg-white !py-2" aria-label="Sampai tanggal" />
            <Select value={f.mesinId} onChange={(e) => setF({ mesinId: e.target.value })} placeholder="Semua mesin" options={opsi.data?.mesin || []} className="!bg-white !py-2" aria-label="Mesin" />
          </>
        )}
      />
      <DataState loading={loading} error={error} onRetry={reload} skeleton={<div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">{Array.from({ length: 8 }).map((_, i) => <Skeleton key={i} className="h-36 rounded-3xl" />)}</div>}>
        {d && (
          <div className="space-y-5">
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
              <StatCard label="Total sesi" value={angka(d.kartu.totalSesi)} sub={`${d.kartu.sesiHariIni} sesi hari ini`} icon="list" />
              <StatCard label="Sampah terverifikasi" value={berat(d.kartu.totalGramTerverifikasi)} sub={`${d.perJenis.filter((j) => j.item).length} jenis · ${d.perMesin.filter((m) => m.sesi).length} mesin`} icon="recycle" />
              <StatCard label="Poin diterbitkan / ditukar" value={`${angka(d.kartu.poinBeredar)} / ${angka(d.kartu.poinDitukar)}`} sub={`${d.kartu.poinBeredar ? Math.round((d.kartu.poinDitukar / d.kartu.poinBeredar) * 100) : 0}% poin sudah ditukar`} icon="bolt" />
              <Link to="/admin/tinjauan"><StatCard tone="dark" label="Antrean tinjauan" value={`${d.kartu.menungguTinjauan} sesi`} sub={d.antreanTinjauan[0] ? `Terlama sejak ${relatif(d.antreanTinjauan[0].dibukaPada)}` : 'Tidak ada antrean'} icon="shield" className="h-full transition hover:bg-green-700" /></Link>
            </div>

            <div className="grid gap-5 xl:grid-cols-2">
              <Card className="p-5">
                <div className="flex items-center justify-between"><h2 className="font-bold">Sesi per status</h2><span className="text-xs text-muted">{totalStatus} sesi</span></div>
                <div className="mt-4 flex h-3 overflow-hidden rounded-full bg-line">
                  {ORDER.map((s) => { const x = ambil(s); return x.jumlah ? <div key={s} style={{ width: `${(x.jumlah / totalStatus) * 100}%`, backgroundColor: STATUS_SESI[s].color }} title={`${s}: ${x.jumlah}`} /> : null; })}
                </div>
                <ul className="mt-4 space-y-1">
                  {ORDER.map((s) => { const x = ambil(s); return (
                    <li key={s}><Link to={link(s)} className="flex items-center gap-3 rounded-xl px-2 py-1.5 text-sm hover:bg-surface">
                      <span className="size-2.5 rounded-full" style={{ backgroundColor: STATUS_SESI[s].color }} />
                      <span className="flex-1 font-medium">{STATUS_SESI[s].label}</span>
                      <span className="font-bold">{x.jumlah}</span>
                      <span className="w-10 text-right text-xs text-muted">{totalStatus ? Math.round((x.jumlah / totalStatus) * 100) : 0}%</span>
                    </Link></li>
                  ); })}
                </ul>
              </Card>
              <Card className="p-5">
                <div className="flex items-center justify-between"><h2 className="font-bold">Sampah terverifikasi per jenis</h2><span className="text-xs text-muted">Total {berat(d.kartu.totalGramTerverifikasi)}</span></div>
                <div className="mt-4 flex h-52 items-end gap-3 sm:gap-5">
                  {d.perJenis.map((j) => (
                    <div key={j.id} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
                      <span className="text-xs font-semibold text-muted">{(j.gram / 1000).toFixed(1)}</span>
                      <div className={cx('w-full max-w-14 rounded-t-xl transition-all', j.gram === maxJenis ? 'bg-green-800' : 'bg-green-500')} style={{ height: `${(j.gram / maxJenis) * 80}%`, minHeight: 4 }} title={`${j.item} item · ${berat(j.gram)}`} />
                      <span className="truncate text-xs text-muted">{j.nama.split(' ')[0]}</span>
                    </div>
                  ))}
                </div>
                <p className="mt-2 text-right text-xs text-muted">dalam kg</p>
              </Card>
            </div>

            <div className="grid gap-5 xl:grid-cols-[1.3fr_1fr_1fr]">
              <Card className="overflow-hidden p-5">
                <div className="flex items-center justify-between"><h2 className="font-bold">Isi wadah per mesin</h2><span className="rounded-full bg-yellow-100 px-2.5 py-1 text-xs font-semibold text-st-ditinjau">{d.kartu.mesinPenuh} mesin perlu dikosongkan</span></div>
                <div className="mt-4 space-y-4">
                  {d.perMesin.map((m) => (
                    <Link key={m.id} to="/admin/mesin" className="block rounded-2xl border border-line p-3 hover:border-green-600">
                      <div className="mb-2 flex justify-between text-sm"><b>{m.kode}</b><span className="text-xs text-muted">{m.lokasi} · {m.sesi} sesi</span></div>
                      <div className="grid grid-cols-5 gap-2">
                        {m.wadah.map((w) => (
                          <div key={w.id}>
                            <p className="truncate text-[11px] text-muted">{w.jenis.split(' ')[0]}</p>
                            <p className={cx('text-xs font-bold', w.persen >= 80 && 'text-st-ditinjau')}>{w.persen}%</p>
                            <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-line"><div className={cx('h-full rounded-full', w.persen >= 80 ? 'bg-yellow-500' : 'bg-green-600')} style={{ width: `${w.persen}%` }} /></div>
                          </div>
                        ))}
                      </div>
                    </Link>
                  ))}
                </div>
                <p className="mt-3 flex items-center gap-1.5 text-xs text-muted"><span className="size-2 rounded-full bg-yellow-500" />Wadah di atas 80% perlu dikosongkan</p>
              </Card>
              <Card className="p-5">
                <h2 className="font-bold">Voucher terpakai per tenant</h2>
                <ul className="mt-4 space-y-4">
                  {d.voucherPerTenant.map((t) => (
                    <li key={t.id}>
                      <div className="flex justify-between text-sm"><span>{t.nama}</span><b>{t.dipakai} voucher</b></div>
                      <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-line"><div className="h-full rounded-full bg-yellow-500" style={{ width: `${(t.dipakai / maxTenant) * 100}%` }} /></div>
                    </li>
                  ))}
                </ul>
                <div className="mt-5 grid grid-cols-3 gap-2 border-t border-line pt-4 text-center">
                  {KODE_STATUS.map((s) => <div key={s}><p className="text-lg font-bold">{d.kodeVoucher[s] || 0}</p><p className="text-[11px] text-muted">{STATUS_SESI[s].label}</p></div>)}
                </div>
              </Card>
              <Card className="p-5">
                <h2 className="font-bold">Leaderboard departemen</h2>
                <ol className="mt-4 space-y-3">
                  {d.leaderboard.map((l, i) => (
                    <li key={l.nama} className="flex items-center gap-3 text-sm">
                      <span className={cx('grid size-7 place-items-center rounded-lg text-xs font-bold', i === 0 ? 'bg-yellow-500 text-green-950' : 'bg-surface text-muted')}>{i + 1}</span>
                      <span className="flex-1">{l.nama}</span>
                      <b>{berat(l.gram)}</b>
                    </li>
                  ))}
                  {!d.leaderboard.length && <li className="text-sm text-muted">Belum ada data.</li>}
                </ol>
                <div className="mt-5 border-t border-line pt-4">
                  <p className="text-xs font-semibold text-muted">Klaim merchandise</p>
                  <p className="mt-1 text-sm"><Link to="/admin/klaim" className="font-bold text-green-700">{d.klaimMerch.DIAJUKAN || 0} diajukan</Link> · {d.klaimMerch.SIAP_DIAMBIL || 0} siap diambil · {d.klaimMerch.DIAMBIL || 0} diambil</p>
                </div>
              </Card>
            </div>

            <div className="grid gap-5 xl:grid-cols-[1.6fr_1fr]">
              <Card className="p-5">
                <div className="flex items-center justify-between"><h2 className="font-bold">Sesi 14 hari terakhir</h2><span className="text-xs text-muted">{d.harian.reduce((a, h) => a + h.sesi, 0)} sesi</span></div>
                <div className="mt-4 flex h-40 items-end gap-1.5">
                  {d.harian.map((h) => (
                    <div key={h.tanggal} className="flex h-full flex-1 flex-col items-center justify-end gap-1" title={`${h.sesi} sesi · ${berat(h.gram)}`}>
                      <span className="text-[11px] font-semibold text-muted">{h.sesi || ''}</span>
                      <div className="w-full rounded-t-md bg-green-600" style={{ height: `${(h.sesi / maxHari) * 85}%`, minHeight: 2, opacity: h.sesi ? 1 : 0.25 }} />
                      <span className="text-[10px] text-muted">{new Date(h.tanggal).toLocaleDateString('id-ID', { day: 'numeric', timeZone: 'Asia/Jakarta' })}</span>
                    </div>
                  ))}
                </div>
              </Card>
              <Card className="overflow-hidden">
                <div className="flex items-center justify-between px-5 pt-5"><h2 className="font-bold">Antrean tinjauan</h2><Link to="/admin/tinjauan" className="text-xs font-semibold text-green-700">Lihat semua</Link></div>
                {d.antreanTinjauan.length ? (
                  <ul className="mt-2 divide-y divide-line">
                    {d.antreanTinjauan.map((s) => (
                      <li key={s.id}><Link to={`/admin/sesi/${s.id}`} className="flex items-center gap-3 px-5 py-3 hover:bg-surface">
                        <span className="grid size-9 place-items-center rounded-full bg-yellow-100 text-st-ditinjau"><Icon name="shield" className="size-4" /></span>
                        <div className="min-w-0 flex-1"><p className="text-sm font-bold">{s.kode} · {s.mesin.kode}</p><p className="truncate text-xs text-muted">{s.user.nama} · {relatif(s.dibukaPada)}</p></div>
                        <Icon name="right" className="size-4 text-muted" />
                      </Link></li>
                    ))}
                  </ul>
                ) : <p className="px-5 py-8 text-center text-sm text-muted">Tidak ada sesi yang menunggu.</p>}
              </Card>
            </div>
          </div>
        )}
      </DataState>
    </div>
  );
}
