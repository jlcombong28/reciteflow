import { useState, useEffect, useRef } from 'react';
import { Zap } from 'lucide-react';
import CylinderReel from '@/components/live/CylinderReel';

// Stage 1 — staggered lock-in times per reel (Slot A/B/C)
const LOCK_DELAYS = [1200, 2000, 2800];
// Stage 2 — decelerating ping-pong sweep intervals (ease-out)
const HOP_DELAYS = [60, 120, 250, 500, 60, 120, 250, 500];

function buildPingPong(n) {
  const seq = [];
  let pos = 0;
  let dir = 1;
  for (let i = 0; i < HOP_DELAYS.length; i += 1) {
    seq.push(pos);
    pos += dir;
    if (pos >= n - 1) { pos = n - 1; dir = -1; }
    else if (pos <= 0) { pos = 0; dir = 1; }
  }
  return seq;
}

/**
 * 3-Candidate On-Deck Engine.
 * Stage 1 (fillRun): triple 3D cylindrical drum reel reveal, staggered
 *   deceleration locking at 1.2s / 2.0s / 2.8s with Sky Blue pulses.
 * Stage 2 (duelRun): ping-pong laser sweep across the 3 slots, then a
 *   "shatter & lock" climax — losers dissolve, winner bursts forward in a
 *   Neon Lime flare ring.
 */
export default function OnDeckMachine({
  slots, fillNames, fillRun, duelRun, resetRun, resolveKind, roster,
  onSlotLock, onFillComplete, onWinner, onDuelComplete,
}) {
  const [reelLocked, setReelLocked] = useState([false, false, false]);
  const [hopSlot, setHopSlot] = useState(null);
  const [winnerSlot, setWinnerSlot] = useState(null);
  const [shatter, setShatter] = useState(false);
  const timers = useRef([]);
  const audio = useRef(null);
  const completed = useRef(0);
  const spinSlotsRef = useRef([]);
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
    } catch { /* audio unavailable */ }
  };
  const clack = () => beep(180, 0.12, 'square', 0.09);
  const ding = () => { beep(880, 0.5, 'sine', 0.1); beep(1320, 0.5, 'sine', 0.06); };
  const hopTick = () => beep(660, 0.03, 'square', 0.05);

  // ── Stage 1: Triple Cylindrical Drum Reel Reveal ──
  useEffect(() => {
    if (fillRun === 0) return;
    const spinSlots = [0, 1, 2].filter((i) => fillNames && fillNames[i]);
    if (!spinSlots.length) { cb.current.onFillComplete?.(); return; }
    spinSlotsRef.current = spinSlots;
    completed.current = 0;
    setReelLocked([false, false, false]);
    setWinnerSlot(null);
    setHopSlot(null);
    setShatter(false);
    // Each CylinderReel drives its own easeOutCubic spin + staggered lock.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fillRun]);

  const handleReelLock = (i) => {
    setReelLocked((prev) => { const n = [...prev]; n[i] = true; return n; });
    if (i === 2) ding(); else clack();
    cb.current.onSlotLock?.(i, fillNames[i]);
    completed.current += 1;
    if (completed.current >= spinSlotsRef.current.length) {
      const t = setTimeout(() => cb.current.onFillComplete?.(), 250);
      timers.current.push(t);
    }
  };

  // ── Stage 2: Ping-Pong Laser Sweep + Shatter & Lock ──
  useEffect(() => {
    if (duelRun === 0) return;
    const seq = buildPingPong(3);
    setWinnerSlot(null);
    setShatter(false);
    setHopSlot(seq[0]);
    hopTick();

    let elapsed = 0;
    seq.slice(1).forEach((pos, idx) => {
      elapsed += HOP_DELAYS[idx];
      const t = setTimeout(() => { setHopSlot(pos); hopTick(); }, elapsed);
      timers.current.push(t);
    });

    const total = HOP_DELAYS.reduce((a, b) => a + b, 0);
    const lockT = setTimeout(() => {
      setHopSlot(null);
      const target = Math.floor(Math.random() * 3);
      setShatter(true);
      setWinnerSlot(target);
      ding();
      cb.current.onWinner?.(slots[target], target);
      const done = setTimeout(() => cb.current.onDuelComplete?.(), 1200);
      timers.current.push(done);
    }, total);
    timers.current.push(lockT);

    return () => { timers.current.forEach(clearTimeout); timers.current = []; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [duelRun]);

  // ── Reset stale visuals (re-enter revealed after wrong/pass / new round) ──
  useEffect(() => {
    if (resetRun === 0) return;
    setWinnerSlot(null);
    setHopSlot(null);
    setShatter(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [resetRun]);

  const filled = slots.filter(Boolean).length;

  const cardTransform = (i) => {
    if (winnerSlot === i) return 'perspective(800px) translateZ(18px) scale(1.1)';
    if (winnerSlot !== null && winnerSlot !== i) return 'scale(0.95)';
    if (hopSlot === i && winnerSlot === null) return 'scale(1.05)';
    return 'none';
  };

  const cardClass = (i) => {
    const isHop = hopSlot === i && winnerSlot === null;
    const isWinner = winnerSlot === i;
    const isLoser = winnerSlot !== null && winnerSlot !== i;
    const isLockedReel = reelLocked[i];
    if (isLoser) return 'border-foreground/10 bg-foreground/5 opacity-25';
    if (isWinner && resolveKind === 'wrong') return 'border-destructive bg-destructive/15 shadow-[0_0_40px_rgba(248,113,113,0.6)] ring-4 ring-destructive';
    if (isWinner) return 'border-[#A3E635] bg-[#A3E635]/15 shadow-[0_0_40px_rgba(163,230,53,0.6)] ring-4 ring-[#A3E635]';
    if (isHop) return 'border-sky-400 bg-sky-400/10 shadow-[0_0_25px_rgba(56,189,248,0.6)] ring-2 ring-sky-400';
    if (isLockedReel) return 'border-sky-400 bg-sky-400/10 shadow-[0_0_18px_rgba(56,189,248,0.35)]';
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
          const fillName = fillNames && fillNames[i];
          const isSpinning = !!fillName && !reelLocked[i];
          const name = slots[i] || fillName;
          return (
            <div
              key={i}
              className={`relative rounded-xl border p-3 text-center backdrop-blur-md transition-all duration-500 ${cardClass(i)}`}
              style={{ transformStyle: 'preserve-3d', transform: cardTransform(i) }}
            >
              <span className="text-[9px] uppercase tracking-widest text-muted-foreground block mb-1">
                Slot {String.fromCharCode(65 + i)}
              </span>
              {isSpinning ? (
                <CylinderReel
                  target={fillName}
                  roster={roster}
                  spin={fillRun}
                  duration={LOCK_DELAYS[i] ?? 2800}
                  onLock={() => handleReelLock(i)}
                />
              ) : name ? (
                <p className={`font-display font-bold text-sm truncate ${winnerSlot === i ? 'text-[#A3E635]' : 'text-foreground'}`}>
                  {name}
                </p>
              ) : (
                <p className="font-display font-bold text-sm truncate text-muted-foreground/40">Vacant</p>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}