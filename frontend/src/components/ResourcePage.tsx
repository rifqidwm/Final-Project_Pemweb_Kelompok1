import { useEffect, useState, type FormEvent, type ReactNode } from 'react';
import Icon from './Icon';
import { Button, Card, ConfirmModal, DataState, Field, Input, Modal, Pagination, Select, Textarea, cx } from './ui';
import { useApi } from '../hooks/useApi';
import { useToast } from '../hooks/useToast';
import { api, qs, errorField, pesanError } from '../lib/api';
import type { Daftar, FieldErrors, Opsi } from '../lib/types';

export type FormValue = string | number | boolean | null | undefined;
export type FormValues = Record<string, FormValue>;

export type FieldDef =
  | { name: string; label: string; type?: 'text' | 'number' | 'date' | 'textarea'; placeholder?: string; hint?: string; step?: string; full?: boolean }
  | { name: string; label: string; type: 'select'; options: Opsi[]; placeholder?: string; hint?: string; full?: boolean }
  | { name: string; label: string; type: 'checkbox'; full?: boolean }
  | { name: string; label: string; type: 'image'; options: string[]; full?: boolean };

export type Column<T> = { key: string; label: string; sort?: boolean; render?: (item: T) => ReactNode };
type Filter = { key: string; label: string; options: Opsi[] };
type Row = { id: number; nama?: string; kode?: string };

type ResourceProps<T extends Row> = {
  title: string;
  desc?: string;
  endpoint: string;
  columns: Column<T>[];
  fields: FieldDef[] | ((form: FormValues) => FieldDef[]);
  empty: FormValues;
  toForm: (item: T) => FormValues;
  fromForm: (form: FormValues) => FormValues;
  filters?: Filter[];
  sortDefault?: string;
  mobileRow: (item: T) => ReactNode;
  extraActions?: (item: T, reload: () => void) => ReactNode;
  canDelete?: boolean;
};

const teks = (v: FormValue): string => (v === null || v === undefined ? '' : String(v));

function FormField({ f, value, onChange, error }: { f: FieldDef; value: FormValue; onChange: (v: FormValue) => void; error?: string }) {
  if (f.type === 'select') return <Field label={f.label} error={error} hint={f.hint}><Select value={teks(value)} onChange={(e) => onChange(e.target.value)} options={f.options} placeholder={f.placeholder ?? 'Pilih'} error={error} /></Field>;
  if (f.type === 'checkbox') return (
    <label className="flex items-center gap-3 rounded-2xl border border-line px-4 py-3">
      <input type="checkbox" checked={Boolean(value)} onChange={(e) => onChange(e.target.checked)} className="size-4 accent-green-700" />
      <span className="text-sm font-semibold">{f.label}</span>
    </label>
  );
  if (f.type === 'image') return (
    <Field label={f.label} error={error}>
      <div className="grid grid-cols-4 gap-2 sm:grid-cols-6">
        {f.options.map((o) => (
          <button type="button" key={o} onClick={() => onChange(o)} className={cx('grid aspect-square place-items-center rounded-2xl border-2 bg-surface p-1.5', value === o ? 'border-green-700 bg-green-50' : 'border-transparent')} aria-label={o}>
            <img src={o} alt="" className="max-h-full object-contain" />
          </button>
        ))}
      </div>
    </Field>
  );
  if (f.type === 'textarea') return <Field label={f.label} error={error} hint={f.hint}><Textarea value={teks(value)} onChange={(e) => onChange(e.target.value)} error={error} /></Field>;
  return <Field label={f.label} error={error} hint={f.hint}><Input type={f.type || 'text'} step={f.step} value={teks(value)} onChange={(e) => onChange(e.target.value)} placeholder={f.placeholder} error={error} /></Field>;
}

export default function ResourcePage<T extends Row>({ title, desc, endpoint, columns, fields, empty, toForm, fromForm, filters = [], sortDefault = 'id', mobileRow, extraActions, canDelete = true }: ResourceProps<T>) {
  const toast = useToast();
  const [state, setState] = useState<{ q: string; page: number; sort: string; order: 'asc' | 'desc'; f: Record<string, string> }>({ q: '', page: 1, sort: sortDefault, order: 'asc', f: {} });
  const [cari, setCari] = useState('');
  const [edit, setEdit] = useState<T | { id?: undefined } | null>(null);
  const [form, setForm] = useState<FormValues>({});
  const [errors, setErrors] = useState<FieldErrors>({});
  const [pesan, setPesan] = useState('');
  const [busy, setBusy] = useState(false);
  const [hapus, setHapus] = useState<T | null>(null);
  useEffect(() => {
    const t = setTimeout(() => setState((s) => (s.q === cari ? s : { ...s, q: cari, page: 1 })), 300);
    return () => clearTimeout(t);
  }, [cari]);
  const { data, loading, error, reload } = useApi<Daftar<T>>(`${endpoint}${qs({ q: state.q, page: state.page, limit: 10, sort: state.sort, order: state.order, ...state.f })}`);
  const list = data?.data || [];

  const buka = (item: T | null) => {
    setEdit(item || {});
    setForm(item ? toForm(item) : empty);
    setErrors({});
    setPesan('');
  };
  const simpan = async (e: FormEvent) => {
    e.preventDefault();
    if (!edit) return;
    setBusy(true);
    setErrors({});
    setPesan('');
    try {
      const body = fromForm(form);
      const res = edit.id ? await api<{ message: string }>(`${endpoint}/${edit.id}`, { method: 'PUT', body }) : await api<{ message: string }>(endpoint, { method: 'POST', body });
      toast(res.message);
      setEdit(null);
      reload();
    } catch (err) {
      setErrors(errorField(err));
      setPesan(pesanError(err));
    } finally {
      setBusy(false);
    }
  };
  const doHapus = async () => {
    if (!hapus) return;
    setBusy(true);
    try {
      const res = await api<{ message: string }>(`${endpoint}/${hapus.id}`, { method: 'DELETE' });
      toast(res.message);
      reload();
    } catch (err) {
      toast(pesanError(err), 'error');
    } finally {
      setBusy(false);
      setHapus(null);
    }
  };
  const sortBy = (k: string) => setState((s) => ({ ...s, sort: k, order: s.sort === k && s.order === 'asc' ? 'desc' : 'asc' }));
  const fieldList = typeof fields === 'function' ? fields(form) : fields;

  return (
    <section>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div><h2 className="text-xl font-bold">{title}</h2>{desc && <p className="text-sm text-muted">{desc}</p>}</div>
        <Button arrow onClick={() => buka(null)}>Tambah {title.split(' ')[0]}</Button>
      </div>
      <Card className="overflow-hidden">
        <div className="flex flex-wrap gap-2 border-b border-line p-4">
          <div className="relative w-full sm:w-auto sm:min-w-52 sm:flex-1">
            <Icon name="search" className="absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted" />
            <Input value={cari} onChange={(e) => setCari(e.target.value)} placeholder={`Cari ${title.toLowerCase()}`} className="!py-2.5 pl-10" />
          </div>
          {filters.map((fl) => (
            <Select key={fl.key} value={state.f[fl.key] || ''} onChange={(e) => setState((s) => ({ ...s, page: 1, f: { ...s.f, [fl.key]: e.target.value } }))} placeholder={fl.label} options={fl.options} className="!py-2.5" aria-label={fl.label} />
          ))}
        </div>
        <DataState loading={loading} error={error} onRetry={reload} empty={!list.length} emptyProps={{ title: `Belum ada ${title.toLowerCase()}`, desc: state.q ? 'Tidak ada yang cocok dengan pencarian.' : 'Tambahkan data pertama.' }}>
          <div className="hidden overflow-x-auto xl:block">
            <table className="w-full text-sm">
              <thead className="bg-surface text-left text-xs text-muted">
                <tr>
                  {columns.map((c) => (
                    <th key={c.key} className="whitespace-nowrap px-4 py-3 font-semibold">
                      {c.sort ? <button onClick={() => sortBy(c.key)} className={cx('inline-flex items-center gap-1', state.sort === c.key && 'text-green-800')}>{c.label}{state.sort === c.key && <Icon name="down" className={cx('size-3', state.order === 'asc' && 'rotate-180')} />}</button> : c.label}
                    </th>
                  ))}
                  <th className="px-4 py-3 text-right font-semibold">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {list.map((item) => (
                  <tr key={item.id} className="hover:bg-surface/60">
                    {columns.map((c) => <td key={c.key} className="px-4 py-3">{c.render ? c.render(item) : String((item as Record<string, unknown>)[c.key] ?? '')}</td>)}
                    <td className="px-4 py-3">
                      <div className="flex justify-end gap-1">
                        {extraActions?.(item, reload)}
                        <button onClick={() => buka(item)} className="grid size-8 place-items-center rounded-full hover:bg-green-50" aria-label="Ubah" title="Ubah"><Icon name="edit" className="size-4" /></button>
                        {canDelete && <button onClick={() => setHapus(item)} className="grid size-8 place-items-center rounded-full text-st-ditolak hover:bg-red-50" aria-label="Hapus" title="Hapus"><Icon name="trash" className="size-4" /></button>}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <ul className="divide-y divide-line xl:hidden">
            {list.map((item) => (
              <li key={item.id} className="flex items-center gap-3 px-4 py-3">
                <div className="min-w-0 flex-1">{mobileRow(item)}</div>
                <button onClick={() => buka(item)} className="grid size-9 place-items-center rounded-full border border-line" aria-label="Ubah"><Icon name="edit" className="size-4" /></button>
                {canDelete && <button onClick={() => setHapus(item)} className="grid size-9 place-items-center rounded-full border border-line text-st-ditolak" aria-label="Hapus"><Icon name="trash" className="size-4" /></button>}
              </li>
            ))}
          </ul>
          <Pagination meta={data?.meta} onPage={(p) => setState((s) => ({ ...s, page: p }))} className="border-t border-line px-4 py-3" />
        </DataState>
      </Card>

      <Modal open={Boolean(edit)} onClose={() => setEdit(null)} title={`${edit?.id ? 'Ubah' : 'Tambah'} ${title.toLowerCase()}`} wide footer={<><Button variant="outline" onClick={() => setEdit(null)}>Batal</Button><Button form="resource-form" type="submit" loading={busy}>Simpan</Button></>}>
        <form id="resource-form" onSubmit={simpan} noValidate className="grid gap-4 sm:grid-cols-2">
          {fieldList.map((f) => (
            <div key={f.name} className={f.full || f.type === 'image' || f.type === 'textarea' ? 'sm:col-span-2' : undefined}>
              <FormField f={f} value={form[f.name]} error={errors[f.name]} onChange={(v) => { setForm((x) => ({ ...x, [f.name]: v })); setErrors((x) => ({ ...x, [f.name]: undefined })); }} />
            </div>
          ))}
          {pesan && <p className="rounded-2xl bg-red-50 p-3 text-sm font-semibold text-st-ditolak sm:col-span-2" role="alert">{pesan}</p>}
        </form>
      </Modal>
      <ConfirmModal open={Boolean(hapus)} onClose={() => setHapus(null)} onConfirm={doHapus} loading={busy} danger title="Hapus data?" message={`"${hapus?.nama || hapus?.kode}" akan dihapus permanen. Data yang sudah dipakai transaksi tidak bisa dihapus.`} confirmText="Hapus" />
    </section>
  );
}
