import { useRef, useState, useLayoutEffect, useEffect } from 'react';

const MIN_FONT = 16; // px legibility floor
const MAX_FONT = 46; // px ceiling

/**
 * Adaptive auto-fit typography engine.
 * Binary-searches for the LARGEST font size (between MIN_FONT and MAX_FONT)
 * whose rendered text fits the container without clipping, then re-runs on
 * text change and container resize. This keeps the question filling the canvas.
 *
 * Returns refs to attach + the computed base font size in px.
 */
export function useAutoFitText(text, deps = []) {
  const containerRef = useRef(null);
  const textRef = useRef(null);
  const [baseFont, setBaseFont] = useState(24);

  const fit = () => {
    const el = textRef.current;
    const box = containerRef.current;
    if (!el || !box) return;
    // reset to natural measurement
    el.style.fontSize = '';
    el.style.whiteSpace = 'normal';

    const availH = box.clientHeight;
    const availW = box.clientWidth;
    if (!availH || !availW) return;

    let lo = MIN_FONT;
    let hi = MAX_FONT;
    let best = MIN_FONT;
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      el.style.fontSize = `${mid}px`;
      if (el.scrollHeight <= availH && el.scrollWidth <= availW) {
        best = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }

    el.style.fontSize = `${best}px`;
    setBaseFont(best);
  };

  useLayoutEffect(() => {
    fit();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, ...deps]);

  useEffect(() => {
    const box = containerRef.current;
    if (!box || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => fit());
    ro.observe(box);
    return () => ro.disconnect();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return { containerRef, textRef, baseFont };
}