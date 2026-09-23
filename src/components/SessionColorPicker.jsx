import { Check } from 'lucide-react';
import { SESSION_COLORS, sessionHex } from '@/lib/sessionColor';

/**
 * Compact palette of color swatches. Selecting a key (including '' for default)
 * calls onChange with that key.
 */
export default function SessionColorPicker({ value, onChange, size = 'md' }) {
  const swatch = size === 'sm' ? 'h-6 w-6' : 'h-8 w-8';
  return (
    <div className="flex flex-wrap gap-2">
      {SESSION_COLORS.map((c) => {
        const active = (value || '') === c.key;
        return (
          <button
            key={c.key || 'default'}
            type="button"
            onClick={() => onChange(c.key)}
            title={c.label}
            className={`${swatch} rounded-full border-2 flex items-center justify-center transition ${
              active ? 'ring-2 ring-offset-2 ring-offset-background scale-110' : 'hover:scale-105'
            } ${c.key === '' ? 'border-foreground/30 bg-foreground/5' : ''}`}
            style={c.hex ? { backgroundColor: c.hex, borderColor: c.hex } : undefined}
          >
            {active && <Check className="h-3.5 w-3.5 text-white drop-shadow" />}
          </button>
        );
      })}
    </div>
  );
}