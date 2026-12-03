import { Link } from 'react-router-dom';
import Icon from './Icon';
import { StatusBadge, cx } from './ui';
import { relatif, berat } from '../lib/format';
import { wasteImg } from '../lib/constants';
import type { SesiRingkas } from '../lib/types';

export default function SesiItem({ s, to, active, compact }: { s: SesiRingkas; to?: string; active?: boolean; compact?: boolean }) {
  const kodeJenis = s.jenis?.[0]?.kode;
  return (
    <Link to={to || `/app/sesi/${s.id}`} className={cx('flex items-center gap-3 px-4 py-3.5 transition hover:bg-green-50/60 sm:px-5', active && 'bg-yellow-100/70')}>
      <span className="grid size-10 shrink-0 place-items-center rounded-xl border border-line bg-white">
        <img src={kodeJenis ? wasteImg(kodeJenis) : '/assets/ic-mesin.png'} alt="" className="size-7" />
      </span>
      <div className="min-w-0 flex-1">
        <p className="truncate text-sm font-bold">{s.kode} · {s.mesin?.kode?.replace('MSN-', '')}</p>
        <p className="truncate text-xs text-muted">{s.totalItem} item · {berat(s.totalGram)}{compact ? '' : ` · ${relatif(s.dibukaPada)}`}</p>
      </div>
      <div className="flex flex-col items-end gap-1">
        <p className={cx('text-sm font-bold', s.status === 'DIVERIFIKASI' ? 'text-green-700' : 'text-muted')}>{s.status === 'DIVERIFIKASI' ? '+' : ''}{s.totalPoin} poin</p>
        <StatusBadge status={s.status} className="!px-0 !py-0 !bg-transparent text-[11px]" />
      </div>
      <Icon name="right" className="hidden size-4 text-muted sm:block" />
    </Link>
  );
}
