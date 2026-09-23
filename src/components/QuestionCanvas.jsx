import { useEffect } from 'react';
import { Lightbulb } from 'lucide-react';
import { useAutoFitText } from '@/hooks/useAutoFitText';
import TypeToolbar from '@/components/TypeToolbar';
import RichText from '@/components/RichText';

/**
 * Question Display Canvas — container-filling adaptive typography with a
 * single minimal fluid text-size slider. Supports essay (full-height) and
 * multiple-choice layouts. No special marking is shown for essay questions.
 */
export default function QuestionCanvas({ question, revealed, eliminated = [], pickedWrong = null, interactive = false, onPickOption, zoomPct = 100, onZoom }) {
  const isEssay = question?.type === 'essay';

  // Keyboard hotkeys: Ctrl/Cmd + [ (shrink), ] (grow), 0 (reset)
  useEffect(() => {
    const onKey = (e) => {
      if (!(e.ctrlKey || e.metaKey)) return;
      if (e.key === ']') { e.preventDefault(); onZoom?.((z) => Math.min(200, z + 5)); }
      else if (e.key === '[') { e.preventDefault(); onZoom?.((z) => Math.max(75, z - 5)); }
      else if (e.key === '0') { e.preventDefault(); onZoom?.(100); }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  const hasRich = !!(question?.textHtml && question.textHtml.trim());
  const { containerRef, textRef, baseFont } = useAutoFitText(hasRich ? question.textHtml : question?.text, zoomPct, [question?.id, isEssay, question?.textHtml]);

  if (!question) return null;

  const fontPx = Math.round(baseFont * (zoomPct / 100));
  const rawOptions = question.options || [];
  const options = rawOptions.map((o, i) => (typeof o === 'object' ? o : { id: `opt-${i}`, text: o }));
  const isTrueFalse = options.length === 2;
  const gridCols =
    options.length === 2
      ? 'grid-cols-1'
      : options.length === 4
      ? 'grid-cols-1 sm:grid-cols-2'
      : 'grid-cols-1 sm:grid-cols-2';

  return (
    <div className="relative animate-rise">
      {/* Top row: type badge (non-essay only, left) + fluid slider (right) */}
      <div className="flex items-start justify-between gap-3 mb-4">
        <div className="flex items-center gap-2 pt-1">
          {!isEssay && (
            isTrueFalse ? (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-primary/15 text-primary border border-primary/30">
                True / False
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-2.5 py-1 rounded-full bg-primary/15 text-primary border border-primary/30">
                Multiple Choice
              </span>
            )
          )}
        </div>
        <TypeToolbar zoomPct={zoomPct} onZoom={onZoom} />
      </div>

      {/* Auto-fitting question text */}
      <div
        ref={containerRef}
        className="w-full overflow-y-auto pr-1"
        style={{ minHeight: '1.5em', maxHeight: isEssay ? '46vh' : '24vh' }}
      >
        {hasRich ? (
          <div ref={textRef} className="font-display font-semibold leading-snug break-words">
            <RichText html={question.textHtml} variant="canvas" />
          </div>
        ) : (
          <p
            ref={textRef}
            className="font-display font-semibold leading-snug break-words"
            style={{ fontSize: `${fontPx}px` }}
          >
            {question.text}
          </p>
        )}
      </div>

      {isEssay ? null : (
        <div className={`mt-6 grid ${gridCols} gap-3`}>
          {options.map((opt, i) => {
            const optText = opt.text;
            if (eliminated.includes(optText)) return null;
            const isCorrect = revealed && (opt.is_correct || optText === question.correctAnswer);
            const isPickedWrong = pickedWrong === optText;
            const clickable = interactive && !isPickedWrong && !revealed;
            return (
              <button
                key={opt.id || i}
                type="button"
                disabled={!clickable}
                onClick={() => onPickOption?.(optText)}
                className={`rounded-xl border px-4 py-3.5 flex items-center gap-3 transition-all w-full text-left ${
                  isPickedWrong
                    ? 'border-destructive bg-destructive/15 glow-danger animate-shake'
                    : isCorrect
                    ? 'border-accent2 bg-accent2/15 glow-accent2 animate-pop'
                    : clickable
                    ? 'border-foreground/10 bg-foreground/5 hover:border-primary/40 hover:bg-primary/5 cursor-pointer'
                    : 'border-foreground/10 bg-foreground/[0.03] opacity-70'
                }`}
              >
                <span className="h-7 w-7 shrink-0 rounded-lg bg-foreground/10 flex items-center justify-center text-sm font-bold font-display">
                  {String.fromCharCode(65 + i)}
                </span>
                <span className="font-medium">{optText}</span>
              </button>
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