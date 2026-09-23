import { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { ChevronLeft, ChevronRight, Flag, Flame, CheckCircle2, XCircle } from 'lucide-react';
import GlassCard from '@/components/GlassCard';
import RichText from '@/components/RichText';

/**
 * Lightweight, lag-free test runner: one question at a time, countdown timer,
 * streak rewards, free navigation, and auto-submit on timeout.
 */
export default function TestRunner({ test, questions, onSubmit }) {
  const [idx, setIdx] = useState(0);
  const [answers, setAnswers] = useState(() => questions.map(() => ({ chosen: '' })));
  const [secondsLeft, setSecondsLeft] = useState(test.timeLimitMinutes * 60);
  const [streak, setStreak] = useState(0);
  const [streakBest, setStreakBest] = useState(0);
  const submittedRef = useRef(false);

  const total = questions.length;
  const q = questions[idx];
  const revealAnswers = (test.answerRevealMode || 'never') === 'after_each';
  const answeredCount = answers.filter((a) => a.chosen).length;

  const finish = (finalAnswers) => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    onSubmit(finalAnswers || answers, streakBest);
  };

  useEffect(() => {
    if (secondsLeft <= 0) { finish(answers); return; }
    const t = setInterval(() => setSecondsLeft((s) => s - 1), 1000);
    return () => clearInterval(t);
  }, [secondsLeft]);

  const choose = (opt) => {
    setAnswers((prev) => {
      const next = [...prev];
      if (next[idx].chosen) return prev;
      next[idx] = { chosen: opt };
      if (opt === q.correctAnswer) {
        setStreak((s) => {
          const ns = s + 1;
          setStreakBest((b) => Math.max(b, ns));
          if (ns >= 3) confetti({ particleCount: 60, spread: 60, origin: { y: 0.7 }, colors: ['#A3E635', '#38BDF8'] });
          return ns;
        });
      } else {
        setStreak(0);
      }
      return next;
    });
  };

  const go = (dir) => setIdx((i) => Math.max(0, Math.min(total - 1, i + dir)));

  const mm = String(Math.floor(Math.max(0, secondsLeft) / 60)).padStart(2, '0');
  const ss = String(Math.max(0, secondsLeft) % 60).padStart(2, '0');
  const danger = secondsLeft <= 30;

  return (
    <div className="min-h-screen flex flex-col px-4 py-6 max-w-3xl mx-auto w-full">
      <div className="flex items-center justify-between gap-3 mb-4">
        <span className={`font-display font-bold text-lg ${danger ? 'text-destructive animate-pulse' : 'text-primary'}`}>{mm}:{ss}</span>
        <div className="flex-1 h-2 rounded-full bg-foreground/10 overflow-hidden">
          <div className="h-full bg-gradient-to-r from-primary to-accent2 transition-all" style={{ width: `${(answeredCount / total) * 100}%` }} />
        </div>
        {streak > 0 ? (
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold transition-all ${streak >= 3 ? 'bg-accent2/20 text-accent2 glow-accent2 animate-pulse-glow' : 'bg-accent2/10 text-accent2'}`} style={{ fontSize: `${0.875 + Math.min(streak, 6) * 0.03}rem` }}>
            <Flame className="h-4 w-4" /> {streak} streak
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium bg-foreground/5 text-muted-foreground">
            <Flame className="h-4 w-4 opacity-40" /> 0
          </span>
        )}
      </div>

      <GlassCard strong className="p-6 md:p-8 flex-1 flex flex-col animate-rise" key={q.id}>
        <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground mb-3">Question {idx + 1} of {total}</p>
        {q.textHtml ? (
          <div className="font-display font-bold text-xl md:text-2xl leading-snug"><RichText html={q.textHtml} variant="test" /></div>
        ) : (
          <p className="font-display font-bold text-xl md:text-2xl leading-snug">{q.text}</p>
        )}

        <div className="mt-6 grid gap-3">
          {q.options.map((opt, i) => {
            const chosen = answers[idx].chosen === opt;
            const reveal = revealAnswers && !!answers[idx].chosen;
            const isCorrect = opt === q.correctAnswer;
            const cls = reveal
              ? isCorrect
                ? 'border-accent2 bg-accent2/15 glow-accent2'
                : chosen
                  ? 'border-destructive bg-destructive/15'
                  : 'border-foreground/10 bg-foreground/5 opacity-60'
              : chosen
                ? 'border-primary bg-primary/15'
                : 'border-foreground/10 bg-foreground/5 hover:border-primary/40';
            return (
              <button
                key={i}
                onClick={() => choose(opt)}
                disabled={!!answers[idx].chosen}
                className={`rounded-xl border px-5 py-4 flex items-center gap-3 text-left transition-all w-full ${cls} disabled:cursor-default`}
              >
                <span className="h-8 w-8 shrink-0 rounded-lg bg-foreground/10 flex items-center justify-center text-sm font-bold font-display">{String.fromCharCode(65 + i)}</span>
                <span className="font-medium">{opt}</span>
                {reveal && isCorrect && <CheckCircle2 className="h-5 w-5 text-accent2 ml-auto" />}
                {reveal && chosen && !isCorrect && <XCircle className="h-5 w-5 text-destructive ml-auto" />}
                {!reveal && chosen && <CheckCircle2 className="h-5 w-5 text-primary ml-auto" />}
              </button>
            );
          })}
        </div>

        <div className="mt-auto pt-6 flex items-center justify-between">
          <button onClick={() => go(-1)} disabled={idx === 0} className="inline-flex items-center gap-1.5 rounded-xl glass px-4 py-2.5 text-sm hover:bg-foreground/10 transition disabled:opacity-40">
            <ChevronLeft className="h-4 w-4" /> Prev
          </button>
          {idx < total - 1 ? (
            <button onClick={() => go(1)} className="inline-flex items-center gap-1.5 rounded-xl glass px-4 py-2.5 text-sm hover:bg-foreground/10 transition">
              Next <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <button onClick={() => finish()} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-accent2 to-primary text-primary-foreground font-semibold px-5 py-2.5 hover:opacity-90 transition">
              <Flag className="h-4 w-4" /> Submit
            </button>
          )}
        </div>
      </GlassCard>
    </div>
  );
}