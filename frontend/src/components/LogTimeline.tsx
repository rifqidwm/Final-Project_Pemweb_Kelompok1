import { STATUS_SESI } from '../lib/constants';
import type { Log, Status } from '../lib/types';

const info = (s: string) => STATUS_SESI[s as Status];
import { waktu } from '../lib/format';

export default function LogTimeline({ log = [], pending }: { log?: Log[]; pending?: string | null }) {
  return (
    <ol className="relative space-y-4">
      {log.map((l, i) => {
        const c = info(l.ke)?.color || 'var(--color-muted)';
        return (
          <li key={l.id || i} className="relative flex gap-3 pl-1">
            {i < log.length - 1 || pending ? <span className="absolute left-[9px] top-5 h-[calc(100%+4px)] w-px bg-line" /> : null}
            <span className="relative mt-1 size-3 shrink-0 rounded-full ring-4 ring-white" style={{ backgroundColor: c }} />
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                <p className="text-sm font-semibold">{l.dari ? `${info(l.dari)?.label || l.dari} → ` : ''}{info(l.ke)?.label || l.ke}</p>
                <span className="text-xs text-muted">{waktu(l.dibuatPada)}</span>
              </div>
              {l.catatan && <p className="mt-0.5 whitespace-pre-line text-xs text-muted">{l.catatan}</p>}
              {l.oleh && <p className="text-xs text-muted">oleh {l.oleh.nama}</p>}
            </div>
          </li>
        );
      })}
      {pending && (
        <li className="relative flex gap-3 pl-1">
          <span className="relative mt-1 size-3 shrink-0 rounded-full border-2 border-line bg-white" />
          <p className="text-sm text-muted">{pending}</p>
        </li>
      )}
    </ol>
  );
}
