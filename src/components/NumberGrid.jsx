import { Check } from 'lucide-react';

export default function NumberGrid({ questions, doneMap, activeId, sweepId, lockedId, interactive = true, onSelect }) {
  if (!questions.length) {
    return (
      <div className="glass rounded-2xl p-10 text-center text-muted-foreground">
        No questions in this session yet.
      </div>
    );
  }

  return (
    <div className="grid grid-cols-4 sm:grid-cols-5 md:grid-cols-6 lg:grid-cols-8 gap-3 sm:gap-4">
      {questions.map((q, i) => {
        const isDone = doneMap[q.id];
        const isActive = activeId === q.id && !isDone;
        const isSweep = sweepId === q.id;
        const isLocked = lockedId === q.id;
        let cls = 'border-border text-primary hover:border-primary hover:glow-primary';
        if (isLocked) cls = 'border-lime-400 text-lime-500 bg-lime-400/20 scale-110 shadow-[0_0_30px_rgba(163,230,53,0.6)]';
        else if (isSweep) cls = 'border-sky-400 text-sky-500 bg-sky-400/10 scale-105 ring-4 ring-sky-400';
        else if (isActive) cls = 'border-primary text-primary-foreground bg-primary animate-pulse-glow';
        else if (isDone) cls = 'border-foreground/5 text-muted-foreground/40 bg-foreground/[0.02]';

        return (
          <button
            key={q.id}
            disabled={isDone || !interactive}
            onClick={() => onSelect(q, i)}
            style={{ animationDelay: `${Math.min(i * 18, 420)}ms` }}
            className={`relative aspect-square rounded-2xl border bg-card/70 backdrop-blur-md transition-all duration-200 flex flex-col items-center justify-center font-display font-extrabold text-2xl sm:text-3xl animate-rise ${cls} ${
              !isDone && !isActive && !isSweep && !isLocked ? 'hover:scale-105' : ''
            } ${isDone || !interactive ? 'cursor-not-allowed' : 'cursor-pointer'}`}
          >
            {isDone ? <Check className="h-7 w-7" /> : <span>{i + 1}</span>}
          </button>
        );
      })}
    </div>
  );
}