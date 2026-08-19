import { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import confetti from 'canvas-confetti';
import {
  Radio, Users, CheckCircle2, XCircle, RotateCw, Eye, Trophy, LogOut, Clock, Hash, AlertCircle, Play, ChevronRight, Sparkles,
} from 'lucide-react';
import GlassCard from '@/components/GlassCard';
import NumberGrid from '@/components/NumberGrid';
import Roulette from '@/components/Roulette';
import CircularTimer from '@/components/CircularTimer';
import QuestionDisplay from '@/components/QuestionDisplay';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { useHotkeys } from '@/hooks/useHotkeys';
import { useTimer } from '@/hooks/useTimer';

export default function LiveStage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [sessions, setSessions] = useLocalStorage('sessions', []);
  const [questions] = useLocalStorage('questions', []);

  if (!sessionId) return <SessionPicker sessions={sessions} />;

  const session = sessions.find((s) => s.id === sessionId);

  if (!session) {
    return (
      <div className="text-center py-20">
        <AlertCircle className="h-10 w-10 mx-auto mb-4 text-destructive" />
        <h2 className="font-display font-bold text-xl">Session not found</h2>
        <Link to="/session-setup" className="text-primary hover:underline text-sm mt-2 inline-block">Create a new session</Link>
      </div>
    );
  }

  return <Stage session={session} sessions={sessions} setSessions={setSessions} questions={questions} navigate={navigate} />;
}

function SessionPicker({ sessions }) {
  const list = [...sessions].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-extrabold text-2xl md:text-3xl tracking-tight">Live Stage</h1>
        <p className="text-muted-foreground mt-1 text-sm">Pick a session to enter the stage.</p>
      </div>
      {list.length === 0 ? (
        <GlassCard className="p-12 text-center">
          <Radio className="h-10 w-10 mx-auto mb-4 text-muted-foreground/40" />
          <p className="text-muted-foreground">No sessions yet.</p>
          <Link to="/session-setup" className="inline-flex items-center gap-2 mt-4 rounded-xl bg-gradient-to-r from-primary to-accent2 text-slate-950 font-semibold px-5 py-2.5 hover:opacity-90 transition">
            <Play className="h-4 w-4" /> Set up a session
          </Link>
        </GlassCard>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {list.map((s) => (
            <Link key={s.id} to={`/live/${s.id}`}>
              <GlassCard className="p-5 hover:bg-white/10 transition group h-full">
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-display font-bold text-lg">{s.batchName}</p>
                    <p className="text-xs text-muted-foreground mt-1">{s.trainerName} {s.batchCode && `\u00b7 ${s.batchCode}`}</p>
                  </div>
                  <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition" />
                </div>
                <div className="flex gap-4 mt-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Users className="h-3 w-3" /> {s.participantNames?.length || 0}</span>
                  <span className="flex items-center gap-1"><Hash className="h-3 w-3" /> {s.questionIds?.length || 0}</span>
                  <span className={`px-2 py-0.5 rounded-full ${s.status === 'completed' ? 'bg-accent2/15 text-accent2' : 'bg-primary/15 text-primary'}`}>
                    {s.status === 'completed' ? 'Completed' : 'Active'}
                  </span>
                </div>
              </GlassCard>
            </Link>
          ))}
        </div>
      )}
    </div>
  );
}

function Stage({ session, sessions, setSessions, questions, navigate }) {
  const sessionQuestions = useMemo(
    () => (session.questionIds || []).map((id) => questions.find((q) => q.id === id)).filter(Boolean),
    [session.questionIds, questions]
  );

  const live = session.liveState || {};
  const [phase, setPhase] = useState('idle'); // idle | spinning | active | resolving
  const [activeQuestion, setActiveQuestion] = useState(null);
  const [currentTrainee, setCurrentTrainee] = useState(null);
  const [spinning, setSpinning] = useState(false);
  const [rouletteResult, setRouletteResult] = useState('');
  const [answerRevealed, setAnswerRevealed] = useState(false);
  const [shake, setShake] = useState(false);
  const [notice, setNotice] = useState('');
  const [resolveKind, setResolveKind] = useState(null); // 'correct' | 'wrong'
  const [eligiblePool, setEligiblePool] = useState(live.eligiblePool || [...session.participantNames]);
  const [doneMap, setDoneMap] = useState(live.doneMap || {});
  const [passCounts, setPassCounts] = useState(live.passCounts || {});
  const [records, setRecords] = useState(session.records || []);

  const timer = useTimer();
  const spinTimeout = useRef(null);

  useEffect(() => () => clearTimeout(spinTimeout.current), []);

  const persist = (partial) => {
    setSessions(
      sessions.map((s) =>
        s.id === session.id
          ? {
              ...s,
              records,
              liveState: { eligiblePool, doneMap, passCounts },
              ...partial,
            }
          : s
      )
    );
  };

  // keep persisted state in sync after each grade
  const persistAll = (overrides = {}) => {
    setSessions(
      sessions.map((s) =>
        s.id === session.id
          ? {
              ...s,
              records: overrides.records ?? records,
              liveState: {
                eligiblePool: overrides.eligiblePool ?? eligiblePool,
                doneMap: overrides.doneMap ?? doneMap,
                passCounts: overrides.passCounts ?? passCounts,
              },
            }
          : s
      )
    );
  };

  const pickTrainee = (exclude) => {
    const pool = eligiblePool.filter((n) => n !== exclude);
    const source = pool.length ? pool : eligiblePool;
    if (!source.length) return null;
    return source[Math.floor(Math.random() * source.length)];
  };

  const startSpin = (exclude = null) => {
    if (!eligiblePool.length) {
      setNotice('All trainees have been called! End the session or reset the pool.');
      return null;
    }
    setNotice('');
    setPhase('spinning');
    setSpinning(true);
    setAnswerRevealed(false);
    timer.stop();

    spinTimeout.current = setTimeout(() => {
      const picked = pickTrainee(exclude);
      setCurrentTrainee(picked);
      setRouletteResult(picked);
      setSpinning(false);
      setPhase('active');
      if (session.timerEnabled) {
        timer.restart(session.timerDuration);
      }
      return picked;
    }, 3000);
    return null;
  };

  const selectTile = (q) => {
    if (doneMap[q.id] || phase !== 'idle') return;
    setActiveQuestion(q);
    setResolveKind(null);
    startSpin();
  };

  const makeRecord = (status, score) => ({
    id: Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
    participantName: currentTrainee,
    questionId: activeQuestion?.id,
    questionText: activeQuestion?.text,
    questionType: activeQuestion?.type,
    attemptStatus: status,
    passCount: passCounts[currentTrainee] || 0,
    score,
    timestamp: new Date().toTimeString().slice(0, 8),
  });

  const onCorrect = () => {
    if (phase !== 'active' || !currentTrainee) return;
    const rec = makeRecord('correct', 1);
    const newRecords = [...records, rec];
    const newEligible = eligiblePool.filter((n) => n !== currentTrainee);
    const newDone = { ...doneMap, [activeQuestion.id]: true };
    setRecords(newRecords);
    setEligiblePool(newEligible);
    setDoneMap(newDone);
    setResolveKind('correct');
    setPhase('resolving');
    timer.stop();
    confetti({ particleCount: 140, spread: 85, origin: { y: 0.6 }, colors: ['#38BDF8', '#A3E635', '#4ADE80', '#ffffff'] });
    persistAll({ records: newRecords, eligiblePool: newEligible, doneMap: newDone });
    setTimeout(() => {
      setPhase('idle');
      setActiveQuestion(null);
      setCurrentTrainee(null);
      setRouletteResult('');
      setResolveKind(null);
    }, 1100);
  };

  const onWrong = () => {
    if (phase !== 'active' || !currentTrainee) return;
    const rec = makeRecord('wrong', 0);
    const newRecords = [...records, rec];
    setRecords(newRecords);
    setShake(true);
    setResolveKind('wrong');
    setPhase('resolving');
    timer.stop();
    persistAll({ records: newRecords });
    setTimeout(() => {
      setShake(false);
      setPhase('idle');
      setActiveQuestion(null);
      setCurrentTrainee(null);
      setRouletteResult('');
      setResolveKind(null);
    }, 900);
  };

  const onPass = () => {
    if (phase !== 'active' || !currentTrainee) return;
    const newPass = { ...passCounts, [currentTrainee]: (passCounts[currentTrainee] || 0) + 1 };
    const rec = makeRecord('passed', 0);
    rec.passCount = newPass[currentTrainee];
    const newRecords = [...records, rec];
    setPassCounts(newPass);
    setRecords(newRecords);
    persistAll({ records: newRecords, passCounts: newPass });
    // re-roll same question for a new trainee
    startSpin(currentTrainee);
  };

  const revealAnswer = () => {
    if (phase !== 'active' || !activeQuestion || activeQuestion.type === 'essay') return;
    setAnswerRevealed(true);
  };

  useHotkeys(
    {
      '1': revealAnswer,
      c: onCorrect,
      x: onWrong,
      p: onPass,
    },
    phase === 'active'
  );

  const endSession = () => {
    persistAll({ records });
    setSessions(
      sessions.map((s) =>
        s.id === session.id ? { ...s, status: 'completed', endedAt: new Date().toISOString(), records, liveState: undefined } : s
      )
    );
    navigate('/reports');
  };

  const resetPool = () => {
    const doneCorrect = new Set(records.filter((r) => r.attemptStatus === 'correct').map((r) => r.participantName));
    const restored = session.participantNames.filter((n) => !doneCorrect.has(n));
    setEligiblePool(restored);
    setNotice('');
    persistAll({ eligiblePool: restored });
  };

  const completedCount = Object.values(doneMap).filter(Boolean).length;
  const totalQuestions = sessionQuestions.length;
  const correctCounts = useMemo(() => {
    const m = {};
    records.filter((r) => r.attemptStatus === 'correct').forEach((r) => (m[r.participantName] = (m[r.participantName] || 0) + 1));
    return m;
  }, [records]);

  const leaderboard = [...session.participantNames]
    .map((name) => ({ name, correct: correctCounts[name] || 0, passes: passCounts[name] || 0 }))
    .sort((a, b) => b.correct - a.correct || b.passes - a.passes);

  const showQuestion = phase === 'active' || phase === 'resolving';

  return (
    <div className="space-y-5">
      {/* Header */}
      <GlassCard className="p-4 md:p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div className="h-10 w-10 rounded-xl bg-gradient-to-br from-primary to-accent2 flex items-center justify-center glow-primary">
              <Radio className="h-5 w-5 text-slate-950" />
            </div>
            <div>
              <p className="font-display font-bold text-lg leading-tight">{session.batchName}</p>
              <p className="text-xs text-muted-foreground">{session.trainerName} {session.batchCode && `\u00b7 ${session.batchCode}`}</p>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <Stat icon={Users} label="Pool" value={eligiblePool.length} tint="text-primary" />
            <Stat icon={CheckCircle2} label="Done" value={`${completedCount}/${totalQuestions}`} tint="text-accent2" />
            {session.timerEnabled && <Stat icon={Clock} label="Timer" value={`${session.timerDuration}s`} tint="text-yellow-300" />}
            <button
              onClick={endSession}
              className="inline-flex items-center gap-2 rounded-xl bg-destructive/15 border border-destructive/30 text-destructive px-3.5 py-2 text-sm font-medium hover:bg-destructive/25 transition"
            >
              <LogOut className="h-4 w-4" /> End Session
            </button>
          </div>
        </div>
      </GlassCard>

      {notice && (
        <GlassCard className="p-3 flex items-center justify-between gap-3 border-yellow-400/30">
          <p className="text-sm text-yellow-300 flex items-center gap-2"><AlertCircle className="h-4 w-4" /> {notice}</p>
          <button onClick={resetPool} className="text-xs rounded-lg bg-yellow-400/15 text-yellow-300 px-3 py-1.5 hover:bg-yellow-400/25 transition">Reset pool</button>
        </GlassCard>
      )}

      <div className="grid lg:grid-cols-3 gap-5">
        {/* Main stage */}
        <div className="lg:col-span-2 space-y-5">
          {phase === 'idle' && (
            <GlassCard className="p-5 md:p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-display font-bold text-lg flex items-center gap-2"><Hash className="h-5 w-5 text-primary" /> The Board</h2>
                <span className="text-xs text-muted-foreground">Tap a number to spin</span>
              </div>
              <NumberGrid questions={sessionQuestions} doneMap={doneMap} activeId={activeQuestion?.id} onSelect={selectTile} />
            </GlassCard>
          )}

          {(phase === 'spinning' || phase === 'active' || phase === 'resolving') && (
            <>
              <GlassCard strong className={`p-5 md:p-7 ${shake ? 'animate-shake' : ''} ${resolveKind === 'correct' ? 'glow-accent2' : ''} ${resolveKind === 'wrong' ? 'glow-danger' : ''}`}>
                <Roulette names={eligiblePool.length ? eligiblePool : session.participantNames} spinning={spinning} result={currentTrainee} />
              </GlassCard>

              {showQuestion && activeQuestion && (
                <GlassCard className="p-5 md:p-7">
                  {session.timerEnabled && phase === 'active' && (
                    <div className="flex justify-center mb-4">
                      <CircularTimer secondsLeft={timer.secondsLeft} total={session.timerDuration} running={timer.running} />
                    </div>
                  )}
                  <QuestionDisplay question={activeQuestion} revealed={answerRevealed} />

                  {resolveKind === 'correct' && (
                    <div className="mt-5 flex items-center justify-center gap-2 text-accent2 font-display font-bold text-xl animate-pop">
                      <CheckCircle2 className="h-6 w-6" /> Correct!
                    </div>
                  )}
                  {resolveKind === 'wrong' && (
                    <div className="mt-5 flex items-center justify-center gap-2 text-destructive font-display font-bold text-xl animate-pop">
                      <XCircle className="h-6 w-6" /> Not quite
                    </div>
                  )}
                </GlassCard>
              )}

              {phase === 'active' && (
                <HotkeyBar activeQuestion={activeQuestion} answerRevealed={answerRevealed} onReveal={revealAnswer} onCorrect={onCorrect} onWrong={onWrong} onPass={onPass} />
              )}
            </>
          )}
        </div>

        {/* Scoreboard */}
        <div className="space-y-5">
          <GlassCard className="p-5">
            <h3 className="font-display font-bold flex items-center gap-2 mb-3"><Trophy className="h-4 w-4 text-accent2" /> Leaderboard</h3>
            <div className="space-y-1.5 max-h-72 overflow-y-auto pr-1">
              {leaderboard.map((p, i) => (
                <div key={p.name} className="flex items-center justify-between rounded-lg bg-white/5 px-3 py-2 text-sm">
                  <span className="flex items-center gap-2 truncate">
                    <span className={`h-5 w-5 rounded-md flex items-center justify-center text-[10px] font-bold ${i === 0 ? 'bg-accent2 text-slate-950' : 'bg-white/10 text-muted-foreground'}`}>{i + 1}</span>
                    <span className="truncate">{p.name}</span>
                  </span>
                  <span className="flex items-center gap-2 text-xs">
                    {p.passes > 0 && <span className="text-yellow-300">P:{p.passes}</span>}
                    <span className="text-accent2 font-semibold">{p.correct}</span>
                  </span>
                </div>
              ))}
            </div>
          </GlassCard>

          <GlassCard className="p-5">
            <h3 className="font-display font-bold flex items-center gap-2 mb-3"><Sparkles className="h-4 w-4 text-primary" /> Remaining Pool</h3>
            <div className="flex flex-wrap gap-1.5">
              {eligiblePool.length === 0 ? (
                <p className="text-sm text-muted-foreground">Pool exhausted.</p>
              ) : (
                eligiblePool.map((n) => (
                  <span key={n} className="rounded-full bg-primary/10 border border-primary/30 text-primary px-2.5 py-1 text-xs">{n}</span>
                ))
              )}
            </div>
          </GlassCard>
        </div>
      </div>
    </div>
  );
}

function Stat({ icon: Icon, label, value, tint }) {
  return (
    <div className="flex items-center gap-2 rounded-xl bg-white/5 border border-white/10 px-3 py-2">
      <Icon className={`h-4 w-4 ${tint}`} />
      <div className="leading-tight">
        <p className="text-[10px] uppercase tracking-wider text-muted-foreground">{label}</p>
        <p className="font-display font-bold text-sm">{value}</p>
      </div>
    </div>
  );
}

function HotkeyBar({ activeQuestion, answerRevealed, onReveal, onCorrect, onWrong, onPass }) {
  const isEssay = activeQuestion?.type === 'essay';
  const keys = [
    { key: '1', label: 'Reveal', icon: Eye, color: 'text-primary', border: 'border-primary/40', onClick: onReveal, disabled: isEssay || answerRevealed },
    { key: 'C', label: 'Correct', icon: CheckCircle2, color: 'text-accent2', border: 'border-accent2/40', onClick: onCorrect },
    { key: 'X', label: 'Wrong', icon: XCircle, color: 'text-destructive', border: 'border-destructive/40', onClick: onWrong },
    { key: 'P', label: 'Pass', icon: RotateCw, color: 'text-yellow-300', border: 'border-yellow-400/40', onClick: onPass },
  ];
  return (
    <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
      {keys.map((k) => (
        <button
          key={k.key}
          onClick={k.onClick}
          disabled={k.disabled}
          className={`glass rounded-xl p-3 flex flex-col items-center gap-1 border ${k.border} ${k.disabled ? 'opacity-30 cursor-not-allowed' : 'hover:bg-white/10 transition'}`}
        >
          <span className={`flex items-center gap-1.5 font-display font-bold ${k.color}`}>
            <kbd className="h-6 w-6 rounded-md bg-white/10 flex items-center justify-center text-sm">{k.key}</kbd>
            <k.icon className="h-4 w-4" />
          </span>
          <span className="text-xs text-muted-foreground">{k.label}</span>
        </button>
      ))}
    </div>
  );
}