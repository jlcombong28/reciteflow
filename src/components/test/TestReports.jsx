import { useState, useMemo } from 'react';
import { FileBarChart, Download, Calendar, ListFilter, BarChart3 } from 'lucide-react';
import GlassCard from '@/components/GlassCard';
import PerformanceSummary from '@/components/test/reports/PerformanceSummary';
import QuestionAnalytics from '@/components/test/reports/QuestionAnalytics';
import { computeQuestionStats, computePerformanceSummary } from '@/components/test/reports/analytics';

export default function TestReports({ tests, attempts, questions }) {
  const [batchFilter, setBatchFilter] = useState('all');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [view, setView] = useState('summary');

  const batches = useMemo(() => Array.from(new Set(tests.map((t) => t.batchName || '').filter(Boolean))).sort(), [tests]);
  const hasUnassigned = tests.some((t) => !t.batchName);

  const filtered = useMemo(() => attempts
    .filter((a) => a.status === 'submitted' || a.status === 'completed')
    .filter((a) => {
      if (batchFilter === 'all') return true;
      const t = tests.find((x) => x.id === a.testId);
      const bn = t?.batchName || '';
      if (batchFilter === '__none__') return !bn;
      return bn === batchFilter;
    })
    .filter((a) => {
      const d = (a.submittedAt || '').slice(0, 10);
      if (from && d < from) return false;
      if (to && d > to) return false;
      return true;
    })
    .sort((a, b) => (b.submittedAt || '').localeCompare(a.submittedAt || ''))
  , [attempts, tests, batchFilter, from, to]);

  const summary = useMemo(() => computePerformanceSummary(filtered, tests), [filtered, tests]);
  const questionStats = useMemo(() => computeQuestionStats(filtered, questions || []), [filtered, questions]);

  const exportCsv = () => {
    const rows = [['Name', 'Email', 'Test', 'Batch', 'Score', 'Total', 'Pct', 'Pass', 'Submitted']];
    filtered.forEach((a) => {
      const t = tests.find((x) => x.id === a.testId);
      rows.push([`${a.lastName}, ${a.firstName}`, a.email, t?.title || '', t?.batchName || '', a.score, a.total, a.total ? Math.round((a.score / a.total) * 100) : 0, a.passed ? 'Yes' : 'No', a.submittedAt]);
    });
    const csv = rows.map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url; a.download = `test-results-${Date.now()}.csv`; a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-3 flex-wrap">
        <div className="flex items-center gap-2"><FileBarChart className="h-5 w-5 text-primary" /><h2 className="font-display font-bold text-lg">Reports</h2><span className="text-sm text-muted-foreground">({filtered.length} attempts)</span></div>
        <button onClick={exportCsv} className="inline-flex items-center gap-2 rounded-xl glass px-4 py-2.5 text-sm font-medium hover:bg-foreground/10 transition"><Download className="h-4 w-4 text-accent2" /> Export CSV</button>
      </div>

      <GlassCard className="p-4">
        <div className="flex flex-wrap items-center gap-4">
          <div className="flex items-center gap-2">
            <ListFilter className="h-4 w-4 text-muted-foreground" />
            <select value={batchFilter} onChange={(e) => setBatchFilter(e.target.value)} className="glass-input rounded-lg px-3 py-2 text-sm">
              <option value="all">All batches</option>
              {batches.map((b) => <option key={b} value={b}>{b}</option>)}
              {hasUnassigned && <option value="__none__">Unassigned</option>}
            </select>
          </div>
          <div className="flex items-center gap-2">
            <Calendar className="h-4 w-4 text-muted-foreground" />
            <input type="date" value={from} onChange={(e) => setFrom(e.target.value)} className="glass-input rounded-lg px-3 py-2 text-sm" />
            <span className="text-muted-foreground text-sm">to</span>
            <input type="date" value={to} onChange={(e) => setTo(e.target.value)} className="glass-input rounded-lg px-3 py-2 text-sm" />
            {(from || to) && <button onClick={() => { setFrom(''); setTo(''); }} className="text-xs text-muted-foreground hover:text-foreground transition">Clear</button>}
          </div>
        </div>
      </GlassCard>

      <div className="flex gap-1 glass rounded-xl p-1 w-fit">
        <button onClick={() => setView('summary')} className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${view === 'summary' ? 'bg-foreground/10 text-foreground' : 'text-muted-foreground hover:bg-foreground/5'}`}><BarChart3 className="h-4 w-4" /> Performance</button>
        <button onClick={() => setView('questions')} className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${view === 'questions' ? 'bg-foreground/10 text-foreground' : 'text-muted-foreground hover:bg-foreground/5'}`}><ListFilter className="h-4 w-4" /> Question Analysis</button>
      </div>

      {view === 'summary' && <PerformanceSummary summary={summary} />}
      {view === 'questions' && <QuestionAnalytics stats={questionStats} />}
    </div>
  );
}