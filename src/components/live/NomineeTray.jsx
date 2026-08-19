import { useState, useEffect, useRef } from 'react';
import { Zap } from 'lucide-react';

// Decelerating bounce intervals (fast mechanical tick → heavy lock-in)
const BOUNCE_DELAYS = [120, 120, 180, 260, 260, 400, 600, 800, 1000];

export default function NomineeTray({ nominees, spinning, locked, onLocked }) {
  const [bouncing, setBouncing] = useState(0);
  const [winnerIdx, setWinnerIdx] = useState(null);
  const timers = useRef([]);
  const audioCtx = useRef(null);
  const onLockedRef = useRef(onLocked);
  onLockedRef.current = onLocked;

  const tick = (freq = 880, dur = 0.03) => {
    try {
      if (!audioCtx.current) audioCtx.current = new (window.AudioContext || window.webkitAudioContext)();
      const ctx = audioCtx.current;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'square';
      osc.frequency.value = freq;
      gain.gain.setValueAtTime(0.06, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + dur);
      osc.connect(gain).connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + dur);
    } catch {
      /* audio not available */
    }
  };

  useEffect(() => {
    if (!spinning) return;
    const len = nominees.length || 1;
    // Pick the winner up front so the bounce can land exactly on it.
    const target = Math.floor(Math.random() * len);
    let step = 0;
    setBouncing(0);
    setWinnerIdx(null);
    tick(880);

    const run = () => {
      step += 1;
      if (step >= BOUNCE_DELAYS.length) {
        setBouncing(target);
        setWinnerIdx(target);
        tick(160, 0.3); // heavy lock-in sound
        onLockedRef.current(nominees[target]);
        return;
      }
      setBouncing(step % len);
      tick(880);
      const t = setTimeout(run, BOUNCE_DELAYS[step]);
      timers.current.push(t);
    };

    const first = setTimeout(run, BOUNCE_DELAYS[0]);
    timers.current.push(first);
    return () => {
      timers.current.forEach(clearTimeout);
      timers.current = [];
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [spinning]);

  if (!nominees.length) return null;

  return (
    <div>
      <div className="flex items-center gap-2 mb-2.5">
        <span className="inline-flex items-center gap-1.5 text-[10px] font-bold uppercase tracking-[0.2em] px-2.5 py-1 rounded-full bg-accent2/15 text-accent2 border border-accent2/30">
          <Zap className="h-3.5 w-3.5" /> On Deck: {nominees.length} Candidate{nominees.length === 1 ? '' : 's'}
        </span>
      </div>

      <div
        className={`grid gap-2.5 transition-all duration-500 ${
          nominees.length >= 3 ? 'grid-cols-3' : nominees.length === 2 ? 'grid-cols-2' : 'grid-cols-1'
        } ${spinning ? 'scale-[1.03]' : 'scale-100'}`}
      >
        {nominees.map((name, i) => {
          const isBouncing = spinning && bouncing === i;
          const isWinner = locked && i === winnerIdx;
          const isLoser = locked && i !== winnerIdx;
          return (
            <div
              key={i}
              className={`relative rounded-xl border p-3 text-center transition-all duration-500 ${
                isWinner
                  ? 'scale-110 border-accent2 bg-accent2/15 glow-accent2 z-10 animate-pop'
                  : isLoser
                  ? 'opacity-30 -translate-y-2 scale-95 border-foreground/10 bg-foreground/5'
                  : isBouncing
                  ? 'border-accent2 bg-accent2/10 scale-105 animate-pulse-glow'
                  : 'border-foreground/10 bg-foreground/5'
              }`}
            >
              <span className="text-[9px] uppercase tracking-widest text-muted-foreground block">
                Candidate {String.fromCharCode(65 + i)}
              </span>
              <p className={`font-display font-bold text-sm mt-1 truncate ${isWinner ? 'text-accent2' : ''}`}>
                {name}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}