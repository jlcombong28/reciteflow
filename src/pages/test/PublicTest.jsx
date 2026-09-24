import { useParams } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { base44 } from '@/api/base44Client';
import { buildAttemptQuestions } from '@/lib/testUtils';
import { scoreTest } from '@/lib/scoring';
import { uid } from '@/lib/seed';
import { Loader2, AlertCircle } from 'lucide-react';
import TestLanding from '@/components/test/TestLanding';
import TestRunner from '@/components/test/TestRunner';
import TestResult from '@/components/test/TestResult';

const BUILTIN = new Set(['id', 'ref_id', 'created_date', 'updated_date', 'created_by_id']);
function toApp(rec) {
  if (!rec) return null;
  const item = { id: rec.ref_id };
  for (const k of Object.keys(rec)) if (!BUILTIN.has(k)) item[k] = rec[k];
  return item;
}

export default function PublicTest() {
  const { testId } = useParams();
  const [phase, setPhase] = useState('loading');
  const [test, setTest] = useState(null);
  const [bankQuestions, setBankQuestions] = useState([]);
  const [attemptQuestions, setAttemptQuestions] = useState([]);
  const [attemptServerId, setAttemptServerId] = useState(null);
  const [answers, setAnswers] = useState([]);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    (async () => {
      try {
        const recs = await base44.entities.Test.filter({ ref_id: testId });
        const rec = recs && recs.length ? recs[0] : null;
        if (!active) return;
        if (!rec) { setPhase('notfound'); return; }
        const t = toApp(rec);
        if (t.expirationDate && new Date(t.expirationDate) < new Date()) { setTest(t); setPhase('expired'); return; }
        setTest(t);
        const needed = await base44.entities.Question.filter({ ref_id: { $in: t.questionIds || [] } });
        if (!active) return;
        setBankQuestions(needed.map(toApp));
        setPhase('landing');
      } catch {
        if (active) setPhase('notfound');
      }
    })();
    return () => { active = false; };
  }, [testId]);

  const start = async ({ firstName, lastName, email }) => {
    setError('');
    try {
      const existing = await base44.entities.TestAttempt.filter({ testId: test.id, email });
      const used = existing ? existing.length : 0;
      if (test.maxAttemptsPerEmail > 0 && used >= test.maxAttemptsPerEmail) {
        setError(`You've used all ${test.maxAttemptsPerEmail} attempt${test.maxAttemptsPerEmail === 1 ? '' : 's'} for this test.`);
        return;
      }
      const built = buildAttemptQuestions(test, bankQuestions);
      setAttemptQuestions(built);
      const rec = await base44.entities.TestAttempt.create({
        ref_id: uid(),
        testId: test.id,
        firstName, lastName, email,
        score: 0,
        total: built.length,
        passed: false,
        answers: [],
        startedAt: new Date().toISOString(),
        submittedAt: '',
        streakBest: 0,
        status: 'in_progress',
      });
      setAttemptServerId(rec.id);
      setPhase('running');
    } catch {
      setError('Could not start the test. Please try again.');
    }
  };

  const submit = async (finalHistories, streakBest) => {
    const histories = finalHistories || [];
    const items = attemptQuestions.map((q, i) => ({
      default_points: q.points || 1,
      graded: q.is_graded !== false,
      history: histories[i] || [],
    }));
    const { score, max, pct } = scoreTest(items, (test.behavior_settings || {}).scoring_strategy);
    const total = max;
    const passed = total ? pct >= (test.passMark || 0) : false;
    const answersPayload = attemptQuestions.map((q, i) => {
      const hist = histories[i] || [];
      const isRating = q.type === 'rating';
      const isCorrect = hist.some((h) => h.is_correct);
      const chosen = hist.map((h) => h.selected_option_text).filter(Boolean).join(', ');
      return {
        questionId: q.id,
        history: hist,
        is_correct: isCorrect,
        selected_option_text: chosen,
        chosen, // legacy field for reports
        correct: isRating ? (q.is_graded ? String(q.rating_target) : '') : q.correctAnswer,
      };
    });
    setAnswers(histories);
    setResult({ score, total, passed, streakBest });
    try {
      await base44.entities.TestAttempt.update(attemptServerId, { score, total, passed, answers: answersPayload, submittedAt: new Date().toISOString(), streakBest, status: 'completed' });
    } catch { /* result still shown */ }
    setPhase('result');
  };

  if (phase === 'loading') return <Center><Loader2 className="h-8 w-8 animate-spin text-primary" /></Center>;
  if (phase === 'notfound') return <Center><AlertCircle className="h-10 w-10 text-destructive mb-3" /><p>Test not found.</p></Center>;
  if (phase === 'expired') return <Center><AlertCircle className="h-10 w-10 text-yellow-500 mb-3" /><p>This test has expired.</p></Center>;
  if (phase === 'landing') return <TestLanding test={test} onStart={start} error={error} />;
  if (phase === 'running') return <TestRunner test={test} questions={attemptQuestions} onSubmit={submit} />;
  if (phase === 'result') return <TestResult test={test} questions={attemptQuestions} histories={answers} score={result.score} total={result.total} passed={result.passed} streakBest={result.streakBest} />;
  return null;
}

function Center({ children }) {
  return <div className="min-h-screen flex flex-col items-center justify-center text-center px-4"><div className="flex flex-col items-center">{children}</div></div>;
}