import { Trophy, XCircle, CheckCircle2 } from 'lucide-react';
import GlassCard from '@/components/GlassCard';
import RichText from '@/components/RichText';

export default function TestResult({ test, questions, answers, score, total, passed, streakBest }) {
  const pct = total ? Math.round((score / total) * 100) : 0;
  const revealAnswers = (test.answerRevealMode || 'never') === 'after_each';
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10 max-w-2xl mx-auto w-full">
      <GlassCard strong className="w-full p-7 md:p-9 animate-rise">
        <div className="text-center">
          <div className={`mx-auto h-20 w-20 rounded-full flex items-center justify-center mb-4 ${passed ? 'bg-accent2/15 text-accent2 glow-accent2' : 'bg-destructive/15 text-destructive'}`}>
            {passed ? <Trophy className="h-10 w-10" /> : <XCircle className="h-10 w-10" />}
          </div>
          <h1 className="font-display font-extrabold text-3xl">{passed ? 'Passed!' : 'Keep practicing'}</h1>
          <p className="text-muted-foreground mt-2 text-sm">{test.title}</p>
          <p className="font-display font-bold text-5xl mt-5 text-gradient">{pct}%</p>
          <p className="text-sm text-muted-foreground mt-1">{score} / {total} correct · Best streak {streakBest}</p>
        </div>

        {revealAnswers && (
          <div className="mt-8 space-y-3">
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground font-semibold">Review</p>
            {questions.map((q, i) => {
              const chosen = answers[i]?.chosen;
              const correct = chosen === q.correctAnswer;
              return (
                <div key={q.id} className={`rounded-xl border p-4 ${correct ? 'border-accent2/40 bg-accent2/5' : 'border-destructive/40 bg-destructive/5'}`}>
                  <div className="flex items-start gap-2">
                    {correct ? <CheckCircle2 className="h-5 w-5 text-accent2 shrink-0 mt-0.5" /> : <XCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />}
                    <div>
                      {q.textHtml ? (
                        <div className="font-medium"><RichText html={q.textHtml} variant="review" /></div>
                      ) : (
                        <p className="font-medium">{q.text}</p>
                      )}
                      <p className="text-sm text-muted-foreground mt-1">Your answer: <span className={correct ? 'text-accent2 font-medium' : 'text-destructive font-medium'}>{chosen || '—'}</span></p>
                      {!correct && <p className="text-sm text-accent2 mt-0.5">Correct: {q.correctAnswer}</p>}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        {!revealAnswers && (
          <p className="mt-8 text-center text-sm text-muted-foreground">Answer review is disabled for this test.</p>
        )}
      </GlassCard>
    </div>
  );
}