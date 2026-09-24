import { Eye, EyeOff } from 'lucide-react';

/**
 * Per-item "Visible to other admins" toggle. Rendered only for super-admins
 * in the question, session, and report editors.
 */
export default function VisibilityToggle({ value, onChange, label = 'Visible to other admins' }) {
  const on = value !== false;
  return (
    <label className="flex items-center gap-3 cursor-pointer select-none">
      <button
        type="button"
        onClick={() => onChange(!on)}
        className={`relative h-7 w-12 rounded-full transition ${on ? 'bg-accent2' : 'bg-foreground/15'}`}
        aria-pressed={on}
      >
        <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-foreground transition-all ${on ? 'left-[1.375rem]' : 'left-0.5'}`} />
      </button>
      <span className="flex items-center gap-1.5 text-sm font-medium">
        {on ? <Eye className="h-3.5 w-3.5 text-accent2" /> : <EyeOff className="h-3.5 w-3.5 text-muted-foreground" />}
        {label}
      </span>
    </label>
  );
}