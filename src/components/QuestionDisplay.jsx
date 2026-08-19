import { Lightbulb, PenLine } from 'lucide-react';

function fontSizeFor(text) {
  const len = (text || '').length;
  if (len < 60) return 'text-3xl md:text-4xl';
  if (len < 120) return 'text-2xl md:text-3xl';
  if (len < 220) return 'text-xl md:text-2xl';
  return 'text-lg md:text-xl';
}

export default function QuestionDisplay({ question, revealed }) {
  if (!question) return null;

  const isEssay = question.type === 'essay';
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

      <p className={`font-display font-semibold leading-snug ${fontSizeFor(question.text)}`}>{question.text}</p>

      {isEssay ? (
        <div className="mt-6">
          <div className="glass rounded-xl p-5 border-l-4 border-l-accent2">
            <div className="flex items-center gap-2 text-accent2 text-xs uppercase tracking-wider mb-2">
              <PenLine className="h-3.5 w-3.5" /> Open-Ended Prompt
            </div>
            <p className="text-sm text-muted-foreground">
              Trainee responds orally. Facilitator evaluates depth, accuracy, and clarity. No answer key to reveal.
            </p>
          </div>
        </div>
      ) : (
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