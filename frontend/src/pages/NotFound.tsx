import { Button } from '../components/ui';

export default function NotFound() {
  return (
    <div className="grid min-h-dvh place-items-center bg-cream px-6 text-center">
      <div>
        <img src="/assets/mascot.png" alt="" className="mx-auto h-32" />
        <p className="mt-4 text-6xl font-bold text-green-800">404</p>
        <p className="mt-2 text-lg font-semibold">Halaman tidak ditemukan</p>
        <p className="mt-1 text-sm text-muted">Mungkin tautannya salah atau halaman sudah dipindah.</p>
        <Button arrow to="/" className="mt-6">Kembali ke Beranda</Button>
      </div>
    </div>
  );
}
