import { useState } from 'react';
import { Radio, Clock, Loader2, CheckCircle2, XCircle, Trash2 } from 'lucide-react';
import GlassCard from '@/components/GlassCard';

export default function LiveAttempts({ tests, attempts, onDelete }) {
  const [testFilter, setTestFilter] = useState('all');
  const filtered = attempts
    .filter((a) => testFilter === 'all' || a.testId === testFilter)
    .sort((a, b) => (b.startedAt || '').localeCompare(a.startedAt || ''));
  const inProgress = filtered.filter((a) => a.status === 'in-progress' || a.status === 'in_progress');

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

      <GlassCard className="p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-foreground/5 text-muted-foreground text-xs uppercase tracking-wider">
              <tr>
                <th className="text-left px-4 py-3">Status</th>
                <th className="text-left px-4 py-3">Examinee</th>
                <th className="text-left px-4 py-3">Test</th>
                <th className="text-left px-4 py-3">Score</th>
                <th className="text-left px-4 py-3">Started</th>
                <th className="px-4 py-3"></th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a) => {
                const test = tests.find((t) => t.id === a.testId);
                const pct = a.total ? Math.round((a.score / a.total) * 100) : 0;
                const live = a.status === 'in-progress';
                return (
                  <tr key={a.id} className="border-t border-foreground/10 hover:bg-foreground/5 transition">
                    <td className="px-4 py-3">
                      {live ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary"><Loader2 className="h-4 w-4 animate-spin" /> In progress</span>
                      ) : a.passed ? (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-accent2"><CheckCircle2 className="h-4 w-4" /> Passed</span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-destructive"><XCircle className="h-4 w-4" /> Failed</span>
                      )}
                    </td>
                    <td className="px-4 py-3"><p className="font-medium">{a.lastName}, {a.firstName}</p><p className="text-xs text-muted-foreground">{a.email}</p></td>
                    <td className="px-4 py-3">{test?.title || '—'}</td>
                    <td className="px-4 py-3 font-semibold">{live ? '—' : `${a.score}/${a.total} (${pct}%)`}</td>
                    <td className="px-4 py-3 text-muted-foreground text-xs"><div className="flex items-center gap-1"><Clock className="h-3 w-3" /> {new Date(a.startedAt).toLocaleString()}</div></td>
                    <td className="px-4 py-3 text-right">
                      <button onClick={() => onDelete(a)} title="Delete attempt" className="rounded-lg p-1.5 hover:bg-destructive/15 text-muted-foreground hover:text-destructive transition"><Trash2 className="h-4 w-4" /></button>
                    </td>
                  </tr>
                );
              })}
              {filtered.length === 0 && (
                <tr><td colSpan={6} className="text-center text-muted-foreground py-10"><div className="flex flex-col items-center"><Radio className="h-8 w-8 mb-3 opacity-40" />No attempts yet. Share a test link to get started.</div></td></tr>
              )}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </div>
  );
}