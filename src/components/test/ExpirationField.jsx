import { useState } from 'react';

function toLocalInputValue(iso) {
  if (!iso) return '';
  const d = new Date(iso);
  if (isNaN(d.getTime())) return '';
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/**
 * Expiration picker with quick presets (auto-computed from now) plus a manual
 * date & time fallback. Avoids the broken datetime-local round-trip by converting
 * the stored UTC ISO to the user's local datetime-local value for display.
 */
export default function ExpirationField({ value, onChange }) {
  const [mode, setMode] = useState(() => (value ? 'manual' : 'none'));

  const applyPreset = (mins) => onChange(new Date(Date.now() + mins * 60000).toISOString());

  const onMode = (m) => {
    setMode(m);
    if (m === 'none') onChange('');
    else if (m === '30m') applyPreset(30);
    else if (m === '1h') applyPreset(60);
  };

  return (
    <div>
      <label className="text-sm text-muted-foreground">Expiration</label>
      <div className="flex gap-1 glass rounded-xl p-1 mt-1 w-fit">
        <ModeBtn active={mode === 'none'} onClick={() => onMode('none')} label="None" />
        <ModeBtn active={mode === '30m'} onClick={() => onMode('30m')} label="30 min" />
        <ModeBtn active={mode === '1h'} onClick={() => onMode('1h')} label="1 hour" />
        <ModeBtn active={mode === 'manual'} onClick={() => onMode('manual')} label="Manual" />
      </div>
      {mode === 'manual' && (
        <input
          type="datetime-local"
          value={toLocalInputValue(value)}
          onChange={(e) => onChange(e.target.value ? new Date(e.target.value).toISOString() : '')}
          className="glass-input w-full px-4 py-2.5 mt-2"
        />
      )}
      {value && <p className="text-xs text-muted-foreground mt-1.5">Expires {new Date(value).toLocaleString()}</p>}
    </div>
  );
}

function ModeBtn({ active, onClick, label }) {
  return (
    <button onClick={onClick} className={`rounded-lg px-3 py-1.5 text-sm transition ${active ? 'bg-foreground/10 text-primary' : 'text-muted-foreground hover:bg-foreground/5'}`}>{label}</button>
  );
}