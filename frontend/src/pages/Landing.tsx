import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import Icon from '../components/Icon';
import { Button, Logo, Tag, cx } from '../components/ui';
import { useApi } from '../hooks/useApi';
import { useAuth, homeFor } from '../hooks/useAuth';
import { angka, berat } from '../lib/format';
import { MITRA } from '../lib/constants';
import type { Statistik } from '../lib/types';

type FooterGroup = [string, [string, string][]];

const NAV: [string, string][] = [['Beranda', '#beranda'], ['Cara Kerja', '#cara-kerja'], ['Hadiah', '#hadiah'], ['Lokasi Mesin', '#lokasi'], ['FAQ', '#faq']];

const LANGKAH = [
  { no: '01', img: '/assets/ic-scan.png', judul: 'Scan QR di Mesin', desc: 'Buka kamera HP, pindai QR di mesin terdekat, lalu login. Sesi setor langsung terbuka.' },
  { no: '02', img: '/assets/ic-mesin.png', judul: 'Masukkan Sampah', desc: 'Sensor IoT mendeteksi jenis dan berat tiap item. Poinnya muncul langsung di layar HP-mu.' },
  { no: '03', img: '/assets/ic-voucher.png', judul: 'Tukar Jadi Diskon', desc: 'Tekan Selesai, poin masuk ke saldo. Tukar dengan voucher diskon di mitra kantin kampus.' },
];

const JENIS: [string, string, string][] = [
  ['Botol Plastik', '10 poin / item', '/assets/waste-botol.png'],
  ['Plastik Lain', '5 poin / item', '/assets/waste-plastik.png'],
  ['Kardus', '15 poin / item', '/assets/waste-kardus.png'],
  ['Kertas', '8 poin / item', '/assets/waste-kertas.png'],
  ['Kaleng', '12 poin / item', '/assets/waste-kaleng.png'],
];

const BADGES: [string, string, boolean][] = [['Pemburu Botol', 'pemburu-botol', true], ['Raja Kardus', 'raja-kardus', true], ['Setor 4 Minggu', 'setor-4-minggu', false], ['Pahlawan Hijau', 'pahlawan-hijau', false]];

const FAQ: [string, string][] = [
  ['Sampah apa saja yang diterima mesin?', 'Botol plastik, plastik lain, kardus, kertas, dan kaleng. Sampah basah atau tercampur sisa makanan akan ditolak admin.'],
  ['Bagaimana cara mendapatkan poin?', 'Scan QR di mesin, masukkan sampah satu per satu, lalu tekan Selesai Setor. Poin dihitung dari jenis item yang terdeteksi mesin dan langsung masuk ke saldo.'],
  ['Kenapa setoran saya masuk tinjauan?', 'Jika ada item yang terdeteksi dengan keyakinan rendah, atau setoranmu hari ini melewati batas 50 item atau 500 poin, sesi ditinjau admin dulu sebelum poin masuk.'],
  ['Berapa lama voucher kantin berlaku?', 'Kode voucher berlaku 7 hari sejak ditukar. Kode yang kedaluwarsa mengembalikan kuota voucher, tapi poin tidak kembali.'],
  ['Bagaimana cara klaim merchandise ITS?', 'Raih badge tertentu, lalu klaim merchandise yang terhubung di halaman Badge & Merch. Ambil barangnya di Sekretariat Bank Sampah ITS setelah status Siap diambil.'],
];

function useScrolled(px = 24) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > px);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [px]);
  return scrolled;
}

function useActiveSection(ids: string[]) {
  const [active, setActive] = useState(ids[0]);
  useEffect(() => {
    const els = ids.map((id) => document.getElementById(id)).filter((el): el is HTMLElement => Boolean(el));
    const io = new IntersectionObserver((entries) => {
      const vis = entries.filter((e) => e.isIntersecting).sort((a, b) => b.intersectionRatio - a.intersectionRatio)[0];
      if (vis) setActive(vis.target.id);
    }, { rootMargin: '-40% 0px -50% 0px', threshold: [0, 0.25, 0.5, 1] });
    els.forEach((el) => io.observe(el));
    return () => io.disconnect();
  }, [ids]);
  return active;
}

const NAV_IDS = NAV.map(([, h]) => h.slice(1));

function LandingNav() {
  const { user } = useAuth();
  const [open, setOpen] = useState(false);
  const scrolled = useScrolled();
  const active = useActiveSection(NAV_IDS);
  const solid = scrolled || open;
  useEffect(() => {
    if (!open) return undefined;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setOpen(false); };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [open]);
  return (
    <header className={cx('fixed inset-x-0 top-0 z-40 transition-all duration-300', solid ? 'bg-green-950/90 shadow-lg shadow-green-950/20 backdrop-blur-md' : 'bg-transparent')}>
      <div className={cx('container-app flex items-center justify-between gap-4 transition-all duration-300', scrolled ? 'py-3' : 'py-5')}>
        <a href="#beranda" aria-label="SetorIn, ke atas"><Logo light /></a>
        <nav className="hidden items-center gap-1 lg:flex">
          {NAV.map(([l, h]) => {
            const on = active === h.slice(1);
            return (
              <a key={h} href={h} aria-current={on ? 'true' : undefined} className={cx('group relative rounded-full px-4 py-2 text-sm font-semibold transition-colors duration-300', on ? 'text-yellow-400' : 'text-white/85 hover:text-white')}>
                {l}
                <span className={cx('absolute inset-x-4 -bottom-0.5 h-0.5 origin-left rounded-full bg-yellow-400 transition-transform duration-300 ease-out', on ? 'scale-x-100' : 'scale-x-0 group-hover:scale-x-50')} />
              </a>
            );
          })}
        </nav>
        <div className="flex items-center gap-3">
          <div className="hidden items-center gap-3 sm:flex">
            {user ? (
              <Button variant="accent" arrow to={homeFor(user.role)}>Buka Dashboard</Button>
            ) : (
              <>
                <Link to="/masuk" className="rounded-full border border-white/60 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/10">Masuk</Link>
                <Button variant="accent" arrow to="/app/setor">Mulai Setor</Button>
              </>
            )}
          </div>
          <button aria-label={open ? 'Tutup menu' : 'Buka menu'} aria-expanded={open} onClick={() => setOpen(!open)} className="relative grid size-11 place-items-center rounded-full border border-white/40 text-white transition hover:bg-white/10 lg:hidden">
            <Icon name="menu" className={cx('absolute size-5 transition duration-300', open ? 'rotate-90 scale-50 opacity-0' : 'opacity-100')} />
            <Icon name="x" className={cx('absolute size-5 transition duration-300', open ? 'opacity-100' : '-rotate-90 scale-50 opacity-0')} />
          </button>
        </div>
      </div>
      <div className={cx('grid transition-[grid-template-rows,opacity] duration-300 ease-out lg:hidden', open ? 'grid-rows-[1fr] opacity-100' : 'pointer-events-none grid-rows-[0fr] opacity-0')} aria-hidden={!open}>
        <div className="overflow-hidden">
          <div className="container-app pb-5">
            <div className={cx('rounded-3xl bg-white p-3 shadow-xl transition duration-300', open ? 'translate-y-0' : '-translate-y-3')}>
              {NAV.map(([l, h]) => (
                <a key={h} href={h} tabIndex={open ? 0 : -1} onClick={() => setOpen(false)} className={cx('flex items-center justify-between rounded-2xl px-4 py-3 font-semibold transition', active === h.slice(1) ? 'bg-green-50 text-green-800' : 'hover:bg-green-50')}>
                  {l}<Icon name="right" className="size-4 text-muted" />
                </a>
              ))}
              <div className="mt-2 grid grid-cols-2 gap-2 sm:hidden">
                {user ? (
                  <Button variant="primary" arrow to={homeFor(user.role)} className="col-span-2">Buka Dashboard</Button>
                ) : (
                  <>
                    <Button variant="outline" to="/masuk">Masuk</Button>
                    <Button variant="primary" to="/app/setor">Mulai Setor</Button>
                  </>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}

function Faq() {
  const [open, setOpen] = useState(0);
  return (
    <div className="space-y-3">
      {FAQ.map(([q, a], i) => {
        const on = open === i;
        return (
          <div key={q} className={cx('rounded-2xl border transition-colors duration-300', on ? 'border-green-800 bg-green-800 text-white' : 'border-line bg-white hover:border-green-600')}>
            <button onClick={() => setOpen(on ? -1 : i)} className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left text-sm font-semibold sm:text-base" aria-expanded={on}>
              {q}
              <span className={cx('grid size-7 shrink-0 place-items-center rounded-full transition duration-300', on ? 'rotate-180 bg-yellow-500 text-green-900' : 'text-muted')}><Icon name="down" className="size-4" /></span>
            </button>
            <div className={cx('grid transition-[grid-template-rows,opacity] duration-300 ease-out', on ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0')}>
              <div className="overflow-hidden">
                <p className="px-5 pb-5 text-sm leading-relaxed text-white/85">{a}</p>
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default function Landing() {
  const { data } = useApi<Statistik>('/opsi/statistik');
  const st = data?.data;
  return (
    <div className="bg-cream">
      <LandingNav />
      <section id="beranda" className="scroll-mt-0">
        <div className="relative overflow-hidden bg-green-900">
          <img src="/assets/scene-lobby.jpg" alt="" className="absolute inset-0 size-full object-cover opacity-40" />
          <div className="absolute inset-0 bg-gradient-to-r from-green-950/95 via-green-900/80 to-green-900/20" />
          <div className="container-app relative pt-24 lg:pt-28">
            <div className="grid items-end gap-8 pb-10 pt-6 lg:min-h-[calc(100dvh-15rem)] lg:grid-cols-[1.1fr_1fr] lg:pb-0 lg:pt-8">
              <div className="pb-6 lg:pb-24">
                <Tag className="border-yellow-500/60 bg-yellow-500/15 text-yellow-400">Bank Sampah Pintar Kampus ITS</Tag>
                <h1 className="mt-5 text-4xl font-bold leading-[1.08] text-white sm:text-5xl lg:text-6xl">Setor Sampah,<br />Dapat Diskon Kantin</h1>
                <p className="mt-5 max-w-lg text-base leading-relaxed text-white/80">Masukkan botol, plastik, kardus, kertas, dan kaleng ke mesin SetorIn. Poinnya bisa langsung ditukar diskon makan di kantin kampus, plus badge dan merchandise ITS.</p>
                <div className="mt-8 flex flex-wrap items-center gap-4">
                  <Button variant="accent" arrow size="lg" to="/app/setor">Mulai Setor Sekarang</Button>
                  <a href="#cara-kerja" className="flex items-center gap-2 text-sm font-semibold text-white"><span className="grid size-9 place-items-center rounded-full border border-white/50"><Icon name="right" className="size-4" /></span>Lihat Cara Kerja</a>
                </div>
              </div>
              <div className="relative hidden h-full min-h-[480px] lg:block">
                <div className="absolute bottom-0 right-2 h-[500px] w-[95%] max-w-[560px]">
                  <div className="absolute bottom-0 left-1/2 h-10 w-[80%] -translate-x-1/2 rounded-[50%] bg-green-950/60 blur-xl" />
                  <img src="/assets/kiosk-front34-a.png" alt="Mesin SetorIn" className="absolute bottom-0 right-0 h-[480px] w-auto object-contain drop-shadow-2xl" />
                  <div className="group absolute bottom-2 left-0 z-10 w-[45%] max-w-[250px] cursor-pointer">
                    <span className="pointer-events-none absolute -top-4 left-1/2 z-10 -translate-x-1/2 translate-y-2 scale-75 whitespace-nowrap rounded-2xl bg-yellow-500 px-4 py-2 text-sm font-bold text-green-950 opacity-0 shadow-lg transition duration-300 ease-[cubic-bezier(.2,.9,.3,1.4)] group-hover:-translate-y-6 group-hover:scale-100 group-hover:opacity-100">
                      Yuk, setor sampahmu!
                      <span className="absolute left-1/2 top-full size-3 -translate-x-1/2 -translate-y-1.5 rotate-45 bg-yellow-500" />
                    </span>
                    <div className="animate-float group-hover:[animation-play-state:paused]">
                      <img
                        src="/assets/mascot.png"
                        alt="Maskot SetorIn, botol hijau yang melambai"
                        className="w-full origin-bottom drop-shadow-[0_18px_25px_rgba(0,0,0,0.35)] transition duration-500 ease-[cubic-bezier(.2,.9,.3,1.5)] group-hover:-translate-y-5 group-hover:-rotate-3 group-hover:scale-115 group-hover:drop-shadow-[0_35px_35px_rgba(0,0,0,0.45)]"
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div className="relative grid lg:grid-cols-[1fr_1.3fr]">
            <div className="flex flex-col justify-center gap-3 bg-yellow-500 px-6 py-6 sm:px-10 lg:[clip-path:polygon(0_0,92%_0,100%_100%,0_100%)]">
              <p className="text-lg font-bold leading-snug text-green-950">Ada pertanyaan soal setor atau poin? Hubungi kami</p>
              <div className="flex flex-wrap gap-5 text-sm font-semibold text-green-950">
                <a href="tel:+6281234567890" className="flex items-center gap-2"><span className="grid size-8 place-items-center rounded-full bg-green-800 text-white"><Icon name="phone" className="size-4" /></span>+62 812 3456 7890</a>
                <a href="mailto:halo@setorin.id" className="flex items-center gap-2"><span className="grid size-8 place-items-center rounded-full bg-green-800 text-white"><Icon name="mail" className="size-4" /></span>halo@setorin.id</a>
              </div>
            </div>
            <div className="px-6 py-6 sm:px-10">
              <p className="text-xs font-semibold text-yellow-400">Mitra kantin</p>
              <div className="mt-3 grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {(st?.mitra?.map((m) => m.nama) || MITRA).map((m) => (
                  <span key={m} className="flex items-center gap-2 text-sm font-semibold text-white"><img src="/assets/ic-kantin.png" alt="" className="size-7" />{m}</span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      <section id="cara-kerja" className="container-app py-20 lg:py-28">
        <div className="relative flex flex-wrap items-end justify-between gap-6">
          <div>
            <Tag>Cara Kerja</Tag>
            <h2 className="mt-4 text-3xl font-bold sm:text-4xl">Setor Sampah Cuma 3 Langkah</h2>
            <p className="mt-3 max-w-md text-muted">Tanpa antre petugas, tanpa timbang manual. Mesin yang mendeteksi, web yang mencatat.</p>
          </div>
          <img src="/assets/deco-leaf-1.png" alt="" className="absolute -top-6 right-40 hidden w-12 rotate-12 sm:block" />
          <img src="/assets/deco-sparkle-1.png" alt="" className="absolute -top-2 right-28 hidden w-7 sm:block" />
        </div>
        <div className="mt-10 grid gap-5 md:grid-cols-3">
          {LANGKAH.map((l) => (
            <article key={l.no} className="group rounded-4xl bg-green-800 p-7 text-white transition hover:-translate-y-1 hover:bg-green-700">
              <div className="flex items-start justify-between">
                <span className="grid size-14 place-items-center rounded-2xl bg-yellow-500/15"><img src={l.img} alt="" className="size-10" /></span>
                <span className="text-5xl font-bold text-white/25">{l.no}</span>
              </div>
              <h3 className="mt-8 text-xl font-bold">{l.judul}</h3>
              <p className="mt-3 text-sm leading-relaxed text-white/75">{l.desc}</p>
              <Link to="/app/setor" className="mt-6 inline-flex items-center gap-2 text-sm font-semibold text-yellow-400">Pelajari <span className="grid size-6 place-items-center rounded-full bg-yellow-500 text-green-900"><Icon name="arrow" className="size-3.5" /></span></Link>
            </article>
          ))}
        </div>
      </section>

      <section id="lokasi" className="container-app pb-20 lg:pb-28">
        <div className="grid items-center gap-10 lg:grid-cols-2">
          <div className="relative">
            <img src="/assets/photo-insert.jpg" alt="Memasukkan botol ke mesin SetorIn" className="aspect-[4/3.4] w-full rounded-4xl object-cover" />
            <img src="/assets/deco-sprout-1.png" alt="" className="absolute -right-3 -top-5 w-14" />
            <div className="absolute -bottom-5 left-6 flex items-center gap-3 rounded-2xl bg-yellow-500 px-4 py-3 shadow-lg sm:left-auto sm:right-6">
              <span className="grid size-9 place-items-center rounded-full bg-green-800 text-white"><Icon name="pin" className="size-4" /></span>
              <div>
                <p className="text-sm font-bold text-green-950">{st?.mesinAktif ?? 3} titik mesin aktif</p>
                <p className="text-xs text-green-950/75">{st?.mesin?.filter((m) => m.status !== 'NONAKTIF').map((m) => m.kode.split('-')[1]).join(' · ') || 'DTI · Perpustakaan · Kantin Pusat'}</p>
              </div>
            </div>
          </div>
          <div>
            <Tag>Sampah yang Diterima</Tag>
            <h2 className="mt-4 text-3xl font-bold sm:text-4xl">Pilah di Kos, Setor di Kampus</h2>
            <p className="mt-3 max-w-lg text-muted">Mesin SetorIn menerima lebih dari sekadar botol. Setiap jenis punya nilai poin sendiri, dan poinnya dikunci saat item terdeteksi.</p>
            <div className="mt-7 grid gap-3 sm:grid-cols-2">
              {JENIS.map(([n, p, img]) => (
                <div key={n} className="flex items-center gap-3 rounded-2xl border border-line bg-white p-3">
                  <img src={img} alt="" className="size-11" />
                  <div><p className="font-semibold">{n}</p><p className="text-xs text-muted">{p}</p></div>
                </div>
              ))}
            </div>
            <div className="mt-7 rounded-3xl border border-line bg-white p-5">
              <p className="mb-3 text-sm font-bold">Lokasi mesin</p>
              <ul className="space-y-2.5">
                {(st?.mesin || []).map((m) => (
                  <li key={m.kode} className="flex items-center justify-between gap-3 text-sm">
                    <span className="flex items-center gap-2"><img src="/assets/ic-lokasi.png" alt="" className="size-6" /><span className="font-semibold">{m.lokasi}</span><span className="text-muted">{m.kode}</span></span>
                    <span className={cx('rounded-full px-2.5 py-0.5 text-xs font-bold', m.status === 'AKTIF' ? 'bg-green-100 text-green-700' : m.status === 'PENUH' ? 'bg-yellow-100 text-st-ditinjau' : 'bg-surface text-muted')}>{m.status === 'AKTIF' ? 'Aktif' : m.status === 'PENUH' ? 'Penuh' : 'Nonaktif'}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </div>
      </section>

      <section id="hadiah">
        <div className="relative overflow-hidden bg-green-800 py-16 lg:py-24">
          <img src="/assets/deco-leaf-2.png" alt="" className="absolute left-6 top-6 w-12" />
          <img src="/assets/deco-sparkle-2.png" alt="" className="absolute right-10 top-12 w-6" />
          <img src="/assets/deco-recycle.png" alt="" className="absolute bottom-6 right-8 w-10 opacity-40" />
          <div className="container-app relative">
            <div className="grid gap-6 lg:grid-cols-[1.4fr_1fr] lg:items-end">
              <div>
                <Tag className="border-yellow-500/60 bg-yellow-500/15 text-yellow-400">Hadiah</Tag>
                <h2 className="mt-4 text-3xl font-bold text-white sm:text-4xl">Poin Jadi Diskon Kantin,<br />Badge Jadi Merchandise ITS</h2>
              </div>
              <p className="text-sm leading-relaxed text-white/75">Hadiahnya berputar di kampus sendiri: kamu hemat uang makan, tenant kantin dapat pelanggan, kampus dapat data sampahnya.</p>
            </div>
            <div className="mt-10 grid gap-5 lg:grid-cols-2">
              <div className="rounded-4xl bg-cream p-6">
                <div className="flex gap-4">
                  <img src="/assets/scene-kantin.jpg" alt="" className="size-20 rounded-2xl object-cover" />
                  <div>
                    <h3 className="text-xl font-bold">Voucher Diskon Kantin</h3>
                    <p className="mt-1 text-sm text-muted">Tukar poin di web, tunjukkan kode ke tenant saat bayar. Berlaku 7 hari.</p>
                  </div>
                </div>
                <div className="mt-5 space-y-3">
                  {(st?.voucher || []).map((v) => (
                    <div key={v.id} className="flex items-center gap-3 rounded-2xl bg-white p-3">
                      <img src="/assets/coupon.png" alt="" className="size-10" />
                      <div className="min-w-0 flex-1"><p className="truncate text-sm font-semibold">{v.nama}</p><p className="truncate text-xs text-muted">{v.tenant.nama}</p></div>
                      <span className="rounded-full bg-green-800 px-3 py-1 text-xs font-bold text-white">{v.biayaPoin} poin</span>
                    </div>
                  ))}
                </div>
              </div>
              <div className="rounded-4xl bg-yellow-500 p-6">
                <h3 className="text-xl font-bold text-green-950">Achievement & Badge</h3>
                <p className="mt-1 text-sm text-green-950/75">Setor rutin membuka badge secara otomatis. Badge tertentu bisa diklaim jadi merchandise ITS.</p>
                <div className="mt-5 grid grid-cols-4 gap-3">
                  {BADGES.map(([n, f, open]) => (
                    <div key={f} className="rounded-2xl bg-white p-2 text-center">
                      <img src={`/assets/${open ? 'badge' : 'lock'}-${f}.png`} alt="" className="mx-auto size-12 sm:size-14" />
                      <p className="mt-1 text-[11px] font-semibold leading-tight sm:text-xs">{n}</p>
                    </div>
                  ))}
                </div>
                <div className="mt-4 rounded-2xl bg-green-800 p-4 text-white">
                  <div className="flex justify-between text-xs"><span>Menuju "Setor 4 Minggu"</span><span className="text-yellow-400">3 / 4 minggu</span></div>
                  <div className="mt-2 h-2 overflow-hidden rounded-full bg-white/20"><div className="h-full w-3/4 rounded-full bg-white" /></div>
                </div>
                <p className="mt-3 text-xs text-green-950/75">Hadiah merchandise: tumbler, totebag, dan kaos ITS</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="container-app grid grid-cols-2 gap-6 py-16 lg:grid-cols-4">
        {[
          [berat(st?.totalGram ?? 0), 'sampah terkumpul'],
          [st?.mesinAktif ?? '-', 'titik mesin aktif'],
          [angka(st?.nasabah ?? 0), 'nasabah aktif'],
          [st?.mitra?.length ?? 4, 'mitra kantin'],
        ].map(([v, l], i) => (
          <div key={l} className={cx('lg:pl-6', i > 0 && 'lg:border-l lg:border-line')}>
            <p className="text-4xl font-bold text-green-800">{v}</p>
            <p className="mt-1 text-sm text-muted">{l}</p>
          </div>
        ))}
      </section>

      <section id="faq">
        <div className="relative grid overflow-hidden lg:grid-cols-[0.9fr_1.1fr]">
          <div className="relative flex items-center bg-green-800 p-8 lg:p-16">
            <img src="/assets/deco-leaf-1.png" alt="" className="absolute left-4 top-4 w-10" />
            <div className="relative mx-auto w-full max-w-sm">
              <img src="/assets/photo-scan.jpg" alt="Mahasiswa memindai QR mesin SetorIn" className="aspect-[3/3.6] w-full rounded-4xl object-cover" />
              <div className="absolute -bottom-4 left-6 flex items-center gap-3 rounded-2xl bg-yellow-500 px-4 py-3 shadow-lg">
                <span className="grid size-8 place-items-center rounded-full bg-green-800 text-white"><Icon name="phone" className="size-4" /></span>
                <div><p className="text-sm font-bold text-green-950">+62 812 3456 7890</p><p className="text-xs text-green-950/70">Bantuan pengelola, Senin sampai Jumat</p></div>
              </div>
            </div>
          </div>
          <div className="relative bg-yellow-100 p-8 lg:p-16 xl:pr-[max(4rem,calc((100vw-1440px)/2+3.5rem))]">
            <img src="/assets/mascot.png" alt="" className="absolute right-6 top-6 hidden w-16 sm:block" />
            <Tag>Pertanyaan Umum</Tag>
            <h2 className="mb-6 mt-4 text-3xl font-bold sm:text-4xl">Ada yang Ingin Ditanyakan?</h2>
            <Faq />
          </div>
        </div>
      </section>

      <footer>
        <div className="relative bg-yellow-500">
          <img src="/assets/pattern-leaf.jpg" alt="" className="absolute inset-0 size-full object-cover opacity-10 mix-blend-multiply" />
          <div className="container-app relative grid gap-6 py-8 sm:grid-cols-3">
            {[['phone', 'Telepon', '+62 812 3456 7890', 'Senin sampai Jumat, 08.00 - 16.00'], ['mail', 'Email', 'halo@setorin.id', 'tenant@setorin.id'], ['pin', 'Lokasi Pengelola', 'Kampus ITS Sukolilo', 'Surabaya, Jawa Timur']].map(([ic, t, a, b]) => (
              <div key={t} className="flex items-start gap-3">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-green-800 text-white"><Icon name={ic} className="size-5" /></span>
                <div className="text-green-950"><p className="font-bold">{t}</p><p className="text-sm">{a}</p><p className="text-sm text-green-950/70">{b}</p></div>
              </div>
            ))}
          </div>
        </div>
        <div className="bg-green-900 text-white">
          <div className="container-app grid gap-10 py-14 md:grid-cols-[1.4fr_1fr_1fr_1fr_1.5fr]">
            <div>
              <Logo light />
              <p className="mt-4 max-w-xs text-sm text-white/70">Bank sampah pintar untuk warga kampus ITS. Setor sampah dari mana saja di kampus, kumpulkan poin, nikmati diskon.</p>
            </div>
            {([['Navigasi', NAV.slice(0, 4)], ['Untuk Nasabah', [['Masuk', '/masuk'], ['Riwayat Setor', '/app/riwayat'], ['Voucher Saya', '/app/voucher'], ['Badge', '/app/badge']]], ['Mitra', [['Tenant Kantin', '/masuk'], ['Pengelola', '/masuk'], ['Lokasi Mesin', '#lokasi']]]] as FooterGroup[]).map(([t, links]) => (
              <div key={t}>
                <p className="font-bold">{t}</p>
                <ul className="mt-4 space-y-2 text-sm text-white/70">
                  {links.map(([l, h]) => <li key={l}>{h.startsWith('/') ? <Link to={h} className="hover:text-yellow-400">{l}</Link> : <a href={h} className="hover:text-yellow-400">{l}</a>}</li>)}
                </ul>
              </div>
            ))}
            <div>
              <p className="font-bold">Info Mesin Baru</p>
              <p className="mt-4 text-sm text-white/70">Dapat kabar saat mesin baru dipasang di gedungmu.</p>
              <form onSubmit={(e) => { e.preventDefault(); e.currentTarget.reset(); }} className="mt-4 space-y-3">
                <input type="email" required placeholder="Email kampus" className="w-full rounded-full border border-white/25 bg-transparent px-5 py-3 text-sm outline-none placeholder:text-white/50 focus:border-yellow-400" />
                <Button variant="accent" arrow type="submit">Kabari Saya</Button>
              </form>
            </div>
          </div>
          <div className="container-app flex flex-wrap justify-between gap-2 border-t border-white/10 py-5 text-xs text-white/55">
            <span>© 2026 SetorIn · Final Project Pemrograman Web ET234305</span>
            <span>Kebijakan Privasi · Syarat Penggunaan</span>
          </div>
        </div>
      </footer>
    </div>
  );
}
