import { useState } from 'react';
import { Radio, Clock, Loader2, CheckCircle2 } from 'lucide-react';
import GlassCard from '@/components/GlassCard';

export default function LiveAttempts({ tests, attempts }) {
  const [testFilter, setTestFilter] = useState('all');
  const filtered = attempts
    .filter((a) => testFilter === 'all' || a.testId === testFilter)
    .sort((a, b) => (b.startedAt || '').localeCompare(a.startedAt || ''));
  const inProgress = filtered.filter((a) => a.status === 'in-progress');

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2">
          <Radio className="h-5 w-5 text-accent2 animate-pulse" />
          <h2 className="font-display font-bold text-lg">Live Attempts</h2>
          <span className="rounded-full bg-accent2/15 text-accent2 text-xs font-semibold px-2.5 py-1">{inProgress.length} active</span>
        </div>
        <select value={testFilter} onChange={(e) => setTestFilter(e.target.value)} className="glass-input rounded-lg px-3 py-2 text-sm">
          <option value="all">All tests</option>
          {tests.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
        </select>
      </div>

      <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-3">
        {filtered.map((a) => {
          const test = tests.find((t) => t.id === a.testId);
          const pct = a.total ? Math.round((a.score / a.total) * 100) : 0;
          const live = a.status === 'in-progress';
          return (
            <GlassCard key={a.id} className={`p-4 ${live ? 'glow-primary' : ''}`}>
              <div className="flex items-center justify-between">
                <span className={`text-[10px] font-semibold px-2 py-1 rounded-full ${live ? 'bg-primary/15 text-primary' : 'bg-accent2/15 text-accent2'}`}>{live ? 'In progress' : 'Submitted'}</span>
                {live ? <Loader2 className="h-3.5 w-3.5 animate-spin text-primary" /> : <CheckCircle2 className="h-4 w-4 text-accent2" />}
              </div>
              <p className="font-display font-bold mt-2">{a.lastName}, {a.firstName}</p>
              <p className="text-xs text-muted-foreground truncate">{a.email}</p>
              <p className="text-xs text-muted-foreground mt-1">{test?.title || '—'}</p>
              {!live && <p className="text-sm font-semibold mt-2 text-accent2">{pct}% {a.passed ? '· Passed' : '· Failed'}</p>}
              <p className="text-[11px] text-muted-foreground mt-1 flex items-center gap-1"><Clock className="h-3 w-3" /> {new Date(a.startedAt).toLocaleString()}</p>
            </GlassCard>
          );
        })}
        {filtered.length === 0 && (
          <GlassCard className="p-10 text-center text-muted-foreground md:col-span-3">
            <Radio className="h-8 w-8 mx-auto mb-3 opacity-40" />
            No attempts yet. Share a test link to get started.
          </GlassCard>
        )}
      </div>
    </div>
  );
}