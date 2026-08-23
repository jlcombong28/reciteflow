import { useState, useEffect, useRef } from 'react';
import { Zap } from 'lucide-react';

// Phase 1 — per-slot staggered lock-in times (Slot A/B/C)
const LOCK_DELAYS = [1200, 2000, 2800];
// Phase 2 — decelerating spotlight hops before the winner lands
const HOP_DELAYS = [100, 180, 350, 650];

function randName(roster) {
  if (!roster || !roster.length) return '…';
  return roster[Math.floor(Math.random() * roster.length)];
}

/**
 * 3-Candidate On-Deck Slot Machine & Elimination Engine.
 *
 * Phase 1 (fillRun trigger): triple-reel slot machine reveal for vacant slots,
 * staggered lock-in with CLACK/DING cues.
 * Phase 2 (duelRun trigger): neon spotlight hops A→B→C with decelerating
 * timing, then a Neon Lime winner lock-in; losers fade.
 */
export default function OnDeckMachine({
  slots,          // [name|null, name|null, name|null] — current on-deck
  fillNames,      // [name|null x3] — names to spin into vacant slots (Phase 1)
  fillRun,        // increment to trigger Phase 1
  duelRun,        // increment to trigger Phase 2
  resetRun,       // increment to clear stale duel visuals
  resolveKind,    // 'correct' | 'wrong' | null — winner card styling on resolve
  roster,         // full participant list for reel blur tickers
  onSlotLock,     // (slotIndex, name) -> void
  onFillComplete, // () -> void
  onWinner,       // (name, slotIndex) -> void
  onDuelComplete,  // () -> void
}) {
  const [spinning, setSpinning] = useState([false, false, false]);
  const [justLocked, setJustLocked] = useState([false, false, false]);
  const [ticker, setTicker] = useState(['', '', '']);
  const [hopSlot, setHopSlot] = useState(null);
  const [winnerSlot, setWinnerSlot] = useState(null);
  const timers = useRef([]);
  const audio = useRef(null);
  const cb = useRef({ onSlotLock, onFillComplete, onWinner, onDuelComplete });
  cb.current = { onSlotLock, onFillComplete, onWinner, onDuelComplete };

  const beep = (freq, dur = 0.03, type = 'square', gain = 0.06) => {
    try {
      if (!audio.current) audio.current = new (window.AudioContext || window.webkitAudioContext)();
      const ctx = audio.current;
      const osc = ctx.createOscillator();
      const g = ctx.createGain();
      osc.type = type;
      osc.frequency.value = freq;
      g.gain.setValueAtTime(gain, ctx.currentTime);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.connect(g).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch {
      /* audio unavailable */
    }
  };
  const clack = () => beep(180, 0.12, 'square', 0.09);
  const ding = () => { beep(880, 0.5, 'sine', 0.1); beep(1320, 0.5, 'sine', 0.06); };
  const hopTick = () => beep(660, 0.03, 'square', 0.05);

  // ── Phase 1: Triple-Reel Slot Machine Reveal ──
  useEffect(() => {
    if (fillRun === 0) return;
    const spinSlots = [0, 1, 2].filter((i) => fillNames && fillNames[i]);
    if (!spinSlots.length) { cb.current.onFillComplete?.(); return; }

    setSpinning([0, 1, 2].map((i) => spinSlots.includes(i)));
    setJustLocked([false, false, false]);
    setWinnerSlot(null);
    setHopSlot(null);

    const iv = setInterval(() => {
      setTicker((prev) => prev.map((t, i) => (spinSlots.includes(i) ? randName(roster) : t)));
    }, 60);
    timers.current.push(iv);

    spinSlots.forEach((i) => {
      const t = setTimeout(() => {
        setSpinning((prev) => { const n = [...prev]; n[i] = false; return n; });
        setJustLocked((prev) => { const n = [...prev]; n[i] = true; return n; });
        if (i === 2) ding(); else clack();
        cb.current.onSlotLock?.(i, fillNames[i]);
      }, LOCK_DELAYS[i] ?? 2800);
      timers.current.push(t);
    });

    const last = Math.max(...spinSlots.map((i) => LOCK_DELAYS[i] ?? 2800));
    const done = setTimeout(() => {
      clearInterval(iv);
      setJustLocked([false, false, false]);
      cb.current.onFillComplete?.();
    }, last + 250);
    timers.current.push(done);

    return () => { clearInterval(iv); timers.current.forEach(clearTimeout); timers.current = []; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fillRun]);

  // ── Phase 2: Final Pick Duel ──
  useEffect(() => {
    if (duelRun === 0) return;
    const target = Math.floor(Math.random() * 3);
    let step = 0;
    setWinnerSlot(null);
    setHopSlot(0);
    hopTick();

    const run = () => {
      step += 1;
      if (step >= HOP_DELAYS.length) {
        setHopSlot(null);
        setWinnerSlot(target);
        ding();
        cb.current.onWinner?.(slots[target], target);
        const done = setTimeout(() => cb.current.onDuelComplete?.(), 1200);
        timers.current.push(done);
        return;
      }
      setHopSlot(step % 3);
      hopTick();
      const t = setTimeout(run, HOP_DELAYS[step]);
      timers.current.push(t);
    };

    const first = setTimeout(run, HOP_DELAYS[0]);
    timers.current.push(first);
    return () => { timers.current.forEach(clearTimeout); timers.current = []; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [duelRun]);

  // Clear stale duel visuals (e.g. when re-entering revealed after wrong/pass)
  useEffect(() => {
    if (resetRun === 0) return;
    setWinnerSlot(null);
    setHopSlot(null);
    setSpinning([false, false, false]);
    setJustLocked([false, false, false]);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetRun]);

  const filled = slots.filter(Boolean).length;

  const cardClass = (i) => {
    const isSpin = spinning[i];
    const isLocked = justLocked[i];
    const isVacant = !isSpin && !slots[i];
    const isHop = hopSlot === i && winnerSlot === null;
    const isWinner = winnerSlot === i;
    const isLoser = winnerSlot !== null && winnerSlot !== i;

    if (isWinner && resolveKind === 'wrong')
      return 'scale-110 border-destructive bg-destructive/15 glow-danger z-10 animate-pop';
    if (isWinner)
      return 'scale-110 border-accent2 bg-accent2/15 glow-accent2 z-10 animate-pop';
    if (isLoser) return 'opacity-40 scale-95 border-foreground/10 bg-foreground/5';
    if (isHop) return 'border-lime-400 bg-lime-400/10 scale-105 ring-4 ring-lime-400/60';
    if (isLocked) return 'border-accent2 bg-accent2/10 glow-accent2 animate-pop';
    if (isSpin) return 'border-sky-400/60 bg-sky-400/10';
    if (isVacant) return 'border-dashed border-foreground/15 bg-foreground/[0.02]';
    return 'border-foreground/10 bg-foreground/5';
  };

  return (
    <div>
      <div className="flex items-center gap-2 mb-2.5">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] px-2.5 py-1 rounded-full bg-accent2/15 text-accent2 border border-accent2/30">
          <Zap className="h-3.5 w-3.5" /> On Deck: {filled} Candidate{filled === 1 ? '' : 's'}
        </span>
      </div>

      <div className="grid grid-cols-3 gap-2.5">
        {[0, 1, 2].map((i) => {
          const isSpin = spinning[i];
          const name = isSpin ? ticker[i] : slots[i];
          return (
            <div
              key={i}
              className={`relative rounded-xl border p-3 text-center transition-all duration-300 ${cardClass(i)}`}
            >
              <span className="text-[9px] uppercase tracking-widest text-muted-foreground block">
                Slot {String.fromCharCode(65 + i)}
              </span>
              {isSpin ? (
                <p className="font-display font-bold text-sm mt-1 truncate blur-[2px] opacity-80 select-none">
                  {name || '…'}
                </p>
              ) : name ? (
                <p className={`font-display font-bold text-sm mt-1 truncate ${winnerSlot === i ? 'text-accent2' : ''}`}>
                  {name}
                </p>
              ) : (
                <p className="font-display font-bold text-sm mt-1 truncate text-muted-foreground/40">Vacant</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}