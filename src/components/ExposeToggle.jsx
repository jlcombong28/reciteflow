import { Eye, EyeOff } from 'lucide-react';

/**
 * Super-Admin-only pill that flips an item's `visible_to_admins` flag,
 * exposing (or re-hiding) it to regular Admins. The parent supplies the
 * current value and an onChange that persists through the synced collection.
 */
export default function ExposeToggle({ visible, onChange, label = 'Expose to admins' }) {
  const on = visible !== false;
  return (
    <button
      type="button"
      onClick={(e) => { e.stopPropagation(); onChange(!on); }}
      title={on ? 'Visible to admins — click to hide' : 'Hidden from admins — click to expose'}
      className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium transition ${on ? 'bg-accent2/15 text-accent2' : 'bg-foreground/10 text-muted-foreground hover:bg-foreground/15'}`}
    >
      {on ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
      {on ? 'Visible' : 'Hidden'}
    </button>
  );
}