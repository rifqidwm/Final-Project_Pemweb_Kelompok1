import { Progress, StatusBadge, cx } from './ui';
import type { StatusMesin, Wadah } from '../lib/types';

type MesinCardProps = { mesin: { kode: string; lokasi: string; status: StatusMesin; wadah?: Wadah[] }; showImage?: boolean; className?: string };

export default function MesinCard({ mesin, showImage, className }: MesinCardProps) {
  return (
    <div className={cx('overflow-hidden rounded-4xl bg-green-800 text-white', className)}>
      {showImage && (
        <div className="relative hidden h-64 bg-green-900 lg:block">
          <img src="/assets/kiosk-front34-a.png" alt="" className="absolute inset-x-0 bottom-0 mx-auto h-60 w-auto object-contain drop-shadow-2xl" />
        </div>
      )}
      <div className="p-5 sm:p-6">
        <div className="flex items-start gap-3">
          <img src="/assets/ic-mesin.png" alt="" className="size-11 rounded-xl bg-yellow-500/15 p-1" />
          <div className="min-w-0 flex-1">
            <p className="text-xl font-bold">{mesin.kode}</p>
            <p className="text-sm text-white/70">{mesin.lokasi}</p>
          </div>
          <StatusBadge status={mesin.status} className="!bg-yellow-500 !text-green-950" />
        </div>
        <p className="mt-5 text-xs font-semibold text-yellow-400">Isi wadah per jenis</p>
        <div className="mt-3 space-y-3.5">
          {mesin.wadah?.map((w) => (
            <div key={w.id}>
              <div className="flex justify-between text-xs">
                <span>{w.jenisSampah?.nama}</span>
                <span className={w.persen >= 85 ? 'font-semibold text-yellow-400' : 'text-white/80'}>{w.persen}%{w.persen >= 85 ? ' · hampir penuh' : ''}</span>
              </div>
              <Progress value={w.persen} tone={w.persen >= 85 ? 'yellow' : 'green'} track="bg-white/15" className="mt-1.5 h-1.5" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
