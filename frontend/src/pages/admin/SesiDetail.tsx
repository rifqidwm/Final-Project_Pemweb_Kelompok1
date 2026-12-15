import { useState, type FormEvent } from 'react';
import { Link, useParams } from 'react-router-dom';
import Icon from '../../components/Icon';
import LogTimeline from '../../components/LogTimeline';
import { Button, Card, ConfirmModal, ErrorState, Field, Skeleton, StatusBadge, Textarea, cx } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import { useToast } from '../../hooks/useToast';
import { api, errorField, pesanError } from '../../lib/api';
import type { FieldErrors } from '../../lib/types';
import { angka, berat, waktu } from '../../lib/format';
import { wasteImg } from '../../lib/constants';
import type { Satu, SesiDetail as SesiDetailData } from '../../lib/types';

export default function AdminSesiDetail() {
  const { id } = useParams();
  const toast = useToast();
  const { data, loading, error, reload } = useApi<Satu<SesiDetailData>>(`/sesi/${id}`, { interval: 8000 });
  const [alasan, setAlasan] = useState('');
  const [errs, setErrs] = useState<FieldErrors>({});
  const [pesan, setPesan] = useState('');
  const [busy, setBusy] = useState('');
  const [konfirmasi, setKonfirmasi] = useState(false);
  const s = data?.data;

  if (error) return <Card><ErrorState error={error} onRetry={reload} /></Card>;
  if (loading || !s) return <Skeleton className="h-[70vh] rounded-3xl" />;

  const poinJikaSetuju = s.items.reduce((a, i) => a + i.poinSaatItu, 0);
  const tinjau = s.status === 'DITINJAU';

  const aksi = async (jenis: 'setujui' | 'tolak') => {
    setBusy(jenis);
    setPesan('');
    setErrs({});
    try {
      const res = jenis === 'setujui'
        ? await api<{ message: string }>(`/sesi/${s.id}/setujui`, { method: 'POST' })
        : await api<{ message: string }>(`/sesi/${s.id}/tolak`, { method: 'POST', body: { alasan } });
      toast(res.message);
      setKonfirmasi(false);
      setAlasan('');
      reload();
    } catch (e) {
      setErrs(errorField(e));
      setPesan(pesanError(e));
      setKonfirmasi(false);
      reload();
    } finally {
      setBusy('');
    }
  };

  const tolak = (e: FormEvent) => {
    e.preventDefault();
    aksi('tolak');
  };

  return (
    <div className="animate-fade">
      <nav className="mb-2 flex items-center gap-1.5 text-xs text-muted"><Link to={tinjau ? '/admin/tinjauan' : '/admin/sesi'} className="hover:text-green-800">{tinjau ? 'Tinjauan' : 'Sesi Setor'}</Link><Icon name="right" className="size-3" /><span className="font-semibold text-ink">{s.kode}</span></nav>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3"><h1 className="text-3xl font-bold">{s.kode}</h1><StatusBadge status={s.status} /></div>
        {tinjau && (
          <div className="flex flex-wrap gap-2">
            <Button variant="danger" onClick={() => document.getElementById('alasan')?.focus()}>Tolak Sesi</Button>
            <Button arrow onClick={() => setKonfirmasi(true)}>Setujui & Beri {poinJikaSetuju} Poin</Button>
          </div>
        )}
      </div>
      {pesan && <p className="mb-4 rounded-2xl bg-red-50 p-4 text-sm font-semibold text-st-ditolak" role="alert">{pesan}</p>}

      <div className="grid items-start gap-5 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-5">
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between px-5 pt-5"><h2 className="font-bold">Item terdeteksi</h2><span className="text-xs text-muted">{s.totalItem} item · {berat(s.totalGram)}</span></div>
            <ul className="mt-3 divide-y divide-line border-t border-line sm:hidden">
              {s.items.map((it, i) => {
                const ok = it.confidence >= it.jenisSampah.minConfidence;
                return (
                  <li key={it.id} className={cx('flex items-center gap-3 px-5 py-3', !ok && 'bg-yellow-100/40')}>
                    <span className="w-5 shrink-0 text-xs text-muted">{i + 1}</span>
                    <img src={wasteImg(it.jenisSampah.kode)} alt="" className="size-8 shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold">{it.jenisSampah.nama}</p>
                      <p className="text-xs text-muted">{it.beratGram} g · <span className={ok ? undefined : 'font-semibold text-st-ditinjau'}>yakin {Math.round(it.confidence * 100)}%{ok ? '' : ' · rendah'}</span></p>
                    </div>
                    <span className={cx('shrink-0 text-sm font-semibold', ok ? 'text-green-700' : 'text-muted')}>+{it.poinSaatItu}</span>
                  </li>
                );
              })}
              {!s.items.length && <li className="px-5 py-8 text-center text-sm text-muted">Tidak ada item di sesi ini.</li>}
            </ul>
            <div className="mt-3 hidden overflow-x-auto sm:block">
              <table className="w-full min-w-[560px] text-sm">
                <thead className="bg-surface text-left text-xs text-muted"><tr><th className="px-5 py-2.5">#</th><th className="px-3 py-2.5">Jenis</th><th className="px-3 py-2.5">Berat</th><th className="px-3 py-2.5">Keyakinan</th><th className="px-5 py-2.5 text-right">Poin saat itu</th></tr></thead>
                <tbody className="divide-y divide-line">
                  {s.items.map((it, i) => {
                    const ok = it.confidence >= it.jenisSampah.minConfidence;
                    return (
                      <tr key={it.id} className={cx(!ok && 'bg-yellow-100/40')}>
                        <td className="px-5 py-3 text-muted">{i + 1}</td>
                        <td className="px-3 py-3"><span className="flex items-center gap-2 font-semibold"><img src={wasteImg(it.jenisSampah.kode)} alt="" className="size-7" />{it.jenisSampah.nama}</span></td>
                        <td className="px-3 py-3">{it.beratGram} g</td>
                        <td className="px-3 py-3">
                          <div className="flex items-center gap-2">
                            <div className="h-1.5 w-24 overflow-hidden rounded-full bg-line"><div className={cx('h-full rounded-full', ok ? 'bg-green-600' : 'bg-st-ditinjau')} style={{ width: `${it.confidence * 100}%` }} /></div>
                            <span className={cx('text-xs', ok ? 'text-muted' : 'font-semibold text-st-ditinjau')}>{Math.round(it.confidence * 100)}%{ok ? '' : ' · rendah'}</span>
                          </div>
                        </td>
                        <td className={cx('px-5 py-3 text-right font-semibold', ok ? 'text-green-700' : 'text-muted')}>+{it.poinSaatItu}</td>
                      </tr>
                    );
                  })}
                  {!s.items.length && <tr><td colSpan={5} className="px-5 py-8 text-center text-muted">Tidak ada item di sesi ini.</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="flex flex-wrap justify-between gap-2 border-t border-line px-5 py-3 text-xs">
              <span className="text-muted">Poin dikunci saat item terdeteksi (BR-06). Item berkeyakinan rendah baru dihitung jika admin menyetujui.</span>
              <span className="font-bold text-green-700">{tinjau ? `Total jika disetujui: ${poinJikaSetuju} poin` : `Total poin: ${s.totalPoin}`}</span>
            </div>
          </Card>
          <Card className="p-5">
            <h2 className="mb-4 font-bold">Log status</h2>
            <LogTimeline log={s.log} pending={tinjau ? 'Menunggu keputusan admin' : null} />
          </Card>
        </div>

        <div className="space-y-5">
          {s.alasanTinjauan && (
            <div className="rounded-3xl border border-yellow-500/50 bg-yellow-100 p-5">
              <p className="flex items-center gap-2 font-bold"><Icon name="alert" className="size-4 text-st-ditinjau" />Alasan sistem</p>
              {s.alasanTinjauan.split('\n').map((a) => <p key={a} className="mt-2 text-sm text-green-950/80">{a}</p>)}
            </div>
          )}
          {s.status === 'DITOLAK' && <div className="rounded-3xl border border-st-ditolak/30 bg-red-50 p-5"><p className="font-bold text-st-ditolak">Alasan penolakan</p><p className="mt-1 text-sm">{s.alasanTolak}</p></div>}
          <Card className="p-5">
            <h2 className="mb-3 font-bold">Info sesi</h2>
            <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-2.5 text-sm">
              {[['Nasabah', s.user.nama], ['NRP/NIP', s.user.nrpNip], ['Departemen', s.user.departemen?.nama || '-'], ['Email', s.user.email], ['Saldo nasabah', `${angka(s.user.saldoPoin)} poin`], ['Mesin', `${s.mesin.kode} · ${s.mesin.lokasi}`], ['Dibuka', waktu(s.dibukaPada)], ['Ditutup', waktu(s.ditutupPada)]].map(([k, v]) => (
                <div key={k} className="contents"><dt className="text-muted">{k}</dt><dd className="truncate text-right font-semibold">{v}</dd></div>
              ))}
            </dl>
          </Card>
          {tinjau && (
            <Card className="p-5">
              <h2 className="font-bold">Tolak sesi</h2>
              <form onSubmit={tolak} className="mt-3 space-y-3" noValidate>
                <Field label="Alasan penolakan" error={errs.alasan} hint="Wajib diisi. Alasan akan terlihat oleh nasabah.">
                  <Textarea id="alasan" value={alasan} onChange={(e) => { setAlasan(e.target.value); setErrs({}); }} error={errs.alasan} placeholder="Contoh: kardus basah, tidak diterima pengepul" />
                </Field>
                <div className="flex gap-2">
                  <Button type="button" variant="outline" onClick={() => { setAlasan(''); setErrs({}); }}>Batal</Button>
                  <Button type="submit" variant="danger" loading={busy === 'tolak'}>Tolak Sesi</Button>
                </div>
              </form>
            </Card>
          )}
        </div>
      </div>
      <ConfirmModal open={konfirmasi} onClose={() => setKonfirmasi(false)} onConfirm={() => aksi('setujui')} loading={busy === 'setujui'} title="Setujui sesi?" message={`${poinJikaSetuju} poin akan dikreditkan ke ${s.user.nama}, tercatat di mutasi poin dan log status. Aksi ini tidak bisa dibatalkan.`} confirmText={`Setujui & Beri ${poinJikaSetuju} Poin`} />
    </div>
  );
}
