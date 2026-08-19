import { AlertTriangle } from 'lucide-react';

export default function CircularTimer({ secondsLeft, total, running }) {
  const radius = 52;
  const circ = 2 * Math.PI * radius;
  const ratio = total > 0 ? Math.max(0, secondsLeft) / total : 0;
  const offset = circ * (1 - ratio);
  const danger = secondsLeft <= 5 && secondsLeft > 0;
  const expired = secondsLeft <= 0;

  let color = 'hsl(var(--primary))';
  if (expired) color = 'hsl(var(--destructive))';
  else if (danger) color = 'hsl(var(--destructive))';

  return (
    <div className="relative h-32 w-32 flex items-center justify-center">
      <svg className="absolute inset-0 -rotate-90" viewBox="0 0 120 120">
        <circle cx="60" cy="60" r={radius} fill="none" stroke="rgba(255,255,255,0.08)" strokeWidth="8" />
        <circle
          cx="60"
          cy="60"
          r={radius}
          fill="none"
          stroke={color}
          strokeWidth="8"
          strokeLinecap="round"
          strokeDasharray={circ}
          strokeDashoffset={offset}
          style={{
            transition: 'stroke-dashoffset 1s linear, stroke 0.3s',
            filter: danger || expired ? `drop-shadow(0 0 8px ${color})` : 'none',
          }}
        />
      </svg>
      <div className={`flex flex-col items-center ${danger ? 'animate-pulse' : ''}`}>
        <span className="font-display font-bold text-3xl" style={{ color }}>
          {Math.max(0, secondsLeft)}
        </span>
        {expired ? (
          <span className="flex items-center gap-1 text-[10px] uppercase tracking-wider text-destructive">
            <AlertTriangle className="h-3 w-3" /> Time
          </span>
        ) : (
          <span className="text-[10px] uppercase tracking-wider text-muted-foreground">seconds</span>
        )}
      </div>
    </div>
  );
}