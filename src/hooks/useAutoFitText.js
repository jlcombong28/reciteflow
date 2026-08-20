import { useRef, useState, useLayoutEffect, useEffect } from 'react';

const MIN_FONT = 16; // px legibility floor
const MAX_FONT = 52; // px hero ceiling (~3.25rem)

/**
 * Length-to-size heuristic — picks a target display size from the question
 * length, mirroring the spec's readability bands.
 */
function heuristicBase(text) {
  const len = (text || '').length;
  if (len < 50) return 52; // hero display
  if (len < 120) return 34; // large prominent
  if (len < 250) return 24; // medium balanced
  return 18; // structured paragraph
}

/**
 * Adaptive auto-fit typography engine.
 * Measures the container, picks a heuristic target from text length, then
 * binary-searches down to the largest size that fits without clipping.
 * Re-runs on text change, dependency change, and container resize.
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

    const target = Math.min(heuristicBase(text), MAX_FONT);
    let lo = MIN_FONT;
    let hi = target;
    let best = MIN_FONT;

    // fast path: target already fits
    el.style.fontSize = `${target}px`;
    if (el.scrollHeight <= availH && el.scrollWidth <= availW) {
      best = target;
    } else {
      // binary search for the largest size that fits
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