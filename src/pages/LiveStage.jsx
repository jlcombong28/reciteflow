import { useState, useEffect, useRef, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import confetti from 'canvas-confetti';
import {
  Radio, Users, CheckCircle2, XCircle, LogOut, Hash, AlertCircle, Play, ChevronRight, Home, Shuffle, Loader2, Dices, Maximize2, X, Pencil, Copy, Palette, Trash2,
} from 'lucide-react';
import QuestionFullscreen from '@/components/live/QuestionFullscreen';
import NameReveal from '@/components/live/NameReveal';
import GlassCard from '@/components/GlassCard';
import NumberGrid from '@/components/NumberGrid';
import QuestionCanvas from '@/components/QuestionCanvas';
import TimerBar from '@/components/live/TimerBar';
import FooterName from '@/components/live/FooterName';
import OnDeckMachine from '@/components/live/OnDeckMachine';
import HotkeyBar from '@/components/live/HotkeyBar';
import SessionEditModal from '@/components/SessionEditModal';
import SessionColorPicker from '@/components/SessionColorPicker';
import { sessionCardStyle, sessionAccent, SESSION_COLORS } from '@/lib/sessionColor';
import { useSyncedCollection } from '@/lib/cloudData';
import { useHotkeys } from '@/hooks/useHotkeys';
import { useTimer } from '@/hooks/useTimer';
import { normalizeQuestion } from '@/lib/questionMeta';
import { uid } from '@/lib/seed';
import { usePermissions, stampCreator } from '@/lib/permissions';
import ExposeToggle from '@/components/ExposeToggle';

export default function LiveStage() {
  const { sessionId } = useParams();
  const navigate = useNavigate();
  const [sessions, setSessions] = useSyncedCollection('Session', []);
  const [questions] = useSyncedCollection('Question', []);
  const [trainers] = useSyncedCollection('Trainer', []);
  const [sets] = useSyncedCollection('QuestionSet', []);

  if (!sessionId) return <SessionPicker sessions={sessions} setSessions={setSessions} trainers={trainers} questions={questions} sets={sets} navigate={navigate} />;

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

function SessionPicker({ sessions, setSessions, trainers, questions, sets, navigate }) {
  const { canSeeItem, isSuperAdmin } = usePermissions();
  const list = [...sessions].filter(canSeeItem).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  const [editingId, setEditingId] = useState(null);
  const [colorPickerId, setColorPickerId] = useState(null);
  const [deleteId, setDeleteId] = useState(null);
  const editing = list.find((s) => s.id === editingId);

  const updateSession = (id, patch) => setSessions((prev) => prev.map((s) => (s.id === id ? { ...s, ...patch } : s)));

  const deleteSession = (id) => {
    setSessions((prev) => prev.filter((s) => s.id !== id));
    setDeleteId(null);
  };

  const duplicate = (s) => {
    const copy = stampCreator({
      ...s,
      id: uid(),
      ref_id: undefined,
      batchName: `${s.batchName} (Copy)`,
      status: 'active',
      records: [],
      liveState: {},
      endedAt: '',
      createdAt: new Date().toISOString(),
      visible_to_admins: s.visible_to_admins !== false,
    });
    delete copy.ref_id;
    setSessions((prev) => [...prev, copy]);
  };

  const setColor = (s, key) => {
    updateSession(s.id, { color: key });
    setColorPickerId(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <h1 className="font-display font-extrabold text-2xl md:text-3xl tracking-tight">Live Stage</h1>
          <p className="text-muted-foreground mt-1 text-sm">Pick a session to enter the stage.</p>
        </div>
        <Link to="/session-setup" className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-accent2 text-primary-foreground font-semibold px-4 py-2.5 hover:opacity-90 transition">
          <Play className="h-4 w-4" /> New Session
        </Link>
      </div>
      {list.length === 0 ? (
        <GlassCard className="p-12 text-center">
          <Radio className="h-10 w-10 mx-auto mb-4 text-muted-foreground/40" />
          <p className="text-muted-foreground">No sessions yet.</p>
          <Link to="/session-setup" className="inline-flex items-center gap-2 mt-4 rounded-xl bg-gradient-to-r from-primary to-accent2 text-primary-foreground font-semibold px-5 py-2.5 hover:opacity-90 transition">
            <Play className="h-4 w-4" /> Set up a session
          </Link>
        </GlassCard>
      ) : (
        <div className="grid md:grid-cols-2 gap-4">
          {list.map((s) => {
            const cardStyle = sessionCardStyle(s.color);
            const accent = sessionAccent(s.color);
            const cardClass = cardStyle ? 'glass' : 'glass';
            return (
              <GlassCard
                key={s.id}
                className={`p-5 hover:bg-foreground/10 transition group h-full relative cursor-pointer ${cardClass}`}
                style={cardStyle || undefined}
                onClick={() => navigate(`/live/${s.id}`)}
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-display font-bold text-lg truncate" style={accent ? { color: accent } : undefined}>{s.batchName}</p>
                    <p className="text-xs text-muted-foreground mt-1">{s.trainerName} {s.batchCode && `\u00b7 ${s.batchCode}`}</p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {isSuperAdmin && (
                      <ExposeToggle
                        visible={s.visible_to_admins !== false}
                        onChange={(v) => updateSession(s.id, { visible_to_admins: v })}
                      />
                    )}
                    <span className={`px-2 py-0.5 rounded-full text-xs ${s.status === 'completed' ? 'bg-accent2/15 text-accent2' : 'bg-primary/15 text-primary'}`}>
                      {s.status === 'completed' ? 'Completed' : 'Active'}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-4 mt-4 text-xs text-muted-foreground">
                  <span className="flex items-center gap-1"><Users className="h-3 w-3" /> {s.participantNames?.length || 0}</span>
                  <span className="flex items-center gap-1"><Hash className="h-3 w-3" /> {s.questionIds?.length || 0}</span>
                </div>

                {/* Action buttons */}
                <div className="flex items-center gap-1 mt-4 pt-3 border-t border-foreground/10">
                  <button
                    onClick={(e) => { e.stopPropagation(); setColorPickerId(colorPickerId === s.id ? null : s.id); setEditingId(null); }}
                    title="Card color"
                    className="h-8 w-8 rounded-lg flex items-center justify-center hover:bg-foreground/10 transition"
                  >
                    <Palette className="h-4 w-4 text-muted-foreground" style={accent ? { color: accent } : undefined} />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); setEditingId(s.id); setColorPickerId(null); }}
                    title="Edit session"
                    className="h-8 w-8 rounded-lg flex items-center justify-center hover:bg-foreground/10 text-muted-foreground hover:text-primary transition"
                  >
                    <Pencil className="h-4 w-4" />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); duplicate(s); }}
                    title="Duplicate session"
                    className="h-8 w-8 rounded-lg flex items-center justify-center hover:bg-foreground/10 text-muted-foreground hover:text-primary transition"
                  >
                    <Copy className="h-4 w-4" />
                  </button>
                  <button
                    onClick={(e) => { e.stopPropagation(); setDeleteId(deleteId === s.id ? null : s.id); setColorPickerId(null); setEditingId(null); }}
                    title="Delete session"
                    className="h-8 w-8 rounded-lg flex items-center justify-center hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                  <ChevronRight className="h-5 w-5 text-muted-foreground group-hover:text-primary transition ml-auto" />
                </div>

                {colorPickerId === s.id && (
                  <div
                    className="absolute right-4 top-20 z-20 glass-strong rounded-2xl p-3 shadow-2xl animate-pop"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <p className="text-xs text-muted-foreground mb-2 font-medium">Card color</p>
                    <SessionColorPicker value={s.color || ''} onChange={(k) => setColor(s, k)} size="sm" />
                  </div>
                )}

                {deleteId === s.id && (
                  <div
                    className="absolute right-4 bottom-16 z-20 glass-strong rounded-2xl p-4 shadow-2xl animate-pop"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <p className="text-sm font-medium mb-3">Delete this session?</p>
                    <p className="text-xs text-muted-foreground mb-3">This can't be undone.</p>
                    <div className="flex gap-2">
                      <button
                        onClick={(e) => { e.stopPropagation(); setDeleteId(null); }}
                        className="rounded-lg px-3 py-1.5 text-xs font-medium glass hover:bg-foreground/10 transition"
                      >
                        Cancel
                      </button>
                      <button
                        onClick={(e) => { e.stopPropagation(); deleteSession(s.id); }}
                        className="rounded-lg px-3 py-1.5 text-xs font-semibold bg-destructive text-destructive-foreground hover:opacity-90 transition"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                )}
              </GlassCard>
            );
          })}
        </div>
      )}

      {editing && (
        <SessionEditModal
          session={editing}
          trainers={trainers}
          questions={questions}
          sets={sets}
          onClose={() => setEditingId(null)}
          onSave={(patch) => {
            updateSession(editing.id, patch);
            setEditingId(null);
          }}
        />
      )}
    </div>
  );
}

function shuffleArr(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

// Reshuffle the non-null on-deck entries into random slot positions; vacancies stay null.
function shuffleSlots(slots) {
  const names = shuffleArr(slots.filter(Boolean));
  const positions = shuffleArr([0, 1, 2]);
  const out = [null, null, null];
  names.forEach((n, i) => { out[positions[i]] = n; });
  return out;
}

function Stage({ session, sessions, setSessions, questions, navigate }) {
  const sessionQuestions = useMemo(
    () => (session.questionIds || []).map((id) => normalizeQuestion(questions.find((q) => q.id === id))).filter(Boolean),
    [session.questionIds, questions]
  );

  const live = session.liveState || {};
  // idle | filling | revealed | dueling | active | resolving
  const [phase, setPhase] = useState('idle');
  const [activeQuestion, setActiveQuestion] = useState(null);
  const [currentTrainee, setCurrentTrainee] = useState(null);
  const [onDeck, setOnDeck] = useState(live.onDeck || [null, null, null]);
  const [phase1Fill, setPhase1Fill] = useState(null);
  const [phase1Run, setPhase1Run] = useState(0);
  const [duelRun, setDuelRun] = useState(0);
  const [duelWinnerSlot, setDuelWinnerSlot] = useState(null);
  const [resetRun, setResetRun] = useState(0);
  const [answerRevealed, setAnswerRevealed] = useState(false);
  const [shake, setShake] = useState(false);
  const [notice, setNotice] = useState('');
  const [resolveKind, setResolveKind] = useState(null);
  const [eligiblePool, setEligiblePool] = useState(live.eligiblePool || [...session.participantNames]);
  const [doneMap, setDoneMap] = useState(live.doneMap || {});
  const [passCounts, setPassCounts] = useState(live.passCounts || {});
  const [records, setRecords] = useState(session.records || []);
  const [qSpinning, setQSpinning] = useState(false);
  const [sweepId, setSweepId] = useState(null);
  const [lockedId, setLockedId] = useState(null);
  const [eliminatedOptions, setEliminatedOptions] = useState([]);
  const [selectedOption, setSelectedOption] = useState(null);
  const [fs, setFs] = useState(false);
  const [zoomPct, setZoomPct] = useState(100);
  const [nameReveal, setNameReveal] = useState(null);

  useEffect(() => {
    if (!activeQuestion) setFs(false);
  }, [activeQuestion]);

  const timer = useTimer();
  const spinTimeout = useRef(null);
  const qAudioCtx = useRef(null);

  const playTick = (freq = 880, dur = 0.03) => {
    try {
      if (!qAudioCtx.current) qAudioCtx.current = new (window.AudioContext || window.webkitAudioContext)();
      const ctx = qAudioCtx.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.05, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch {
      /* audio not available */
    }
  };
  const onTick = () => playTick(880);
  const onLock = () => playTick(180, 0.3);

  useEffect(() => {
    if (session.timerEnabled) timer.reset(session.timerDuration);
  }, []);

  useEffect(() => () => clearTimeout(spinTimeout.current), []);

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
                onDeck: overrides.onDeck ?? onDeck,
              },
            }
          : s
      )
    );
  };

  // Move a trainee to the back of the eligible queue, vacate their on-deck slot,
  // and pull a fresh name into that slot so the next duel uses a different set.
  const rotateTraineeToBack = (name, slot) => {
    if (!name) return;
    const targetSlot = slot != null ? slot : onDeck.findIndex((n) => n === name);
    const pool = [...eligiblePool];
    const i = pool.indexOf(name);
    if (i >= 0) { pool.splice(i, 1); pool.push(name); }
    const emptied = onDeck.map((n, idx) => (idx === targetSlot ? null : n));
    const used = new Set(emptied.filter(Boolean));
    const fresh = pool.find((n) => !used.has(n) && n !== name);
    const deck = [...emptied];
    if (fresh && targetSlot >= 0) deck[targetSlot] = fresh;
    setEligiblePool(pool);
    setOnDeck(deck);
    persistAll({ eligiblePool: pool, onDeck: deck });
  };

  // ── Phase 1 callbacks (slot machine fill) ──
  const onSlotLock = (i, name) => setOnDeck((prev) => { const n = [...prev]; n[i] = name; return n; });
  const onFillComplete = () => { setPhase1Fill(null); setPhase('revealed'); };

  // ── Phase 2: Final Pick Duel (Space / Select button) ──
  const triggerDuel = () => {
    setNotice('');
    setPhase('dueling');
    setDuelRun((r) => r + 1);
    timer.stop();
  };

  const runDuel = () => {
    if (phase !== 'revealed') return;
    if (onDeck.some((n) => !n)) return;
    triggerDuel();
  };

  // MC: pick an option by click — correct resolves, wrong eliminates + auto-selects next trainee
  const onSelectOption = (opt) => {
    if (phase !== 'active' || !currentTrainee) return;
    if (activeQuestion?.type === 'essay') return;
    if (eliminatedOptions.includes(opt)) return;
    setSelectedOption(opt);
    if (opt === activeQuestion.correctAnswer) {
      onCorrect();
      return;
    }
    const rec = makeRecord('wrong', 0);
    rec.selectedOption = opt;
    const newRecords = [...records, rec];
    setRecords(newRecords);
    setShake(true);
    setResolveKind('wrong');
    setPhase('resolving');
    timer.stop();
    persistAll({ records: newRecords });

    const remaining = (activeQuestion.options || []).filter((o) => !eliminatedOptions.includes(typeof o === 'object' ? o.text : o)).length;
    // only 2 choices left and still wrong → reveal answer, don't pick another name
    if (remaining <= 2) {
      setTimeout(() => {
        setShake(false);
        setSelectedOption(null);
        setEliminatedOptions((prev) => (prev.includes(opt) ? prev : [...prev, opt]));
        setAnswerRevealed(true);
        setResolveKind(null);
      }, 800);
      return;
    }

    setTimeout(() => {
      setShake(false);
      setSelectedOption(null);
      setEliminatedOptions((prev) => (prev.includes(opt) ? prev : [...prev, opt]));
      rotateTraineeToBack(currentTrainee, duelWinnerSlot);
      setCurrentTrainee(null);
      setDuelWinnerSlot(null);
      setResolveKind(null);
      setResetRun((n) => n + 1);
      // auto-select next name to answer
      triggerDuel();
    }, 800);
  };

  const onWinner = (winner, slot) => {
    if (!winner) return;
    setCurrentTrainee(winner);
    setDuelWinnerSlot(slot);
    setNameReveal(winner);
    setTimeout(() => setNameReveal(null), 3000);
    confetti({ particleCount: 120, spread: 80, origin: { y: 0.7 }, colors: ['#A3E635', '#38BDF8', '#4ADE80', '#ffffff'] });
  };

  const onDuelComplete = () => {
    setPhase('active');
    setDuelRun(0);
    if (session.timerEnabled) timer.restart(session.timerDuration);
  };

  // reveal a question tile (shared by manual click + auto-picker)
  const openQuestion = (q) => {
    if (doneMap[q.id]) return;
    setActiveQuestion(q);
    setCurrentTrainee(null);
    setAnswerRevealed(false);
    setResolveKind(null);
    setDuelWinnerSlot(null);
    setEliminatedOptions([]);
    setSelectedOption(null);
    if (session.timerEnabled) timer.reset(session.timerDuration);
    setResetRun((n) => n + 1);

    // Phase 1: fill any vacant on-deck slots via the slot machine
    const vacancies = onDeck.map((n, i) => (n === null ? i : -1)).filter((i) => i >= 0);
    const used = new Set(onDeck.filter(Boolean));
    const avail = eligiblePool.filter((n) => !used.has(n));
    if (vacancies.length && avail.length) {
      const fill = [null, null, null];
      const src = [...avail];
      for (const v of vacancies) {
        if (!src.length) break;
        const idx = Math.floor(Math.random() * src.length);
        fill[v] = src.splice(idx, 1)[0];
      }
      setPhase1Fill(fill);
      setPhase1Run((r) => r + 1);
      setPhase('filling');
    } else {
      setPhase('revealed');
    }
  };

  const selectTile = (q) => {
    if (phase !== 'idle' || qSpinning) return;
    openQuestion(q);
  };

  // Question Matrix Roulette — decelerating sweep then auto-open
  const pickRandomQuestion = () => {
    const revealed = answerRevealed || resolveKind === 'correct';
    if ((phase !== 'idle' && !revealed) || qSpinning) return;
    let baseDone = doneMap;
    if (revealed && activeQuestion && !doneMap[activeQuestion.id]) {
      baseDone = { ...doneMap, [activeQuestion.id]: true };
      setDoneMap(baseDone);
      persistAll({ doneMap: baseDone });
    }
    const avail = sessionQuestions.filter((q) => !baseDone[q.id]);
    if (!avail.length) return;
    setQSpinning(true);
    setNotice('');
    const target = avail[Math.floor(Math.random() * avail.length)];

    const steps = 16;
    const delays = Array.from({ length: steps }, (_, i) =>
      Math.round(50 + (450 - 50) * Math.pow(i / (steps - 1), 2))
    );
    let step = 0;

    const run = () => {
      if (step >= steps) {
        setSweepId(null);
        setLockedId(target.id);
        onLock();
        confetti({ particleCount: 80, spread: 70, origin: { y: 0.4 }, colors: ['#A3E635', '#38BDF8', '#ffffff'] });
        setTimeout(() => {
          setQSpinning(false);
          setLockedId(null);
          openQuestion(target);
        }, 500);
        return;
      }
      const hop = avail[Math.floor(Math.random() * avail.length)];
      setSweepId(hop.id);
      onTick();
      step += 1;
      setTimeout(run, delays[step - 1]);
    };
    run();
  };

  const pressRandomizer = () => runDuel();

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
    // Winner removed from on-deck (vacancy); 2 retained reshuffle into new positions.
    const emptied = onDeck.map((n, i) => (i === duelWinnerSlot ? null : n));
    const newDeck = shuffleSlots(emptied);
    setRecords(newRecords);
    setEligiblePool(newEligible);
    setDoneMap(newDone);
    setOnDeck(newDeck);
    setResolveKind('correct');
    setPhase('resolving');
    timer.stop();
    confetti({ particleCount: 140, spread: 85, origin: { y: 0.6 }, colors: ['#38BDF8', '#A3E635', '#4ADE80', '#ffffff'] });
    persistAll({ records: newRecords, eligiblePool: newEligible, doneMap: newDone, onDeck: newDeck });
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
      rotateTraineeToBack(currentTrainee, duelWinnerSlot);
      setCurrentTrainee(null);
      setDuelWinnerSlot(null);
      setResolveKind(null);
      setResetRun((n) => n + 1);
      if (session.timerEnabled) timer.reset(session.timerDuration);
      setPhase('revealed'); // ready for another duel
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
    // move passed person to back of queue, bring a fresh name on-deck
    rotateTraineeToBack(currentTrainee, duelWinnerSlot);
    setCurrentTrainee(null);
    setDuelWinnerSlot(null);
    setResetRun((n) => n + 1);
    setPhase('revealed');
  };

  const revealAnswer = () => {
    if (phase !== 'active' || !activeQuestion || activeQuestion.type === 'essay') return;
    setAnswerRevealed(true);
  };

  const closeQuestion = () => {
    if (!activeQuestion) return;
    const newDone = { ...doneMap, [activeQuestion.id]: true };
    setDoneMap(newDone);
    persistAll({ doneMap: newDone });
    setPhase('idle');
    setActiveQuestion(null);
    setCurrentTrainee(null);
    setDuelWinnerSlot(null);
    setAnswerRevealed(false);
    setResolveKind(null);
    setEliminatedOptions([]);
    setSelectedOption(null);
  };

  useHotkeys(
    {
      '1': revealAnswer,
      c: onCorrect,
      x: onWrong,
      p: onPass,
      ' ': runDuel,
      s: runDuel,
      r: pickRandomQuestion,
      z: () => setZoomPct(200),
      f: () => setFs((v) => !v),
    },
    phase === 'idle' || phase === 'revealed' || phase === 'active'
  );

  const endSession = () => {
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
  const showQuestion = phase === 'filling' || phase === 'revealed' || phase === 'dueling' || phase === 'active' || phase === 'resolving';

  return (
    <div className="space-y-4">
      {/* HEADER: Home + full-width timer bar + end session */}
      <div className="flex items-center gap-3">
        <Link
          to="/"
          className="inline-flex items-center gap-2 rounded-xl glass px-3.5 py-2.5 text-sm font-medium hover:bg-foreground/10 transition shrink-0"
        >
          <Home className="h-4 w-4 text-accent2" /> Home
        </Link>
        <TimerBar
          secondsLeft={timer.secondsLeft}
          total={session.timerDuration}
          running={timer.running}
          enabled={session.timerEnabled}
        />
        <button
          onClick={endSession}
          className="inline-flex items-center gap-2 rounded-xl bg-destructive/15 border border-destructive/30 text-destructive px-3.5 py-2.5 text-sm font-medium hover:bg-destructive/25 transition shrink-0"
        >
          <LogOut className="h-4 w-4" /> <span className="hidden sm:inline">End Session</span>
        </button>
      </div>

      {notice && (
        <GlassCard className="p-3 flex items-center justify-between gap-3 border-yellow-400/30">
          <p className="text-sm text-yellow-300 flex items-center gap-2"><AlertCircle className="h-4 w-4" /> {notice}</p>
          <button onClick={resetPool} className="text-xs rounded-lg bg-yellow-400/15 text-yellow-300 px-3 py-1.5 hover:bg-yellow-400/25 transition">Reset pool</button>
        </GlassCard>
      )}

      {/* CENTRAL SPLIT: question+choices (left) | number grid (right) */}
      <div className="grid lg:grid-cols-5 gap-4">
        {/* LEFT ~60% */}
        <div className={phase === 'idle' ? 'hidden' : `lg:col-span-3 ${shake ? 'animate-shake' : ''}`}>
          {showQuestion && activeQuestion ? (
            <GlassCard className={`relative p-5 md:p-7 min-h-[340px] flex flex-col ${resolveKind === 'correct' ? 'glow-accent2' : ''} ${resolveKind === 'wrong' ? 'glow-danger' : ''}`}>
              <div className="absolute top-3 right-3 flex items-center gap-2 z-10">
                {(answerRevealed || resolveKind === 'correct') && (
                  <button
                    onClick={closeQuestion}
                    title="Close question"
                    className="h-9 w-9 rounded-xl glass flex items-center justify-center hover:bg-destructive/15 hover:text-destructive transition"
                  >
                    <X className="h-4 w-4" />
                  </button>
                )}
                <button
                  onClick={() => setFs(true)}
                  title="Fullscreen question (F)"
                  className="h-9 w-9 rounded-xl glass flex items-center justify-center hover:bg-foreground/10 transition"
                >
                  <Maximize2 className="h-4 w-4 text-primary" />
                </button>
              </div>
              <QuestionCanvas
                question={activeQuestion}
                revealed={answerRevealed || resolveKind === 'correct'}
                eliminated={eliminatedOptions}
                pickedWrong={resolveKind === 'wrong' ? selectedOption : null}
                interactive={phase === 'active' && !!currentTrainee}
                onPickOption={onSelectOption}
                zoomPct={zoomPct}
                onZoom={setZoomPct}
              />

              {phase === 'active' && (
                <div className="mt-auto pt-5">
                  <HotkeyBar activeQuestion={activeQuestion} answerRevealed={answerRevealed} onReveal={revealAnswer} onCorrect={onCorrect} onWrong={onWrong} onPass={onPass} />
                </div>
              )}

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
          ) : (
            <GlassCard className="p-10 min-h-[340px] flex flex-col items-center justify-center text-center text-muted-foreground">
              <div className="h-14 w-14 rounded-2xl bg-foreground/5 border border-foreground/10 flex items-center justify-center mb-4">
                <Hash className="h-7 w-7 text-primary/60" />
              </div>
              <p className="font-display font-semibold text-foreground">Select a number from the board</p>
              <p className="text-sm mt-1">The question reveals here, then spin for a trainee.</p>
            </GlassCard>
          )}
        </div>

        {/* RIGHT ~40%: number grid */}
        <div className={`${phase === 'idle' ? 'lg:col-span-5' : 'lg:col-span-2'}`}>
          <GlassCard className="p-6 h-full transition-all duration-500 relative">
            <button
              onClick={pickRandomQuestion}
              disabled={qSpinning || (phase !== 'idle' && !(answerRevealed || resolveKind === 'correct')) || !sessionQuestions.some((q) => !doneMap[q.id])}
              title="Pick random question (R)"
              className="absolute -top-4 right-5 h-14 w-14 rounded-2xl bg-accent2 text-accent2-foreground shadow-xl glow-accent2 hover:scale-105 transition disabled:opacity-40 disabled:cursor-not-allowed flex items-center justify-center"
            >
              <Dices className={`h-6 w-6 ${qSpinning ? 'animate-spin' : ''}`} />
            </button>
            <div className="flex items-center justify-between mb-5">
              <div>
                <h2 className="font-display font-bold text-xl flex items-center gap-2"><Hash className="h-5 w-5 text-primary" /> The Board</h2>
                <p className="text-sm text-muted-foreground mt-1">{session.batchName} \u00b7 {session.trainerName}</p>
              </div>
              <div className="flex gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-foreground/5 border border-foreground/10 px-3 py-1.5 text-sm font-medium">
                  <Users className="h-4 w-4 text-primary" /> {eligiblePool.length}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-foreground/5 border border-foreground/10 px-3 py-1.5 text-sm font-medium">
                  <CheckCircle2 className="h-4 w-4 text-accent2" /> {completedCount}/{totalQuestions}
                </span>
              </div>
            </div>
            <NumberGrid
              questions={sessionQuestions}
              doneMap={doneMap}
              activeId={activeQuestion?.id}
              sweepId={sweepId}
              lockedId={lockedId}
              interactive={!qSpinning}
              onSelect={selectTile}
            />
          </GlassCard>
        </div>
      </div>

      {/* FOOTER: NAME field + Select button + ON-DECK SLOT MACHINE */}
      <GlassCard strong className="p-4 md:p-5">
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
          {/* NAME field */}
          <div className="flex-1 min-w-0">
            <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground mb-1.5">Current Trainee</p>
            <FooterName
              names={eligiblePool.length ? eligiblePool : session.participantNames}
              spinning={false}
              result={currentTrainee}
              placeholder={phase === 'dueling' ? 'Duel in progress\u2026' : phase === 'filling' ? 'Filling on-deck\u2026' : phase === 'revealed' ? 'Press Select to duel' : phase === 'idle' ? 'Awaiting selection' : '\u2014'}
            />
          </div>

          {/* Select button */}
          <div className="flex items-center justify-center">
            <button
              onClick={pressRandomizer}
              disabled={phase !== 'revealed'}
              title="Select Active Reciter (Space)"
              className={`relative h-20 w-20 sm:h-24 sm:w-24 rounded-full flex flex-col items-center justify-center font-display font-bold transition-all shrink-0 ${
                phase === 'revealed'
                  ? 'bg-gradient-to-br from-primary to-accent2 text-primary-foreground glow-primary animate-pulse-glow hover:scale-105'
                  : phase === 'dueling'
                  ? 'bg-foreground/10 text-primary'
                  : 'bg-foreground/5 text-muted-foreground/40 cursor-not-allowed'
              }`}
            >
              {phase === 'dueling' ? (
                <Loader2 className="h-7 w-7 animate-spin" />
              ) : (
                <>
                  <Shuffle className="h-6 w-6" />
                  <span className="text-[11px] mt-0.5">Select</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* ON-DECK SLOT MACHINE */}
        {['filling', 'revealed', 'dueling', 'active', 'resolving'].includes(phase) && (onDeck.some(Boolean) || phase1Fill) && (
          <div className="mt-4">
            <OnDeckMachine
              slots={onDeck}
              fillNames={phase1Fill}
              fillRun={phase1Run}
              duelRun={duelRun}
              resetRun={resetRun}
              resolveKind={resolveKind}
              roster={session.participantNames}
              onSlotLock={onSlotLock}
              onFillComplete={onFillComplete}
              onWinner={onWinner}
              onDuelComplete={onDuelComplete}
            />
          </div>
        )}
      </GlassCard>

      {fs && activeQuestion && (
        <QuestionFullscreen
          question={activeQuestion}
          revealed={answerRevealed || resolveKind === 'correct'}
          eliminated={eliminatedOptions}
          pickedWrong={resolveKind === 'wrong' ? selectedOption : null}
          interactive={phase === 'active' && !!currentTrainee}
          onSelectOption={onSelectOption}
          timer={{ secondsLeft: timer.secondsLeft, total: session.timerDuration, running: timer.running, enabled: session.timerEnabled }}
          onClose={() => setFs(false)}
          traineeName={currentTrainee}
        />
      )}

      {nameReveal && <NameReveal name={nameReveal} />}
    </div>
  );
}