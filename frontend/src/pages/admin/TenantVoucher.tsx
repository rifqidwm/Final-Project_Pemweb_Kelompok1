import ResourcePage from '../../components/ResourcePage';
import { PageHeader, Segmented } from '../../components/ui';
import { useApi } from '../../hooks/useApi';
import { useQueryState } from '../../hooks/useQueryState';
import { isoTanggal, tanggal } from '../../lib/format';
import type { OpsiResponse, TenantAdmin, Voucher } from '../../lib/types';

const DEF_Q = { tab: 'voucher' };

export default function TenantVoucher() {
  const [q, setQ] = useQueryState(DEF_Q);
  const opsi = useApi<OpsiResponse>('/opsi');
  const tenant = opsi.data?.tenant || [];
  return (
    <div className="animate-fade">
      <PageHeader title="Tenant & Voucher" desc="Mitra kantin dan voucher diskon yang bisa ditukar nasabah." actions={<Segmented value={q.tab} onChange={(v) => setQ({ tab: v })} options={[{ value: 'voucher', label: 'Voucher' }, { value: 'tenant', label: 'Tenant' }]} className="w-64" />} />
      {q.tab === 'tenant' ? (
        <ResourcePage<TenantAdmin>
          key="tenant"
          title="Tenant kantin"
          endpoint="/tenant"
          sortDefault="nama"
          columns={[
            { key: 'nama', label: 'Nama', sort: true, render: (t) => <span className="flex items-center gap-3"><img src="/assets/ic-kantin.png" alt="" className="size-9" /><b>{t.nama}</b></span> },
            { key: 'lokasi', label: 'Lokasi' },
            { key: 'user', label: 'Akun kasir', render: (t) => t.user ? <span className="text-xs">{t.user.email}</span> : <span className="text-xs text-muted">Belum ada</span> },
            { key: 'vouchers', label: 'Voucher', render: (t) => t._count?.vouchers ?? 0 },
            { key: 'aktif', label: 'Status', render: (t) => <span className={t.aktif ? 'font-semibold text-green-700' : 'text-muted'}>{t.aktif ? 'Aktif' : 'Nonaktif'}</span> },
          ]}
          mobileRow={(t) => <><b>{t.nama}</b><p className="text-xs text-muted">{t.lokasi}</p></>}
          empty={{ nama: '', lokasi: '', aktif: true }}
          toForm={(t) => ({ nama: t.nama, lokasi: t.lokasi, aktif: t.aktif })}
          fromForm={(f) => f}
          fields={[
            { name: 'nama', label: 'Nama tenant', placeholder: 'Kantin Pusat ITS', full: true },
            { name: 'lokasi', label: 'Lokasi', placeholder: 'Gedung ...', full: true },
            { name: 'aktif', label: 'Tenant aktif menerima voucher', type: 'checkbox', full: true },
          ]}
        />
      ) : (
        <ResourcePage<Voucher>
          key="voucher"
          title="Voucher"
          endpoint="/admin/voucher"
          sortDefault="id"
          filters={[{ key: 'tenantId', label: 'Tenant: Semua', options: tenant }, { key: 'aktif', label: 'Status: Semua', options: [{ value: 'true', label: 'Aktif' }, { value: 'false', label: 'Nonaktif' }] }]}
          columns={[
            { key: 'nama', label: 'Voucher', sort: true, render: (v) => <span><b>{v.nama}</b><span className="block text-xs text-muted">{v.nilaiDiskon}</span></span> },
            { key: 'tenant', label: 'Tenant', render: (v) => v.tenant?.nama },
            { key: 'biayaPoin', label: 'Biaya', sort: true, render: (v) => <b className="text-green-700">{v.biayaPoin} poin</b> },
            { key: 'kuota', label: 'Kuota', sort: true, render: (v) => <span className={v.kuota ? '' : 'font-semibold text-st-ditolak'}>{v.kuota || 'Habis'}</span> },
            { key: 'berlakuSampai', label: 'Masa berlaku', sort: true, render: (v) => <span className="text-xs">{tanggal(v.berlakuMulai)} – {tanggal(v.berlakuSampai)}</span> },
            { key: 'aktif', label: 'Status', render: (v) => <span className={v.aktif ? 'font-semibold text-green-700' : 'text-muted'}>{v.aktif ? 'Aktif' : 'Nonaktif'}</span> },
          ]}
          mobileRow={(v) => <><b>{v.nama}</b><p className="text-xs text-muted">{v.tenant?.nama} · {v.biayaPoin} poin · kuota {v.kuota}</p></>}
          empty={{ tenantId: '', nama: '', nilaiDiskon: '', biayaPoin: 100, kuota: 20, berlakuMulai: isoTanggal(new Date()), berlakuSampai: isoTanggal(Date.now() + 30 * 86400000), aktif: true }}
          toForm={(v) => ({ tenantId: String(v.tenantId), nama: v.nama, nilaiDiskon: v.nilaiDiskon, biayaPoin: v.biayaPoin, kuota: v.kuota, berlakuMulai: isoTanggal(v.berlakuMulai), berlakuSampai: isoTanggal(v.berlakuSampai), aktif: v.aktif })}
          fromForm={(f) => ({ ...f, berlakuMulai: f.berlakuMulai ? `${f.berlakuMulai}T00:00:00+07:00` : '', berlakuSampai: f.berlakuSampai ? `${f.berlakuSampai}T23:59:59+07:00` : '' })}
          fields={[
            { name: 'tenantId', label: 'Tenant', type: 'select', options: tenant, full: true },
            { name: 'nama', label: 'Nama voucher', placeholder: 'Diskon Nasi Campur' },
            { name: 'nilaiDiskon', label: 'Nilai diskon', placeholder: 'Potongan Rp5.000' },
            { name: 'biayaPoin', label: 'Biaya poin', type: 'number' },
            { name: 'kuota', label: 'Kuota', type: 'number', hint: 'Berkurang tiap ditukar (BR-07)' },
            { name: 'berlakuMulai', label: 'Berlaku mulai', type: 'date' },
            { name: 'berlakuSampai', label: 'Berlaku sampai', type: 'date' },
            { name: 'aktif', label: 'Voucher aktif di katalog', type: 'checkbox', full: true },
          ]}
        />
      )}
    </div>
  );
}
