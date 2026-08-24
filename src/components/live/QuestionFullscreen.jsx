import { useEffect } from 'react';
import { Minimize2, Lightbulb } from 'lucide-react';
import { useAutoFitText } from '@/hooks/useAutoFitText';

/**
 * Fullscreen, distraction-free question display.
 * Shows only the question text (auto-scaled to fill the screen) plus the
 * answer key once revealed. No board, footer, or hotkey bar.
 */
export default function QuestionFullscreen({ question, revealed, onClose }) {
  const { containerRef, textRef } = useAutoFitText(question?.text, 100, [question?.id], 240);

  useEffect(() => {
    const onKey = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  if (!question) return null;
  const isEssay = question.type === 'essay';
  const isTrueFalse = !isEssay && question.options?.length === 2;

  return (
    <div className="fixed inset-0 z-[60] flex flex-col bg-background/95 backdrop-blur-xl animate-fade-in">
      <button
        onClick={onClose}
        title="Exit fullscreen (Esc)"
        className="absolute top-5 right-5 inline-flex items-center gap-2 rounded-xl glass px-4 py-2.5 text-sm font-medium hover:bg-foreground/10 transition z-10"
      >
        <Minimize2 className="h-4 w-4 text-primary" /> Exit
      </button>

      <div className="flex-1 flex flex-col items-center justify-center px-6 md:px-16 lg:px-24 py-20">
        <span className="mb-8 text-sm font-semibold px-3 py-1 rounded-full bg-primary/15 text-primary border border-primary/30">
          {isEssay ? 'Essay' : isTrueFalse ? 'True / False' : 'Multiple Choice'}
        </span>

        <div ref={containerRef} className="w-full max-w-6xl flex-1 flex items-center justify-center">
          <p
            ref={textRef}
            className="font-display font-bold leading-tight text-center break-words text-foreground"
          >
            {question.text}
          </p>
        </div>

        {revealed && !isEssay && question.correctAnswer && (
          <div className="mt-8 flex items-center gap-3 text-accent2 text-2xl md:text-4xl font-display font-bold animate-fade-in">
            <Lightbulb className="h-8 w-8 md:h-10 md:w-10" /> {question.correctAnswer}
          </div>
        )}
      </div>
    </div>
  );
}