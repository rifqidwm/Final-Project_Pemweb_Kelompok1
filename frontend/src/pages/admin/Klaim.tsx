import { useState } from 'react';
import { Button, Card, Chip, DataState, Field, Modal, PageHeader, Pagination, StatusBadge, Textarea } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import { useToast } from '../../hooks/useToast';
import { useQueryState } from '../../hooks/useQueryState';
import { api, qs, errorField, pesanError } from '../../lib/api';
import { relatif } from '../../lib/format';
import type { Daftar, FieldErrors, KlaimAdmin, StatusKlaim } from '../../lib/types';

type Aksi = { k: KlaimAdmin; status: StatusKlaim };
const DEF_Q = { status: '', page: '1' };

const STATUS: [string, string][] = [['', 'Semua'], ['DIAJUKAN', 'Diajukan'], ['SIAP_DIAMBIL', 'Siap diambil'], ['DIAMBIL', 'Diambil'], ['DITOLAK', 'Ditolak']];

export default function Klaim() {
  const toast = useToast();
  const [q, setQ] = useQueryState(DEF_Q);
  const { data, loading, error, reload } = useApi<Daftar<KlaimAdmin>>(`/klaim-merch${qs({ status: q.status, page: q.page, limit: 10 })}`);
  const [aksi, setAksi] = useState<Aksi | null>(null);
  const [catatan, setCatatan] = useState('');
  const [err, setErr] = useState<FieldErrors>({});
  const [busy, setBusy] = useState(false);

  const kirim = async (klaim: KlaimAdmin, status: StatusKlaim, note?: string) => {
    setBusy(true);
    setErr({});
    try {
      const res = await api<{ message: string }>(`/klaim-merch/${klaim.id}`, { method: 'PATCH', body: { status, catatan: note } });
      toast(res.message);
      setAksi(null);
      reload();
    } catch (e) {
      setErr({ ...errorField(e), form: pesanError(e) });
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="animate-fade">
      <PageHeader title="Klaim Merchandise" desc="Alur: Diajukan → Siap diambil → Diambil. Penolakan mengembalikan stok." />
      <div className="scrollbar-none mb-4 flex gap-2 overflow-x-auto">{STATUS.map(([v, l]) => <Chip key={l} active={q.status === v} onClick={() => setQ({ status: v })}>{l}</Chip>)}</div>
      <Card className="overflow-hidden">
        <DataState loading={loading} error={error} onRetry={reload} empty={!data?.data?.length} emptyProps={{ title: 'Belum ada klaim' }}>
          <ul className="divide-y divide-line">
            {data?.data?.map((k) => (
              <li key={k.id} className="flex flex-wrap items-center gap-4 px-5 py-4">
                <img src={k.merchandise.gambar} alt="" className="size-14 rounded-2xl bg-yellow-100 object-contain p-1" />
                <div className="min-w-48 flex-1">
                  <p className="font-bold">{k.merchandise.nama}</p>
                  <p className="text-xs text-muted">{k.user.nama} · {k.user.nrpNip} · badge {k.merchandise.badge.nama} · {relatif(k.dibuatPada)}</p>
                  {k.catatan && <p className="mt-1 text-xs text-muted">Catatan: {k.catatan}</p>}
                </div>
                <StatusBadge status={k.status} />
                <div className="flex gap-2">
                  {k.status === 'DIAJUKAN' && <><Button size="sm" variant="outline" onClick={() => { setAksi({ k, status: 'DITOLAK' }); setCatatan(''); setErr({}); }}>Tolak</Button><Button size="sm" onClick={() => { setAksi({ k, status: 'SIAP_DIAMBIL' }); setCatatan('Ambil di Sekretariat Bank Sampah ITS, Gedung Riset Center lt. 1'); setErr({}); }}>Siapkan</Button></>}
                  {k.status === 'SIAP_DIAMBIL' && <Button size="sm" variant="accent" loading={busy} onClick={() => kirim(k, 'DIAMBIL')}>Tandai Diambil</Button>}
                </div>
              </li>
            ))}
          </ul>
          <Pagination meta={data?.meta} onPage={(p) => setQ({ page: String(p) }, { resetPage: false })} className="border-t border-line px-5 py-3" />
        </DataState>
      </Card>
      <Modal open={Boolean(aksi)} onClose={() => setAksi(null)} title={aksi?.status === 'DITOLAK' ? 'Tolak klaim' : 'Siapkan merchandise'} footer={<><Button variant="outline" onClick={() => setAksi(null)}>Batal</Button><Button variant={aksi?.status === 'DITOLAK' ? 'danger' : 'primary'} loading={busy} onClick={() => { if (aksi) kirim(aksi.k, aksi.status, catatan); }}>{aksi?.status === 'DITOLAK' ? 'Tolak Klaim' : 'Siap Diambil'}</Button></>}>
        <Field label={aksi?.status === 'DITOLAK' ? 'Alasan penolakan (wajib)' : 'Catatan untuk nasabah'} error={err.catatan}>
          <Textarea value={catatan} onChange={(e) => { setCatatan(e.target.value); setErr({}); }} error={err.catatan} />
        </Field>
        {err.form && !err.catatan && <p className="mt-3 text-sm font-semibold text-st-ditolak">{err.form}</p>}
      </Modal>
    </div>
  );
}
