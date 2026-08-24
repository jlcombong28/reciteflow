import { Clock } from 'lucide-react';

export default function TimerBar({ secondsLeft, total, running, enabled, bare = false }) {
  const pct = total > 0 ? Math.max(0, Math.min(100, (Math.max(0, secondsLeft) / total) * 100)) : 0;
  const danger = enabled && secondsLeft <= 5 && secondsLeft > 0;
  const expired = enabled && secondsLeft <= 0;
  const color = expired || danger ? 'hsl(var(--destructive))' : 'hsl(var(--primary))';

  if (bare) {
    return (
      <div className={`w-full h-3 md:h-4 rounded-full bg-foreground/10 overflow-hidden ${danger || expired ? 'animate-pulse' : ''}`}>
        <div
          className="h-full rounded-full transition-[width] duration-1000 ease-linear"
          style={{ width: `${pct}%`, background: color, opacity: enabled ? 1 : 0.35, boxShadow: danger || expired ? `0 0 12px ${color}` : 'none' }}
        />
      </div>
    );
  }

  if (!enabled) {
    return (
      <div className="flex-1 glass rounded-xl px-4 py-3 flex items-center justify-center text-muted-foreground text-sm">
        <Clock className="h-4 w-4 mr-2" /> Timer off
      </div>
    );
  }

  return (
    <div className={`flex-1 glass rounded-xl px-4 py-2.5 ${danger ? 'animate-pulse' : ''}`}>
      <div className="flex items-center justify-between text-sm mb-1.5">
        <span className="flex items-center gap-1.5 text-muted-foreground"><Clock className="h-4 w-4" /> Timer</span>
        <span className="font-display font-bold" style={{ color }}>{Math.max(0, secondsLeft)}s</span>
      </div>
      <div className="h-3 rounded-full bg-foreground/10 overflow-hidden">
        <div
          className="h-full rounded-full transition-[width] duration-1000 ease-linear"
          style={{ width: `${pct}%`, background: color, boxShadow: danger || expired ? `0 0 10px ${color}` : 'none' }}
        />
      </div>
    </div>
  );
}