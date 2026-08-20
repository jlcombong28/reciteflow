import { useState, useEffect } from 'react';
import { Lightbulb, PenLine } from 'lucide-react';
import { useAutoFitText } from '@/hooks/useAutoFitText';
import TypeToolbar from '@/components/TypeToolbar';

const SPACING_CLASS = {
  tight: 'leading-tight',
  normal: 'leading-snug',
  relaxed: 'leading-relaxed',
};

/**
 * Question Display Canvas — adaptive container-filling typography with a
 * floating manual zoom & refit toolbar. Supports essay (full-height centering)
 * and multiple-choice layouts.
 */
export default function QuestionCanvas({ question, revealed }) {
  const isEssay = question?.type === 'essay';
  const [preset, setPreset] = useState('auto'); // auto | focus | compact | custom
  const [zoomPct, setZoomPct] = useState(100);
  const [spacing, setSpacing] = useState('normal');

  const applyPreset = (p) => {
    setPreset(p);
    if (p === 'auto') { setZoomPct(100); setSpacing('normal'); }
    else if (p === 'focus') { setZoomPct(160); setSpacing('tight'); }
    else if (p === 'compact') { setZoomPct(90); setSpacing('relaxed'); }
  };
  const reset = () => applyPreset('auto');

  // Keyboard hotkeys: Ctrl/Cmd + [ (shrink), ] (grow), 0 (reset)
  useEffect(() => {
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      if (e.key === ']') { e.preventDefault(); setPreset('custom'); setZoomPct((z) => Math.min(200, z + 5)); }
      else if (e.key === '[') { e.preventDefault(); setPreset('custom'); setZoomPct((z) => Math.max(75, z - 5)); }
      else if (e.key === '0') { e.preventDefault(); reset(); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const { containerRef, textRef, baseFont } = useAutoFitText(question?.text, [question?.id, isEssay, spacing, preset]);

  if (!question) return null;

  const fontPx = Math.round(baseFont * (zoomPct / 100));
  const options = question.options || [];
  const isTrueFalse = options.length === 2;
  const gridCols =
    options.length === 2
      ? 'grid-cols-1'
      : options.length === 4
      ? 'grid-cols-1 sm:grid-cols-2'
      : 'grid-cols-1 sm:grid-cols-2';

  return (
    <div className="relative animate-rise">
      {/* Top row: type badge (left) + typography toolbar (right) */}
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-2 pt-1">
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
        <TypeToolbar
          preset={preset}
          zoomPct={zoomPct}
          spacing={spacing}
          onPreset={applyPreset}
          onZoom={setZoomPct}
          onSpacing={setSpacing}
          onReset={reset}
        />
      </div>

      {/* Auto-fitting question text */}
      <div
        ref={containerRef}
        className="w-full overflow-y-auto pr-1"
        style={{ minHeight: '1.5em', maxHeight: isEssay ? '46vh' : '24vh' }}
      >
        <p
          ref={textRef}
          className={`font-display font-semibold ${SPACING_CLASS[spacing]} break-words`}
          style={{ fontSize: `${fontPx}px` }}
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