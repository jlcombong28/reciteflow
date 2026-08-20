import { Type } from 'lucide-react';
import { Slider } from '@/components/ui/slider';

/**
 * Minimal aesthetic fluid text-size slider. Single control, 75–200%.
 */
export default function TypeToolbar({ zoomPct, onZoom }) {
  return (
    <div className="glass rounded-full pl-2.5 pr-3 py-1.5 shadow-lg border border-white/15 flex items-center gap-2 shrink-0">
      <Type className="h-3.5 w-3.5 text-muted-foreground" />
      <Slider
        value={[zoomPct]}
        min={75}
        max={200}
        step={5}
        onValueChange={(v) => onZoom(v[0])}
        className="w-28 [&_[role=slider]]:border-accent2 [&_[role=slider]]:ring-accent2/40"
      />
      <span className="min-w-[40px] text-center text-[11px] font-bold text-primary">{zoomPct}%</span>
    </div>
  );
}