import { RotateCcw, Minus, Plus } from 'lucide-react';
import { Slider } from '@/components/ui/slider';

const PRESETS = [
  { id: 'auto', label: 'Auto' },
  { id: 'focus', label: 'Focus' },
  { id: 'compact', label: 'Compact' },
];

const SPACINGS = [
  { id: 'tight', label: 'Tight' },
  { id: 'normal', label: 'Normal' },
  { id: 'relaxed', label: 'Relaxed' },
];

/**
 * Floating glassmorphic typography toolbar — preset view modes, a fluid zoom
 * slider (75–200%), line-spacing toggle, and a reset button.
 */
export default function TypeToolbar({ preset, zoomPct, spacing, onPreset, onZoom, onSpacing, onReset }) {
  return (
    <div className="absolute top-0 right-0 z-20 glass-strong rounded-2xl p-2.5 shadow-2xl border border-white/15 flex flex-col gap-2 w-[236px] animate-pop">
      {/* Preset segmented switch */}
      <div className="flex gap-1 glass rounded-xl p-1">
        {PRESETS.map((p) => (
          <button
            key={p.id}
            onClick={() => onPreset(p.id)}
            className={`flex-1 rounded-lg px-2 py-1.5 text-[11px] font-semibold transition ${
              preset === p.id ? 'bg-gradient-to-r from-sky-500 to-accent2 text-white shadow' : 'text-muted-foreground hover:bg-foreground/10'
            }`}
          >
            {p.label}
          </button>
        ))}
      </div>

      {/* Fluid zoom slider */}
      <div className="flex items-center gap-2 px-1">
        <button
          onClick={() => { onPreset('custom'); onZoom(Math.max(75, zoomPct - 5)); }}
          className="rounded-lg p-1 hover:bg-foreground/10 text-muted-foreground hover:text-primary transition"
          title="Shrink (Ctrl+[)"
        >
          <Minus className="h-3.5 w-3.5" />
        </button>
        <Slider
          value={[zoomPct]}
          min={75}
          max={200}
          step={5}
          onValueChange={(v) => { onPreset('custom'); onZoom(v[0]); }}
          className="flex-1 [&_[role=slider]]:border-accent2 [&_[role=slider]]:ring-accent2/40"
        />
        <button
          onClick={() => { onPreset('custom'); onZoom(Math.min(200, zoomPct + 5)); }}
          className="rounded-lg p-1 hover:bg-foreground/10 text-muted-foreground hover:text-primary transition"
          title="Grow (Ctrl+])"
        >
          <Plus className="h-3.5 w-3.5" />
        </button>
        <span className="min-w-[44px] text-center text-[11px] font-bold glass rounded-full px-2 py-0.5 text-primary">
          {zoomPct}%
        </span>
      </div>

      {/* Line spacing + reset */}
      <div className="flex items-center gap-1">
        {SPACINGS.map((s) => (
          <button
            key={s.id}
            onClick={() => onSpacing(s.id)}
            className={`flex-1 rounded-lg px-1.5 py-1 text-[10px] font-medium transition ${
              spacing === s.id ? 'bg-foreground/15 text-foreground' : 'text-muted-foreground hover:bg-foreground/10'
            }`}
          >
            {s.label}
          </button>
        ))}
        <button
          onClick={onReset}
          title="Reset View (Ctrl+0)"
          className="rounded-lg p-1.5 hover:bg-foreground/10 text-muted-foreground hover:text-primary transition"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>
    </div>
  );
}