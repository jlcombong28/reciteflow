import { Check } from 'lucide-react';

export default function NumberGrid({ questions, doneMap, activeId, onSelect }) {
  if (!questions.length) {
    return (
      <div className="glass rounded-2xl p-10 text-center text-muted-foreground">
        No questions in this session yet.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 gap-2.5 sm:gap-3">
      {questions.map((q, i) => {
        const isDone = doneMap[q.id];
        const isActive = activeId === q.id && !isDone;
        let cls = 'border-primary/40 text-primary hover:border-primary hover:glow-primary';
        if (isActive) cls = 'border-primary text-primary-foreground bg-primary animate-pulse-glow';
        else if (isDone) cls = 'border-foreground/5 text-muted-foreground/40 bg-foreground/[0.02]';

        return (
          <button
            key={q.id}
            disabled={isDone}
            onClick={() => onSelect(q, i)}
            className={`relative aspect-square rounded-xl border bg-foreground/5 backdrop-blur-md transition-all duration-200 flex flex-col items-center justify-center font-display font-bold text-lg ${cls} ${
              !isDone && !isActive ? 'hover:scale-105' : ''
            } ${isDone ? 'cursor-not-allowed' : 'cursor-pointer'}`}
          >
            {isDone ? <Check className="h-5 w-5" /> : <span>{i + 1}</span>}
            {q.type === 'essay' && !isDone && (
              <span className="absolute top-1 right-1 h-1.5 w-1.5 rounded-full bg-accent2" />
            )}
          </button>
        );
      })}
    </div>
  );
}