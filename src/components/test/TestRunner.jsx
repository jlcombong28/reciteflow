import { useState, useEffect, useRef } from 'react';
import confetti from 'canvas-confetti';
import { ChevronLeft, ChevronRight, Flag, Flame, CheckCircle2, XCircle, RotateCcw, Lightbulb, Clock, CircleDot } from 'lucide-react';
import GlassCard from '@/components/GlassCard';
import RichText from '@/components/RichText';
import CircularTimer from '@/components/CircularTimer';
import { useQuestionTimer } from '@/hooks/useQuestionTimer';
import RatingControl from '@/components/test/RatingControl';
import { isRatingType, valueLabel, ratingTargetLabel } from '@/lib/ratingScales';

/**
 * Test runner with per-item retake, wrong-choice elimination, per-question
 * timers, an attempt counter, optional rationale reveal, and multi-attempt
 * scoring history handed to the finalize step.
 */
export default function TestRunner({ test, questions, onSubmit }) {
  const [idx, setIdx] = useState(0);
  const [histories, setHistories] = useState(() => questions.map(() => []));
  const [locked, setLocked] = useState(() => questions.map(() => false));
  const [eliminated, setEliminated] = useState(() => questions.map(() => []));
  const [pickedWrong, setPickedWrong] = useState(null);
  const [feedback, setFeedback] = useState(null); // 'wrong' | 'correct' | 'timeout'
  const [showRationale, setShowRationale] = useState(() => questions.map(() => false));
  const quizLimit = (test.time_limit_mode || 'per_quiz') === 'per_quiz' ? (test.timeLimitMinutes || 30) * 60 : 0;
  const [quizSecondsLeft, setQuizSecondsLeft] = useState(quizLimit);
  const [streak, setStreak] = useState(0);
  const [streakBest, setStreakBest] = useState(0);
  const submittedRef = useRef(false);
  const historiesRef = useRef(histories);
  historiesRef.current = histories;

  const total = questions.length;
  const q = questions[idx];
  const isRating = q?.type === 'rating' || isRatingType(q?.question_type);
  const b = test.behavior_settings || {};
  const timeMode = test.time_limit_mode || 'per_quiz';
  const itemLimit = timeMode === 'per_question' ? q?.time_limit_sec || 0 : 0;
  const maxAttempts = (Number(b.max_retakes_per_item ?? 1) || 0) + 1;
  const allowRetake = !!b.allow_item_retake_on_wrong;
  const allowReview = !!b.allow_review_answers;
  const revealAnswers = (test.answerRevealMode || 'never') === 'after_each';

  const finish = (finalHistories) => {
    if (submittedRef.current) return;
    submittedRef.current = true;
    onSubmit(finalHistories || historiesRef.current, streakBest);
  };

  // Quiz-level countdown
  useEffect(() => {
    if (timeMode !== 'per_quiz' || quizSecondsLeft <= 0) return;
    const t = setInterval(() => setQuizSecondsLeft((s) => {
      if (s <= 1) { clearInterval(t); finish(); return 0; }
      return s - 1;
    }), 1000);
    return () => clearInterval(t);
  }, [timeMode, quizSecondsLeft]);

  // Expiration mid-test
  useEffect(() => {
    if (!test.expirationDate) return;
    if (new Date(test.expirationDate).getTime() <= Date.now()) { finish(); return; }
    const t = setInterval(() => {
      if (new Date(test.expirationDate).getTime() <= Date.now()) { clearInterval(t); finish(); }
    }, 5000);
    return () => clearInterval(t);
  }, []);

  const lockItem = (showRev) => {
    setLocked((l) => { const n = [...l]; n[idx] = true; return n; });
    if (showRev) setShowRationale((s) => { const n = [...s]; n[idx] = true; return n; });
  };

  const recordAttempt = (optText, isTimeout = false) => {
    const selected = optText ? q.options.find((o) => o.text === optText) : null;
    const isCorrect = !isTimeout && !!(selected?.is_correct);
    const attempt = {
      attempt_number: (histories[idx]?.length || 0) + 1,
      selected_option_ids: optText ? [selected?.id || optText] : [],
      selected_option_text: optText || '',
      is_correct: isCorrect,
      points_awarded: isCorrect ? (q.points || 1) : 0,
      time_spent_seconds: itemLimit ? Math.max(0, itemLimit - itemTimer.secondsLeft) : 0,
    };
    setHistories((h) => { const n = [...h]; n[idx] = [...(n[idx] || []), attempt]; return n; });
    return isCorrect;
  };

  const onItemExpire = () => {
    if (locked[idx]) return;
    recordAttempt(null, true);
    setFeedback('timeout');
    lockItem(allowReview);
    setStreak(0);
    setTimeout(() => { setFeedback(null); go(1); }, 1200);
  };

  const itemTimer = useQuestionTimer(itemLimit, { onExpire: onItemExpire, autoStart: !locked[idx] });

  // Reset per-question timer when navigating to a fresh question
  useEffect(() => {
    if (timeMode === 'per_question' && !locked[idx] && itemLimit) itemTimer.reset(itemLimit);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [idx]);

  // Clear leftover feedback / wrong-pick highlight when moving between questions.
  // Without this, a stale `feedback` from the previous question disables options
  // on the next one (options use `disabled={… || !!feedback}`), leaving the quiz stuck.
  useEffect(() => {
    setFeedback(null);
    setPickedWrong(null);
  }, [idx]);

  const choose = (optText) => {
    if (locked[idx] || feedback) return;
    if (eliminated[idx].includes(optText)) return;
    const isCorrect = recordAttempt(optText);
    if (isCorrect) {
      setFeedback('correct');
      setStreak((s) => {
        const ns = s + 1;
        setStreakBest((bb) => Math.max(bb, ns));
        if (ns >= 3) confetti({ particleCount: 60, spread: 60, origin: { y: 0.7 }, colors: ['#A3E635', '#38BDF8'] });
        return ns;
      });
      lockItem(allowReview || revealAnswers);
      itemTimer.stop();
      return;
    }
    // wrong
    setStreak(0);
    setFeedback('wrong');
    setPickedWrong(optText);
    const attemptsUsed = (histories[idx]?.length || 0) + 1;
    const canRetake = allowRetake && attemptsUsed < maxAttempts;
    if (b.remove_wrong_choice_on_retake && canRetake) {
      setEliminated((e) => { const n = [...e]; n[idx] = [...n[idx], optText]; return n; });
    }
    if (canRetake) {
      setTimeout(() => {
        setPickedWrong(null);
        setFeedback(null);
        if (itemLimit) itemTimer.reset(itemLimit);
      }, 900);
      return;
    }
    // no retake available → lock, reveal
    lockItem(allowReview || revealAnswers);
    itemTimer.stop();
  };

  const chooseRating = (rawValue) => {
    if (locked[idx] || feedback) return;
    const value = Number(rawValue);
    const graded = !!q.is_graded;
    const isCorrect = graded && value === Number(q.rating_target);
    const attempt = {
      attempt_number: (histories[idx]?.length || 0) + 1,
      selected_option_ids: [String(value)],
      selected_option_text: String(value),
      is_correct: isCorrect,
      points_awarded: isCorrect ? (q.points || 1) : 0,
      time_spent_seconds: itemLimit ? Math.max(0, itemLimit - itemTimer.secondsLeft) : 0,
    };
    setHistories((h) => { const n = [...h]; n[idx] = [...(n[idx] || []), attempt]; return n; });
    if (graded && isCorrect) {
      setFeedback('correct');
      setStreak((s) => {
        const ns = s + 1;
        setStreakBest((bb) => Math.max(bb, ns));
        if (ns >= 3) confetti({ particleCount: 60, spread: 60, origin: { y: 0.7 }, colors: ['#A3E635', '#38BDF8'] });
        return ns;
      });
    } else if (graded) {
      setFeedback('wrong');
      setStreak(0);
    } else {
      setFeedback('recorded');
    }
    lockItem(allowReview || (graded && revealAnswers));
    itemTimer.stop();
  };

  const go = (dir) => setIdx((i) => Math.max(0, Math.min(total - 1, i + dir)));

  const answeredCount = locked.filter(Boolean).length;
  const attemptsSoFar = histories[idx]?.length || 0;
  const isLocked = locked[idx];
  const itemRevealed = isLocked && (showRationale[idx] || revealAnswers);

  const mm = String(Math.floor(Math.max(0, quizSecondsLeft) / 60)).padStart(2, '0');
  const ss = String(Math.max(0, quizSecondsLeft) % 60).padStart(2, '0');
  const quizDanger = timeMode === 'per_quiz' && quizSecondsLeft <= 30;

  return (
    <div className="min-h-screen flex flex-col px-4 py-6 max-w-3xl mx-auto w-full">
      <div className="flex items-center justify-between gap-3 mb-4">
        {timeMode === 'per_quiz' ? (
          <span className={`font-display font-bold text-lg ${quizDanger ? 'text-destructive animate-pulse' : 'text-primary'}`}>{mm}:{ss}</span>
        ) : timeMode === 'per_question' && itemLimit ? (
          <div className="scale-75 origin-left -my-2"><CircularTimer secondsLeft={itemTimer.secondsLeft} total={itemLimit} running={itemTimer.running} /></div>
        ) : (
          <span className="flex items-center gap-1.5 text-sm text-muted-foreground"><Clock className="h-4 w-4" /> No timer</span>
        )}
        <div className="flex-1 h-2 rounded-full bg-foreground/10 overflow-hidden">
          <div className="h-full bg-gradient-to-r from-primary to-accent2 transition-all" style={{ width: `${(answeredCount / total) * 100}%` }} />
        </div>
        {streak > 0 ? (
          <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-bold transition-all ${streak >= 3 ? 'bg-accent2/20 text-accent2 glow-accent2 animate-pulse-glow' : 'bg-accent2/10 text-accent2'}`} style={{ fontSize: `${0.875 + Math.min(streak, 6) * 0.03}rem` }}>
            <Flame className="h-4 w-4" /> {streak}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1.5 rounded-full px-3 py-1 text-sm font-medium bg-foreground/5 text-muted-foreground"><Flame className="h-4 w-4 opacity-40" /> 0</span>
        )}
      </div>

      <GlassCard strong className="p-6 md:p-8 flex-1 flex flex-col animate-rise" key={q.id}>
        <div className="flex items-center justify-between mb-3">
          <p className="text-xs uppercase tracking-[0.2em] text-muted-foreground">Question {idx + 1} of {total}</p>
          {!isLocked && allowRetake && !isRating && (
            <span className="inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold bg-primary/10 text-primary">
              <RotateCcw className="h-3 w-3" /> Attempt {attemptsSoFar + 1} of {maxAttempts}
            </span>
          )}
        </div>

        {q.textHtml ? (
          <div className="font-display font-bold text-xl md:text-2xl leading-snug"><RichText html={q.textHtml} variant="test" /></div>
        ) : (
          <p className="font-display font-bold text-xl md:text-2xl leading-snug">{q.text}</p>
        )}

        {isRating ? (
          <div className="mt-6">
            <RatingControl
              question={q}
              value={histories[idx]?.length ? histories[idx][histories[idx].length - 1].selected_option_text : null}
              onPick={chooseRating}
              disabled={isLocked || !!feedback}
              revealed={itemRevealed}
            />
          </div>
        ) : (
        <div className="mt-6 grid gap-3">
          {q.options.map((opt, i) => {
            const optText = opt.text;
            const isEliminated = eliminated[idx].includes(optText);
            const chosen = pickedWrong === optText;
            const reveal = itemRevealed;
            const isCorrect = opt.is_correct || optText === q.correctAnswer;
            const cls = isEliminated
              ? 'border-foreground/10 bg-foreground/[0.03] opacity-40 line-through cursor-not-allowed'
              : feedback === 'wrong' && chosen
              ? 'border-destructive bg-destructive/15 glow-danger animate-shake'
              : reveal && isCorrect
              ? 'border-accent2 bg-accent2/15 glow-accent2'
              : reveal && chosen && !isCorrect
              ? 'border-destructive bg-destructive/15'
              : reveal
              ? 'border-foreground/10 bg-foreground/5 opacity-60'
              : isLocked
              ? 'border-foreground/10 bg-foreground/5 opacity-60'
              : 'border-foreground/10 bg-foreground/5 hover:border-primary/40';
            return (
              <div key={opt.id || i}>
                <button
                  onClick={() => choose(optText)}
                  disabled={isLocked || isEliminated || !!feedback}
                  className={`rounded-xl border px-5 py-4 flex items-center gap-3 text-left transition-all w-full ${cls} disabled:cursor-default`}
                >
                  <span className="h-8 w-8 shrink-0 rounded-lg bg-foreground/10 flex items-center justify-center text-sm font-bold font-display">{String.fromCharCode(65 + i)}</span>
                  <span className="font-medium">{optText}</span>
                  {reveal && isCorrect && <CheckCircle2 className="h-5 w-5 text-accent2 ml-auto" />}
                  {reveal && chosen && !isCorrect && <XCircle className="h-5 w-5 text-destructive ml-auto" />}
                </button>
                {reveal && opt.option_rationale && (
                  <p className="text-xs text-muted-foreground ml-12 mt-1 leading-snug">{opt.option_rationale}</p>
                )}
              </div>
            );
          })}
        </div>
        )}

        {feedback === 'correct' && (
          <div className="mt-5 flex items-center gap-2 text-accent2 font-display font-bold text-lg animate-pop"><CheckCircle2 className="h-5 w-5" /> Correct!</div>
        )}
        {feedback === 'wrong' && (
          <div className="mt-5 flex items-center gap-2 text-destructive font-display font-bold text-lg animate-pop">
            <XCircle className="h-5 w-5" /> Not quite{allowRetake && !isRating && (histories[idx]?.length || 0) < maxAttempts ? ' — try again' : ''}
          </div>
        )}
        {feedback === 'recorded' && (
          <div className="mt-5 flex items-center gap-2 text-muted-foreground font-display font-bold text-lg animate-pop">
            <CircleDot className="h-5 w-5" /> Response recorded
          </div>
        )}
        {feedback === 'timeout' && (
          <div className="mt-5 flex items-center gap-2 text-destructive font-display font-bold text-lg animate-pop"><Clock className="h-5 w-5" /> Time's up</div>
        )}

        {itemRevealed && q.general_rationale && (
          <div className="mt-5 rounded-xl border border-accent2/30 bg-accent2/5 p-4">
            <p className="text-xs uppercase tracking-wider text-accent2 font-semibold flex items-center gap-1.5 mb-1"><Lightbulb className="h-3.5 w-3.5" /> Rationale</p>
            <div className="text-sm text-muted-foreground"><RichText html={q.general_rationale} variant="review" /></div>
          </div>
        )}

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