import { History, FileClock, Trash2 } from 'lucide-react';
import GlassCard from '@/components/GlassCard';

const ACTION_LABELS = {
  sign_in: 'Signed in',
  code_change: 'Changed access code',
  code_add: 'Added access code',
  code_remove: 'Removed access code',
  code_tier: 'Changed code tier',
  lock_site: 'Locked the site',
};

const OP_STYLES = {
  create: { label: 'Created', cls: 'bg-accent2/15 text-accent2' },
  update: { label: 'Updated', cls: 'bg-primary/15 text-primary' },
  delete: { label: 'Deleted', cls: 'bg-destructive/15 text-destructive' },
};

function fmtTs(ts) {
  try {
    return new Date(ts).toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  } catch {
    return '';
  }
}

function Row({ children }) {
  return <div className="flex items-start gap-3 py-2 border-b border-foreground/5 last:border-0">{children}</div>;
}

function detailsText(details) {
  if (!details || typeof details !== 'object') return '';
  const entries = Object.entries(details).filter(([, v]) => v !== undefined && v !== null && v !== '');
  if (!entries.length) return '';
  return entries.map(([k, v]) => `${k}: ${v}`).join(' · ');
}

export default function SettingsLogs({ activity, versions, onClearActivity, onClearVersion }) {
  return (
    <>
      <GlassCard className="p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg flex items-center gap-2">
              <History className="h-5 w-5 text-primary" /> Activity Log
            </h2>
            <p className="text-sm text-muted-foreground mt-1">Trainer sign-ins and admin actions.</p>
          </div>
          <button
            onClick={onClearActivity}
            disabled={!activity.length}
            className="inline-flex items-center gap-1.5 rounded-lg border border-foreground/10 px-3 py-1.5 text-xs font-medium hover:bg-foreground/10 transition disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" /> Clear
          </button>
        </div>
        <div className="mt-4 max-h-72 overflow-y-auto pr-1">
          {activity.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No activity recorded yet.</p>
          ) : (
            activity.map((e) => {
              const dt = detailsText(e.details);
              return (
                <Row key={e.id}>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium">{ACTION_LABELS[e.action] || e.action}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {fmtTs(e.ts)} · {e.label} <span className="font-mono opacity-70">{e.code}</span>
                    </p>
                    {dt && <p className="text-xs text-muted-foreground/80 mt-0.5">{dt}</p>}
                  </div>
                </Row>
              );
            })
          )}
        </div>
      </GlassCard>

      <GlassCard className="p-6">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h2 className="font-display font-bold text-lg flex items-center gap-2">
              <FileClock className="h-5 w-5 text-accent2" /> Version History
            </h2>
            <p className="text-sm text-muted-foreground mt-1">Every record created, updated, or deleted.</p>
          </div>
          <button
            onClick={onClearVersion}
            disabled={!versions.length}
            className="inline-flex items-center gap-1.5 rounded-lg border border-foreground/10 px-3 py-1.5 text-xs font-medium hover:bg-foreground/10 transition disabled:opacity-40"
          >
            <Trash2 className="h-3.5 w-3.5" /> Clear
          </button>
        </div>
        <div className="mt-4 max-h-72 overflow-y-auto pr-1">
          {versions.length === 0 ? (
            <p className="text-sm text-muted-foreground text-center py-8">No record changes yet.</p>
          ) : (
            versions.map((e) => {
              const op = OP_STYLES[e.op] || OP_STYLES.update;
              return (
                <Row key={e.id}>
                  <span className={`text-[10px] font-bold uppercase tracking-wider px-2 py-1 rounded-full shrink-0 ${op.cls}`}>
                    {op.label}
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium truncate">{e.title || e.ref}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {fmtTs(e.ts)} · {e.entity} · {e.label} <span className="font-mono opacity-70">{e.code}</span>
                      {e.changed?.length ? ` · ${e.changed.join(', ')}` : ''}
                    </p>
                  </div>
                </Row>
              );
            })
          )}
        </div>
      </GlassCard>
    </>
  );
}