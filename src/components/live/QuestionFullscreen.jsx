import { useEffect } from 'react';
import { Minimize2, Lightbulb } from 'lucide-react';
import { useAutoFitText } from '@/hooks/useAutoFitText';
import TimerBar from '@/components/live/TimerBar';

/**
 * Fullscreen, distraction-free question display.
 * Shows the question text (auto-scaled), larger multiple-choice options, and a
 * synced timer bar. Option interaction mirrors the stage so state stays in sync.
 */
export default function QuestionFullscreen({ question, revealed, eliminated = [], pickedWrong = null, interactive = false, onSelectOption, timer, onClose }) {
  const { containerRef, textRef } = useAutoFitText(question?.text, 100, [question?.id], 200);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!question) return null;
  const isEssay = question.type === 'essay';
  const options = question.options || [];
  const isTrueFalse = !isEssay && options.length === 2;
  const gridCols = isTrueFalse ? 'grid-cols-1 sm:grid-cols-2' : options.length === 4 ? 'grid-cols-1 sm:grid-cols-2' : 'grid-cols-1 sm:grid-cols-2';

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-background/95 backdrop-blur-xl animate-fade-in">
      {/* Top bar: synced timer + exit */}
      <div className="flex items-center gap-3 p-4 md:p-5">
        <div className="flex-1 max-w-3xl">
          <TimerBar secondsLeft={timer?.secondsLeft} total={timer?.total} running={timer?.running} enabled={timer?.enabled} />
        </div>
        <button
          onClick={onClose}
          title="Exit fullscreen (Esc)"
          className="inline-flex items-center gap-2 rounded-xl glass px-4 py-2.5 text-sm font-medium hover:bg-foreground/10 transition shrink-0"
        >
          <Minimize2 className="h-4 w-4 text-primary" /> Exit
        </button>
      </div>

      <div className="flex-1 flex flex-col items-center justify-center px-6 md:px-12 lg:px-20 pb-10 overflow-hidden">
        <span className="mb-6 text-sm font-semibold px-3 py-1 rounded-full bg-primary/15 text-primary border border-primary/30">
          {isEssay ? 'Essay' : isTrueFalse ? 'True / False' : 'Multiple Choice'}
        </span>

        <div
          ref={containerRef}
          className="w-full max-w-5xl overflow-hidden flex items-center justify-center"
          style={{ minHeight: '6vh', maxHeight: '32vh' }}
        >
          <p ref={textRef} className="font-display font-bold leading-tight text-center break-words text-foreground">
            {question.text}
          </p>
        </div>

        {!isEssay && options.length > 0 && (
          <div className={`mt-8 w-full max-w-5xl grid ${gridCols} gap-4`}>
            {options.map((opt, i) => {
              if (eliminated.includes(opt)) return null;
              const isCorrect = revealed && opt === question.correctAnswer;
              const isPickedWrong = pickedWrong === opt;
              const clickable = interactive && !isPickedWrong && !revealed;
              return (
                <button
                  key={i}
                  type="button"
                  disabled={!clickable}
                  onClick={() => onSelectOption?.(opt)}
                  className={`rounded-2xl border px-6 py-6 flex items-center gap-4 transition-all w-full text-left text-xl md:text-2xl font-medium ${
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
                  <span>{opt}</span>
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
    </div>
  );
}