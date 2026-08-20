import { useRef, useState, useLayoutEffect, useEffect } from 'react';
import { Lightbulb, PenLine } from 'lucide-react';

const MIN_FONT = 16; // px floor for legibility
const MAX_FONT = 44; // px ceiling

/**
 * Measures the available space and picks the largest font size (between
 * MIN_FONT and MAX_FONT) that lets the text fit within its container without
 * clipping. Re-runs on container resize and when the text changes.
 */
function useAutoFit(text, deps = []) {
  const containerRef = useRef(null);
  const textRef = useRef(null);
  const [fontSize, setFontSize] = useState(MAX_FONT);

  const fit = () => {
    const el = textRef.current;
    const box = containerRef.current;
    if (!el || !box) return;
    // Reset to inline auto so measurement reflects natural content size.
    el.style.fontSize = '';
    el.style.whiteSpace = 'normal';

    const availH = box.clientHeight;
    const availW = box.clientWidth;

    let lo = MIN_FONT;
    let hi = MAX_FONT;
    let best = MIN_FONT;
    // Binary search for the largest size that fits.
    while (lo <= hi) {
      const mid = Math.floor((lo + hi) / 2);
      el.style.fontSize = `${mid}px`;
      // scrollHeight accounts for wrapping; check horizontal overflow too.
      if (el.scrollHeight <= availH && el.scrollWidth <= availW) {
        best = mid;
        lo = mid + 1;
      } else {
        hi = mid - 1;
      }
    }
    el.style.fontSize = `${best}px`;
    setFontSize(best);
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

  return { containerRef, textRef, fontSize };
}

export default function QuestionDisplay({ question, revealed }) {
  const isEssay = question?.type === 'essay';
  const { containerRef, textRef, fontSize } = useAutoFit(question?.text, [question?.id, isEssay]);

  if (!question) return null;

  const options = question.options || [];
  const isTrueFalse = options.length === 2;
  const gridCols =
    options.length === 2
      ? 'grid-cols-1'
      : options.length === 4
      ? 'grid-cols-1 sm:grid-cols-2'
      : 'grid-cols-1 sm:grid-cols-2';

  return (
    <div className="animate-rise">
      <div className="flex items-center gap-2 mb-4">
        {isEssay ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-accent2/15 text-accent2 border border-accent2/30">
            <PenLine className="h-3.5 w-3.5" /> Essay
          </span>
        ) : isTrueFalse ? (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-primary/15 text-primary border border-primary/30">
            True / False
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-primary/15 text-primary border border-primary/30">
            Multiple Choice
          </span>
        )}
      </div>

      {/* Auto-fitting question text */}
      <div ref={containerRef} className="w-full overflow-hidden" style={{ minHeight: '1.5em', maxHeight: '42vh' }}>
        <p
          ref={textRef}
          className="font-display font-semibold leading-snug break-words"
          style={{ fontSize: `${fontSize}px` }}
        >
          {question.text}
        </p>
      </div>

      {isEssay ? null : (
        <div className={`mt-6 grid ${gridCols} gap-3`}>
          {options.map((opt, i) => {
            const isCorrect = revealed && opt === question.correctAnswer;
            return (
              <div
                key={i}
                className={`rounded-xl border px-4 py-3.5 flex items-center gap-3 transition-all ${
                  isCorrect
                    ? 'border-accent2 bg-accent2/15 glow-accent2 animate-pop'
                    : revealed
                    ? 'border-foreground/10 bg-foreground/[0.03] opacity-60'
                    : 'border-foreground/10 bg-foreground/5 hover:border-primary/40'
                }`}
              >
                <span className="h-7 w-7 shrink-0 rounded-lg bg-foreground/10 flex items-center justify-center text-sm font-bold font-display">
                  {String.fromCharCode(65 + i)}
                </span>
                <span className="font-medium">{opt}</span>
              </div>
            );
          })}
        </div>
      )}

      {revealed && !isEssay && (
        <div className="mt-5 flex items-center gap-2 text-accent2 text-sm animate-fade-in">
          <Lightbulb className="h-4 w-4" /> Answer key revealed: <strong>{question.correctAnswer}</strong>
        </div>
      )}
    </div>
  );
}