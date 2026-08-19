import { useState, useEffect, useRef } from 'react';
import { Sparkles } from 'lucide-react';

export default function Roulette({ names, spinning, result }) {
  const [display, setDisplay] = useState('');
  const idx = useRef(0);

  useEffect(() => {
    if (!spinning || !names.length) return;
    const id = setInterval(() => {
      idx.current = (idx.current + 1) % names.length;
      setDisplay(names[idx.current]);
    }, 70);
    return () => clearInterval(id);
  }, [spinning, names]);

  useEffect(() => {
    if (!spinning) {
      setDisplay(result || names[0] || '\u2014');
    }
  }, [spinning, result, names]);

  return (
    <div className="flex flex-col items-center justify-center py-6 select-none">
      <div className="flex items-center gap-2 text-xs uppercase tracking-[0.25em] text-muted-foreground mb-3">
        <Sparkles className="h-3.5 w-3.5 text-accent2" />
        {spinning ? 'Selecting trainee' : 'Selected trainee'}
      </div>
      <div
        className={`relative px-8 py-6 rounded-2xl glass-strong text-center min-w-[260px] transition-all duration-300 ${
          spinning ? 'scale-105' : 'glow-accent2 animate-pop'
        }`}
      >
        <p
          className={`font-display font-extrabold tracking-tight break-words ${
            spinning ? 'text-primary text-3xl' : 'text-accent2 text-4xl'
          }`}
        >
          {display || '\u2014'}
        </p>
        {spinning && (
          <div className="mt-3 flex justify-center gap-1.5">
            {[0, 1, 2].map((d) => (
              <span
                key={d}
                className="h-2 w-2 rounded-full bg-primary/70"
                style={{ animation: `pulseGlow 1s ease-in-out ${d * 0.15}s infinite` }}
              />
            ))}
          </div>
        )}
      </div>
    </div>
  );
}