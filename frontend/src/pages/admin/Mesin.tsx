import { useState, type FormEvent } from 'react';
import Icon from '../../components/Icon';
import { Button, Card, ConfirmModal, DataState, Field, IconButton, Input, Modal, PageHeader, Pagination, Select, StatusBadge, cx } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import { useToast } from '../../hooks/useToast';
import { useMedia } from '../../hooks/useMedia';
import { api, qs, errorField, pesanError } from '../../lib/api';
import { berat } from '../../lib/format';
import { wasteImg } from '../../lib/constants';
import type { Daftar, FieldErrors, Mesin as MesinData, Opsi, OpsiResponse, Satu, StatusMesin } from '../../lib/types';

type JenisOpsi = OpsiResponse['jenisSampah'][number];
type WadahForm = { pakai: boolean; kapasitas: number | string; terisi: number; persen: number; id?: number };
type MesinSimpan = MesinData & { apiKey?: string };
type Pilihan = MesinData | { id?: undefined; wadah?: undefined; kode?: undefined };
type Aksi = '' | 'simpan' | 'key' | 'kosong' | 'hapus';
type FormMesinProps = {
  mesin: MesinData | null;
  jenis: JenisOpsi[];
  statusOpsi: Opsi[];
  onSaved: (m: MesinData, tetap?: boolean) => void;
  onClose: (hapus: boolean) => void;
  onKey: (kode: string, apiKey: string) => void;
};

const rataRata = (m: MesinData): number => (m.wadah.length ? Math.round(m.wadah.reduce((a, w) => a + w.persen, 0) / m.wadah.length) : 0);

function FormMesin({ mesin, jenis, statusOpsi, onSaved, onClose, onKey }: FormMesinProps) {
  const toast = useToast();
  const awal: Record<number, WadahForm> = Object.fromEntries(jenis.map((j): [number, WadahForm] => {
    const w = mesin?.wadah?.find((x) => x.jenisSampahId === j.value);
    return [j.value, { pakai: Boolean(w) || !mesin?.id, kapasitas: w?.kapasitasGram ?? 20000, terisi: w?.terisiGram ?? 0, persen: w?.persen ?? 0, id: w?.id }];
  }));
  const [form, setForm] = useState<{ kode: string; lokasi: string; status: StatusMesin }>({ kode: mesin?.kode || '', lokasi: mesin?.lokasi || '', status: mesin?.status || 'AKTIF' });
  const [wadah, setWadah] = useState(awal);
  const [errors, setErrors] = useState<FieldErrors>({});
  const [pesan, setPesan] = useState('');
  const [busy, setBusy] = useState<Aksi>('');
  const [hapus, setHapus] = useState(false);

  const dipakai = jenis.filter((j) => wadah[j.value]?.pakai);
  const errWadah = (jid: number) => {
    const i = dipakai.findIndex((j) => j.value === jid);
    return errors[`wadah.${i}.kapasitasGram`] || errors[`wadah.${i}.jenisSampahId`];
  };

  const simpan = async (e: FormEvent) => {
    e.preventDefault();
    setBusy('simpan');
    setErrors({});
    setPesan('');
    try {
      const body = { ...form, kode: form.kode.toUpperCase().trim(), wadah: dipakai.map((j) => ({ jenisSampahId: j.value, kapasitasGram: Number(wadah[j.value]?.kapasitas) })) };
      const res = mesin?.id ? await api<Satu<MesinSimpan>>(`/mesin/${mesin.id}`, { method: 'PUT', body }) : await api<Satu<MesinSimpan>>('/mesin', { method: 'POST', body });
      toast(res.message ?? 'Mesin disimpan');
      if (res.data.apiKey) onKey(res.data.kode, res.data.apiKey);
      onSaved(res.data);
    } catch (err) {
      setErrors(errorField(err));
      setPesan(pesanError(err));
    } finally {
      setBusy('');
    }
  };

  const panggil = async (jenisAksi: Exclude<Aksi, '' | 'simpan'>, path: string, body?: object) => {
    if (!mesin) return;
    setBusy(jenisAksi);
    try {
      const res = await api<{ message: string; data?: MesinData & { apiKey?: string } }>(path, { method: jenisAksi === 'hapus' ? 'DELETE' : 'POST', body });
      toast(res.message);
      if (jenisAksi === 'key' && res.data?.apiKey) onKey(mesin.kode, res.data.apiKey);
      if (jenisAksi === 'hapus') onClose(true);
      else onSaved(res.data?.kode ? res.data : mesin, jenisAksi !== 'key');
    } catch (err) {
      toast(pesanError(err), 'error');
    } finally {
      setBusy('');
      setHapus(false);
    }
  };

  return (
    <form onSubmit={simpan} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Kode mesin" error={errors.kode} hint="Format MSN-XXX-00"><Input value={form.kode} onChange={(e) => { setForm({ ...form, kode: e.target.value }); setErrors({ ...errors, kode: undefined }); }} error={errors.kode} placeholder="MSN-BIO-05" className="uppercase" /></Field>
        <Field label="Status" error={errors.status}><Select value={form.status} onChange={(e) => setForm({ ...form, status: e.target.value as StatusMesin })} options={statusOpsi} /></Field>
      </div>
      <Field label="Lokasi" error={errors.lokasi}><Input value={form.lokasi} onChange={(e) => { setForm({ ...form, lokasi: e.target.value }); setErrors({ ...errors, lokasi: undefined }); }} error={errors.lokasi} placeholder="Lobi Gedung ..." /></Field>
      <div>
        <p className="mb-2 text-sm font-semibold">Kapasitas wadah per jenis</p>
        {errors.wadah && <p className="mb-2 text-xs font-semibold text-st-ditolak">{errors.wadah}</p>}
        <div className="space-y-2">
          {jenis.map((j) => {
            const w = wadah[j.value];
            const er = w.pakai ? errWadah(j.value) : null;
            return (
              <div key={j.value}>
                <div className={cx('flex items-center gap-3 rounded-2xl border px-3 py-2', er ? 'border-st-ditolak' : 'border-line')}>
                  <input type="checkbox" checked={w.pakai} onChange={(e) => setWadah({ ...wadah, [j.value]: { ...w, pakai: e.target.checked } })} className="size-4 accent-green-700" aria-label={`Pakai wadah ${j.label}`} />
                  <img src={wasteImg(j.kode)} alt="" className="size-7" />
                  <span className="flex-1 text-sm">{j.label}{w.id ? <span className="block text-xs text-muted">terisi {berat(w.terisi)} · {w.persen}%</span> : null}</span>
                  <div className="relative w-32">
                    <Input type="number" value={w.kapasitas} disabled={!w.pakai} onChange={(e) => setWadah({ ...wadah, [j.value]: { ...w, kapasitas: e.target.value } })} className="!py-2 pr-7 text-right" aria-label={`Kapasitas ${j.label}`} />
                    <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-muted">g</span>
                  </div>
                </div>
                {er && <p className="mt-1 flex items-center gap-1 text-xs font-semibold text-st-ditolak"><Icon name="alert" className="size-3.5" />{er}</p>}
              </div>
            );
          })}
        </div>
      </div>
      {mesin?.id && (
        <div className="flex items-center justify-between gap-3 rounded-2xl bg-green-50 px-4 py-3 text-xs">
          <span className="flex items-center gap-2 text-green-800"><Icon name="key" className="size-4" />API key disimpan dalam bentuk hash</span>
          <Button type="button" size="sm" variant="outline" loading={busy === 'key'} onClick={() => panggil('key', `/mesin/${mesin.id}/api-key`)}>Buat ulang</Button>
        </div>
      )}
      {pesan && <p className="rounded-2xl bg-red-50 p-3 text-sm font-semibold text-st-ditolak" role="alert">{pesan}</p>}
      <div className="flex flex-wrap gap-2 border-t border-line pt-4">
        {mesin?.id && <Button type="button" variant="outline" loading={busy === 'kosong'} onClick={() => panggil('kosong', `/mesin/${mesin.id}/kosongkan`, {})}>Kosongkan Wadah</Button>}
        {mesin?.id && <Button type="button" variant="ghost" className="text-st-ditolak" onClick={() => setHapus(true)}>Hapus</Button>}
        <span className="flex-1" />
        <Button type="button" variant="outline" onClick={() => onClose(false)}>Batal</Button>
        <Button type="submit" loading={busy === 'simpan'}>Simpan</Button>
      </div>
      <ConfirmModal open={hapus} onClose={() => setHapus(false)} onConfirm={() => panggil('hapus', `/mesin/${mesin?.id}`)} danger loading={busy === 'hapus'} title={`Hapus ${mesin?.kode}?`} message="Mesin yang sudah punya riwayat sesi tidak bisa dihapus. Ubah statusnya ke NONAKTIF." confirmText="Hapus" />
    </form>
  );
}

export default function Mesin() {
  const [f, setF] = useState<{ q: string; status: string; page: number }>({ q: '', status: '', page: 1 });
  const { data, loading, error, reload } = useApi<Daftar<MesinData>>(`/mesin${qs({ ...f, limit: 10 })}`, { interval: 15000 });
  const opsi = useApi<OpsiResponse>('/opsi');
  const [pilih, setPilih] = useState<Pilihan | null>(null);
  const [kunci, setKunci] = useState<{ kode: string; apiKey: string } | null>(null);
  const lebar = useMedia('(min-width: 1280px)');
  const list = data?.data || [];
  const jenis = (opsi.data?.jenisSampah || []).filter((j) => j.aktif || pilih?.wadah?.some((w) => w.jenisSampahId === j.value));
  const tutup = () => setPilih(null);
  const panel = pilih && opsi.data && (
    <FormMesin key={pilih.id || 'baru'} mesin={pilih.id ? (pilih as MesinData) : null} jenis={jenis} statusOpsi={opsi.data.statusMesin} onKey={(kode, apiKey) => setKunci({ kode, apiKey })}
      onSaved={(m, tetap = true) => { reload(); setPilih(tetap ? m : null); }} onClose={(hapus) => { if (hapus) reload(); tutup(); }} />
  );

  return (
    <div className="animate-fade">
      <PageHeader title="Mesin & Wadah" desc="Kelola titik mesin, kapasitas wadah per jenis sampah, dan API key mesin." actions={<Button arrow onClick={() => setPilih({})}>Tambah Mesin</Button>} />
      <div className="grid items-start gap-5 xl:grid-cols-[1.4fr_1fr]">
        <Card className="overflow-hidden">
          <div className="flex flex-wrap gap-2 border-b border-line p-4">
            <div className="relative min-w-48 flex-1"><Icon name="search" className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" /><Input value={f.q} onChange={(e) => setF({ ...f, q: e.target.value, page: 1 })} placeholder="Cari kode atau lokasi" className="!py-2.5 pl-10" /></div>
            <Select value={f.status} onChange={(e) => setF({ ...f, status: e.target.value, page: 1 })} placeholder="Status: Semua" options={opsi.data?.statusMesin || []} className="!py-2.5" />
          </div>
          <DataState loading={loading} error={error} onRetry={reload} empty={!list.length} emptyProps={{ title: 'Belum ada mesin', action: <Button size="sm" onClick={() => setPilih({})}>Tambah Mesin</Button> }}>
            <ul className="divide-y divide-line">
              {list.map((m) => (
                <li key={m.id}>
                  <button onClick={() => setPilih(m)} className={cx('flex w-full items-center gap-3 px-4 py-4 text-left sm:gap-4 sm:px-5 transition hover:bg-surface', pilih?.id === m.id && 'bg-green-50')}>
                    <img src="/assets/ic-mesin.png" alt="" className="size-9 shrink-0 sm:size-10" />
                    <div className="min-w-0 flex-1">
                      <p className="truncate whitespace-nowrap font-bold text-green-800">{m.kode}</p>
                      <p className="truncate text-xs text-muted">{m.lokasi} · {m.wadah.length} wadah · {m._count?.sesi ?? 0} sesi</p>
                      <div className="mt-2 flex gap-1.5">
                        {m.wadah.map((w) => <span key={w.id} title={`${w.jenisSampah.nama} ${w.persen}%`} className="h-1.5 flex-1 overflow-hidden rounded-full bg-line"><span className={cx('block h-full rounded-full', w.persen >= 80 ? 'bg-yellow-500' : 'bg-green-600')} style={{ width: `${w.persen}%` }} /></span>)}
                      </div>
                    </div>
                    <div className="flex shrink-0 flex-col items-end gap-1.5">
                      <StatusBadge status={m.status} />
                      <span className="whitespace-nowrap text-xs text-muted">rata-rata {rataRata(m)}%</span>
                    </div>
                    <Icon name="edit" className="hidden size-4 shrink-0 text-muted sm:block" />
                  </button>
                </li>
              ))}
            </ul>
            <Pagination meta={data?.meta} onPage={(p) => setF({ ...f, page: p })} className="border-t border-line px-5 py-3" />
          </DataState>
        </Card>
        {pilih && lebar && (
          <Card className="sticky top-6 p-5">
            <div className="mb-4 flex items-center justify-between"><h2 className="text-lg font-bold">{pilih.id ? `Edit ${pilih.kode}` : 'Tambah mesin'}</h2><IconButton icon="x" label="Tutup" className="size-9" onClick={tutup} /></div>
            {panel}
          </Card>
        )}
        {!pilih && lebar && (
          <Card className="sticky top-6 overflow-hidden text-center">
            <div className="bg-green-800 pt-6"><img src="/assets/kiosk-side.png" alt="" className="mx-auto h-56 w-auto" /></div>
            <div className="p-6">
              <p className="font-bold">Pilih mesin untuk diedit</p>
              <p className="mt-1 text-sm text-muted">Ubah lokasi, status, kapasitas wadah, kosongkan wadah, atau buat ulang API key.</p>
            </div>
          </Card>
        )}
      </div>
      <Modal open={Boolean(pilih) && !lebar} onClose={tutup} title={pilih?.id ? `Edit ${pilih.kode}` : 'Tambah mesin'} wide>{panel}</Modal>
      <Modal open={Boolean(kunci)} onClose={() => setKunci(null)} title={`API key ${kunci?.kode}`} footer={<Button onClick={() => { if (kunci) navigator.clipboard?.writeText(kunci.apiKey); setKunci(null); }}>Salin & Tutup</Button>}>
        <p className="text-sm text-muted">Simpan key ini di firmware mesin. Key hanya ditampilkan sekali.</p>
        <code className="mt-3 block break-all rounded-2xl bg-green-900 p-4 text-sm text-yellow-400">{kunci?.apiKey}</code>
        <p className="mt-3 text-xs text-muted">Mesin mengirim item ke <code>POST /api/mesin/{kunci?.kode}/item</code> dengan header <code>X-API-Key</code>.</p>
      </Modal>
    </div>
  );
}
