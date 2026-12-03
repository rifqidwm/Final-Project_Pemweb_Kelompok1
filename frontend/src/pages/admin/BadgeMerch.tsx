import ResourcePage, { type FieldDef, type FormValues } from '../../components/ResourcePage';
import { PageHeader, Segmented } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import { useQueryState } from '../../hooks/useQueryState';
import type { Badge, Merchandise, OpsiResponse } from '../../lib/types';

const DEF_Q = { tab: 'badge' };

const BADGE_IMG = ['pemburu-botol', 'raja-kardus', 'setor-4-minggu', 'sahabat-kertas', 'pahlawan-hijau', 'hijau-seminggu'].map((b) => `/assets/badge-${b}.png`);
const MERCH_IMG = ['tumbler-arizona', 'totebag', 'topi', 'mug-zoled', 'jersey', 'tumbler-sakura', 'lanyard', 'mug-aruna', 'ganci', 'payung', 'flashdisk'].map((m) => `/assets/merch-${m}.png`);

export default function BadgeMerch() {
  const [q, setQ] = useQueryState(DEF_Q);
  const opsi = useApi<OpsiResponse>('/opsi');
  const o: Partial<OpsiResponse> = opsi.data ?? {};
  const tipeLabel = Object.fromEntries((o.tipeSyarat || []).map((t) => [t.value, t.label]));
  return (
    <div className="animate-fade">
      <PageHeader title="Badge & Merchandise" desc="Syarat badge dievaluasi otomatis setiap setoran terverifikasi. Badge diberikan sekali per nasabah (BR-10)." actions={<Segmented value={q.tab} onChange={(v) => setQ({ tab: v })} options={[{ value: 'badge', label: 'Badge' }, { value: 'merch', label: 'Merchandise' }]} className="w-72" />} />
      {q.tab === 'merch' ? (
        <ResourcePage<Merchandise>
          key="merch"
          title="Merchandise"
          endpoint="/admin/merch"
          filters={[{ key: 'badgeId', label: 'Badge: Semua', options: o.badge || [] }]}
          columns={[
            { key: 'nama', label: 'Merchandise', sort: true, render: (m) => <span className="flex items-center gap-3"><img src={m.gambar} alt="" className="size-12 rounded-xl bg-yellow-100 object-contain p-1" /><b>{m.nama}</b></span> },
            { key: 'badge', label: 'Syarat badge', render: (m) => m.badge?.nama },
            { key: 'stok', label: 'Stok', sort: true, render: (m) => <span className={m.stok ? 'font-semibold' : 'font-semibold text-st-ditolak'}>{m.stok || 'Habis'}</span> },
            { key: 'klaim', label: 'Diklaim', render: (m) => m._count?.klaim ?? 0 },
          ]}
          mobileRow={(m) => <span className="flex items-center gap-3"><img src={m.gambar} alt="" className="size-11 rounded-xl bg-yellow-100 object-contain p-1" /><span><b>{m.nama}</b><span className="block text-xs text-muted">{m.badge?.nama} · stok {m.stok}</span></span></span>}
          empty={{ nama: '', gambar: MERCH_IMG[0], stok: 10, badgeId: '' }}
          toForm={(m) => ({ nama: m.nama, gambar: m.gambar, stok: m.stok, badgeId: String(m.badgeId) })}
          fromForm={(f) => f}
          fields={[
            { name: 'nama', label: 'Nama merchandise' },
            { name: 'badgeId', label: 'Syarat badge', type: 'select', options: o.badge || [] },
            { name: 'stok', label: 'Stok', type: 'number', hint: 'Klaim mengurangi stok (BR-11)' },
            { name: 'gambar', label: 'Gambar', type: 'image', options: MERCH_IMG },
          ]}
        />
      ) : (
        <ResourcePage<Badge>
          key="badge"
          title="Badge"
          endpoint="/badge"
          columns={[
            { key: 'nama', label: 'Badge', sort: true, render: (b) => <span className="flex items-center gap-3"><img src={b.gambar} alt="" className="size-11" /><span><b>{b.nama}</b><span className="block text-xs text-muted">{b.kode}</span></span></span> },
            { key: 'deskripsi', label: 'Deskripsi' },
            { key: 'tipeSyarat', label: 'Syarat', render: (b) => <span className="text-xs">{tipeLabel[b.tipeSyarat]}{b.jenisSampah ? ` · ${b.jenisSampah.nama}` : ''} ≥ <b>{b.nilaiSyarat}</b></span> },
            { key: 'users', label: 'Diraih', render: (b) => `${b._count?.users ?? 0} nasabah` },
          ]}
          mobileRow={(b) => <span className="flex items-center gap-3"><img src={b.gambar} alt="" className="size-10" /><span><b>{b.nama}</b><span className="block text-xs text-muted">{b.deskripsi}</span></span></span>}
          empty={{ kode: '', nama: '', deskripsi: '', gambar: BADGE_IMG[0], tipeSyarat: 'TOTAL_ITEM', jenisSampahId: '', nilaiSyarat: 10 }}
          toForm={(b) => ({ kode: b.kode, nama: b.nama, deskripsi: b.deskripsi, gambar: b.gambar, tipeSyarat: b.tipeSyarat, jenisSampahId: b.jenisSampahId ? String(b.jenisSampahId) : '', nilaiSyarat: b.nilaiSyarat })}
          fromForm={(f) => ({ ...f, kode: String(f.kode ?? '').toUpperCase().trim(), jenisSampahId: String(f.tipeSyarat ?? '').endsWith('_JENIS') ? f.jenisSampahId : '' })}
          fields={(f: FormValues): FieldDef[] => [
            { name: 'kode', label: 'Kode', placeholder: 'PEMBURU_BOTOL' },
            { name: 'nama', label: 'Nama badge' },
            { name: 'deskripsi', label: 'Deskripsi', full: true },
            { name: 'tipeSyarat', label: 'Tipe syarat', type: 'select', options: o.tipeSyarat || [] },
            ...(String(f.tipeSyarat ?? '').endsWith('_JENIS') ? [{ name: 'jenisSampahId', label: 'Jenis sampah', type: 'select', options: o.jenisSampah || [] } satisfies FieldDef] : []),
            { name: 'nilaiSyarat', label: f.tipeSyarat === 'TOTAL_GRAM_JENIS' ? 'Nilai syarat (gram)' : 'Nilai syarat', type: 'number' },
            { name: 'gambar', label: 'Gambar', type: 'image', options: BADGE_IMG },
          ]}
        />
      )}
    </div>
  );
}
