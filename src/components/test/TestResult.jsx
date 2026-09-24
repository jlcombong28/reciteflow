import { useRef, useState } from 'react';
import html2canvas from 'html2canvas';
import { Trophy, XCircle, CheckCircle2, Lightbulb, RotateCcw, CircleDot, Download, Loader2 } from 'lucide-react';
import GlassCard from '@/components/GlassCard';
import RichText from '@/components/RichText';
import { SCORING_STRATEGIES } from '@/lib/scoring';
import { isRatingType, valueLabel, ratingTargetLabel } from '@/lib/ratingScales';

export default function TestResult({ test, questions, histories, score, total, passed, streakBest, nickname }) {
  const cardRef = useRef(null);
  const [downloading, setDownloading] = useState(false);

  const download = async () => {
    if (!cardRef.current || downloading) return;
    setDownloading(true);
    try {
      const canvas = await html2canvas(cardRef.current, { backgroundColor: '#ffffff', scale: 2 });
      const url = canvas.toDataURL('image/png');
      const a = document.createElement('a');
      a.href = url;
      a.download = `${nickname || 'result'}_result.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
    } catch { /* ignore */ }
    setDownloading(false);
  };

  const pct = total ? Math.round((score / total) * 100) : 0;
  const allowReview = !!(test.behavior_settings || {}).allow_review_answers;
  const strategyLabel = SCORING_STRATEGIES.find((s) => s.value === (test.behavior_settings?.scoring_strategy))?.label;

  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-4 py-10 max-w-2xl mx-auto w-full">
      <GlassCard strong ref={cardRef} className="w-full p-7 md:p-9 animate-rise">
        <div className="text-center">
          {nickname && <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground mb-2 font-mono">{nickname}</p>}
          <div className={`mx-auto h-20 w-20 rounded-full flex items-center justify-center mb-4 ${passed ? 'bg-accent2/15 text-accent2 glow-accent2' : 'bg-destructive/15 text-destructive'}`}>
            {passed ? <Trophy className="h-10 w-10" /> : <XCircle className="h-10 w-10" />}
          </div>
          <h1 className="font-display font-extrabold text-3xl">{passed ? 'Passed!' : 'Keep practicing'}</h1>
          <p className="text-muted-foreground mt-2 text-sm">{test.title}</p>
          <p className="font-display font-bold text-5xl mt-5 text-gradient">{pct}%</p>
          <p className="text-sm text-muted-foreground mt-1">{score} / {total} points · Best streak {streakBest}{strategyLabel ? ` · ${strategyLabel}` : ''}</p>
        </div>

        {allowReview ? (
          <div className="mt-8 space-y-3">
            <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground font-semibold">Review</p>
            {questions.map((q, i) => {
              const hist = histories[i] || [];
              const isRating = isRatingType(q.question_type);
              const isSurvey = isRating && q.is_graded === false;
              const lastCorrect = hist.length ? hist[hist.length - 1].is_correct : false;
              const anyCorrect = hist.some((h) => h.is_correct);
              const correct = isSurvey ? null : lastCorrect || anyCorrect;
              const lastVal = hist.length ? hist[hist.length - 1].selected_option_text : '';
              const answerLabel = isRating ? (lastVal ? valueLabel(q, Number(lastVal)) : '—') : (lastVal || '—');
              const cardCls = correct === null
                ? 'border-foreground/15 bg-foreground/[0.02]'
                : correct
                ? 'border-accent2/40 bg-accent2/5'
                : 'border-destructive/40 bg-destructive/5';
              return (
                <div key={q.id} className={`rounded-xl border p-4 ${cardCls}`}>
                  <div className="flex items-start gap-2">
                    {correct === null ? (
                      <CircleDot className="h-5 w-5 text-muted-foreground shrink-0 mt-0.5" />
                    ) : correct ? (
                      <CheckCircle2 className="h-5 w-5 text-accent2 shrink-0 mt-0.5" />
                    ) : (
                      <XCircle className="h-5 w-5 text-destructive shrink-0 mt-0.5" />
                    )}
                    <div className="flex-1">
                      {q.textHtml ? (
                        <div className="font-medium"><RichText html={q.textHtml} variant="review" /></div>
                      ) : (
                        <p className="font-medium">{q.text}</p>
                      )}
                      {isSurvey && <span className="inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full bg-foreground/10 text-muted-foreground mt-1">Survey</span>}
                      {hist.length > 1 && (
                        <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1"><RotateCcw className="h-3 w-3" /> {hist.length} attempts · {hist.filter((h) => h.is_correct).length} correct</p>
                      )}
                      <p className="text-sm text-muted-foreground mt-1">
                        Your answer: <span className={correct === false ? 'text-destructive font-medium' : correct === true ? 'text-accent2 font-medium' : 'text-foreground font-medium'}>
                          {answerLabel}
                        </span>
                      </p>
                      {correct === false && q.is_graded && <p className="text-sm text-accent2 mt-0.5">Correct: {ratingTargetLabel(q)}</p>}
                      {q.general_rationale && (
                        <div className="mt-2 rounded-lg border border-accent2/20 bg-accent2/5 p-2.5">
                          <p className="text-xs text-accent2 flex items-center gap-1 mb-0.5"><Lightbulb className="h-3 w-3" /> Rationale</p>
                          <div className="text-sm text-muted-foreground"><RichText html={q.general_rationale} variant="review" /></div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <p className="mt-8 text-center text-sm text-muted-foreground">Answer review is disabled for this test.</p>
        )}

        <div className="mt-8 flex justify-center">
          <button
            onClick={download}
            disabled={downloading}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-accent2 text-primary-foreground font-semibold px-5 py-3 hover:opacity-90 transition disabled:opacity-60"
          >
            {downloading ? <Loader2 className="h-4 w-4 animate-spin" /> : <Download className="h-4 w-4" />}
            {downloading ? 'Preparing…' : 'Download Result'}
          </button>
        </div>
      </GlassCard>
    </div>
  );
}