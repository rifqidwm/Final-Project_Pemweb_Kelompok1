import ResourcePage from '../../components/ResourcePage';
import { PageHeader } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import { wasteImg } from '../../lib/constants';
import type { JenisSampah as Jenis, OpsiResponse } from '../../lib/types';

export default function JenisSampah() {
  const opsi = useApi<OpsiResponse>('/opsi');
  const kategori = opsi.data?.kategoriSampah || [];
  return (
    <div className="animate-fade">
      <PageHeader title="Jenis Sampah" desc="Atur poin per item dan ambang keyakinan deteksi. Poin yang sudah tercatat di item tidak ikut berubah (BR-06)." />
      <ResourcePage<Jenis>
        title="Jenis sampah"
        endpoint="/jenis-sampah"
        sortDefault="id"
        filters={[{ key: 'aktif', label: 'Status: Semua', options: [{ value: 'true', label: 'Aktif' }, { value: 'false', label: 'Nonaktif' }] }, { key: 'kategori', label: 'Kategori: Semua', options: kategori }]}
        columns={[
          { key: 'nama', label: 'Jenis', sort: true, render: (j) => <span className="flex items-center gap-3"><img src={wasteImg(j.kode)} alt="" className="size-9" /><span><b>{j.nama}</b><span className="block text-xs text-muted">{j.kode}</span></span></span> },
          { key: 'kategori', label: 'Kategori' },
          { key: 'poinPerItem', label: 'Poin / item', sort: true, render: (j) => <b className="text-green-700">{j.poinPerItem}</b> },
          { key: 'minConfidence', label: 'Ambang keyakinan', render: (j) => `${Math.round(j.minConfidence * 100)}%` },
          { key: 'aktif', label: 'Status', render: (j) => <span className={j.aktif ? 'font-semibold text-green-700' : 'text-muted'}>{j.aktif ? 'Aktif' : 'Nonaktif'}</span> },
        ]}
        mobileRow={(j) => <span className="flex items-center gap-3"><img src={wasteImg(j.kode)} alt="" className="size-9" /><span><b>{j.nama}</b><span className="block text-xs text-muted">{j.poinPerItem} poin · ambang {Math.round(j.minConfidence * 100)}%</span></span></span>}
        empty={{ kode: '', nama: '', kategori: '', poinPerItem: 5, minConfidence: 0.7, aktif: true }}
        toForm={(j) => ({ kode: j.kode, nama: j.nama, kategori: j.kategori, poinPerItem: j.poinPerItem, minConfidence: j.minConfidence, aktif: j.aktif })}
        fromForm={(f) => ({ ...f, kode: String(f.kode ?? '').toUpperCase().trim() })}
        fields={[
          { name: 'kode', label: 'Kode', placeholder: 'BOTOL', hint: '3-10 huruf kapital, dipakai mesin IoT' },
          { name: 'nama', label: 'Nama', placeholder: 'Botol Plastik' },
          { name: 'kategori', label: 'Kategori', type: 'select', options: kategori },
          { name: 'poinPerItem', label: 'Poin per item', type: 'number' },
          { name: 'minConfidence', label: 'Ambang keyakinan (0.3 - 0.99)', type: 'number', step: '0.01', hint: 'Di bawah ambang, sesi masuk tinjauan (BR-03)' },
          { name: 'aktif', label: 'Jenis aktif diterima mesin', type: 'checkbox' },
        ]}
      />
    </div>
  );
}
