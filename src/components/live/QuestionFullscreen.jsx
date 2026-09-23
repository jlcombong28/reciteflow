import { useEffect } from 'react';
import { Lightbulb, User } from 'lucide-react';
import { useAutoFitText } from '@/hooks/useAutoFitText';
import TimerBar from '@/components/live/TimerBar';
import RichText from '@/components/RichText';

/**
 * Fullscreen, distraction-free question display.
 * Shows the question text (auto-scaled), larger multiple-choice options, and a
 * synced timer bar. Option interaction mirrors the stage so state stays in sync.
 */
export default function QuestionFullscreen({ question, revealed, eliminated = [], pickedWrong = null, interactive = false, onSelectOption, timer, onClose, traineeName }) {
  const hasRich = !!(question?.textHtml && question.textHtml.trim());
  const { containerRef, textRef } = useAutoFitText(hasRich ? question.textHtml : question?.text, 100, [question?.id, question?.textHtml], 200);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!question) return null;
  const isEssay = question.type === 'essay';
  const rawOptions = question.options || [];
  const options = rawOptions.map((o, i) => (typeof o === 'object' ? o : { id: `opt-${i}`, text: o }));
  const isTrueFalse = !isEssay && options.length === 2;
  const gridCols = isTrueFalse ? 'grid-cols-1 sm:grid-cols-2' : options.length === 4 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2';

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-background/95 backdrop-blur-xl animate-fade-in">
      {/* Bare timer bar across the top */}
      <div className="w-full px-6 md:px-12 pt-6 pb-2">
        <TimerBar secondsLeft={timer?.secondsLeft} total={timer?.total} running={timer?.running} enabled={timer?.enabled} bare />
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-6 md:px-12 lg:px-20 pb-8 min-h-0 overflow-hidden">
        <span className="mb-4 shrink-0 text-sm font-semibold px-3 py-1 rounded-full bg-primary/15 text-primary border border-primary/30">
          {isEssay ? 'Essay' : isTrueFalse ? 'True / False' : 'Multiple Choice'}
        </span>

        <div
          ref={containerRef}
          className="w-full max-w-5xl flex-1 min-h-0 flex items-center justify-center overflow-hidden"
        >
          {hasRich ? (
            <div ref={textRef} className="w-full font-display font-bold leading-tight text-center break-words text-foreground">
              <RichText html={question.textHtml} variant="fullscreen" />
            </div>
          ) : (
            <p ref={textRef} className="w-full font-display font-bold leading-tight text-center break-words text-foreground">
              {question.text}
            </p>
          )}
        </div>

        {!isEssay && options.length > 0 && (
          <div className={`mt-6 w-full max-w-5xl shrink-0 grid ${gridCols} gap-3 md:gap-4`}>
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
                  onClick={() => onSelectOption?.(optText)}
                  className={`rounded-2xl border px-6 py-5 flex items-center gap-4 transition-all w-full text-left text-2xl md:text-3xl font-medium ${
                    isPickedWrong
                      ? 'border-destructive bg-destructive/15 glow-danger animate-shake'
                      : isCorrect
                      ? 'border-accent2 bg-accent2/15 glow-accent2 animate-pop'
                      : clickable
                      ? 'border-foreground/10 bg-foreground/5 hover:border-primary/40 hover:bg-primary/5 cursor-pointer'
                      : 'border-foreground/10 bg-foreground/[0.03] opacity-70'
                  }`}
                >
                  <span className="h-10 w-10 shrink-0 rounded-xl bg-foreground/10 flex items-center justify-center text-base font-bold font-display">
                    {String.fromCharCode(65 + i)}
                  </span>
                  <span>{optText}</span>
                </button>
              );
            })}
          </div>
        )}

        {revealed && !isEssay && question.correctAnswer && (
          <div className="mt-8 flex items-center gap-3 text-accent2 text-2xl md:text-3xl font-display font-bold animate-fade-in">
            <Lightbulb className="h-8 w-8" /> {question.correctAnswer}
          </div>
        )}
      </div>

      {traineeName && (
        <div className="shrink-0 pb-8 px-6 flex items-center justify-center gap-3">
          <User className="h-5 w-5 text-muted-foreground" />
          <span className="text-sm uppercase tracking-[0.25em] text-muted-foreground">Reciter</span>
          <span className="font-display font-bold text-2xl md:text-4xl text-primary">{traineeName}</span>
        </div>
      )}
    </div>
  );
}