import { useLayoutEffect, useRef, useState, type CSSProperties } from 'react';

/**
 * Mengukur posisi elemen aktif (ditandai aria-current="page" oleh NavLink)
 * di dalam container, lalu mengembalikan style untuk "pill" yang bergeser halus.
 */
export function useSlidingPill<T extends HTMLElement>(dep: unknown) {
  const ref = useRef<T>(null);
  const [style, setStyle] = useState<CSSProperties>({ opacity: 0 });
  const [ready, setReady] = useState(false);

  useLayoutEffect(() => {
    const box = ref.current;
    if (!box) return undefined;
    const ukur = () => {
      const el = box.querySelector<HTMLElement>('[aria-current="page"]');
      if (!el) {
        setStyle((s) => ({ ...s, opacity: 0 }));
        return;
      }
      setStyle({ opacity: 1, width: el.offsetWidth, height: el.offsetHeight, transform: `translate(${el.offsetLeft}px, ${el.offsetTop}px)` });
    };
    ukur();
    // aktifkan transisi setelah posisi awal terpasang, supaya tidak meluncur dari kiri saat pertama render
    const id = requestAnimationFrame(() => setReady(true));
    const ro = new ResizeObserver(ukur);
    ro.observe(box);
    return () => {
      cancelAnimationFrame(id);
      ro.disconnect();
    };
  }, [dep]);

  return { ref, style, ready };
}
