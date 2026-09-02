import { useState, useMemo } from 'react';
import { FileBarChart, Download, Search } from 'lucide-react';
import GlassCard from '@/components/GlassCard';

export default function TestReports({ tests, attempts }) {
  const [testFilter, setTestFilter] = useState('all');
  const [emailFilter, setEmailFilter] = useState('');
  const [dateFilter, setDateFilter] = useState('');
  const [minScore, setMinScore] = useState('');

  const submitted = useMemo(() => attempts
    .filter((a) => a.status === 'submitted')
    .filter((a) => testFilter === 'all' || a.testId === testFilter)
    .filter((a) => !emailFilter || (a.email || '').toLowerCase().includes(emailFilter.toLowerCase()))
    .filter((a) => !dateFilter || (a.submittedAt || '').slice(0, 10) === dateFilter)
    .filter((a) => { if (!minScore) return true; const pct = a.total ? (a.score / a.total) * 100 : 0; return pct >= Number(minScore); })
    .sort((a, b) => (b.submittedAt || '').localeCompare(a.submittedAt || ''))
  , [attempts, testFilter, emailFilter, dateFilter, minScore]);

  const exportCsv = () => {
    const rows = [['Name', 'Email', 'Test', 'Score', 'Total', 'Pct', 'Pass', 'Submitted']];
    submitted.forEach((a) => {
      const test = tests.find((t) => t.id === a.testId);
      rows.push([`${a.lastName}, ${a.firstName}`, a.email, test?.title || '', a.score, a.total, a.total ? Math.round((a.score / a.total) * 100) : 0, a.passed ? 'Yes' : 'No', a.submittedAt]);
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
        <div className="flex items-center gap-2"><FileBarChart className="h-5 w-5 text-primary" /><h2 className="font-display font-bold text-lg">Reports</h2><span className="text-sm text-muted-foreground">({submitted.length})</span></div>
        <button onClick={exportCsv} className="inline-flex items-center gap-2 rounded-xl glass px-4 py-2.5 text-sm font-medium hover:bg-foreground/10 transition"><Download className="h-4 w-4 text-accent2" /> Export CSV</button>
      </div>

      <GlassCard className="p-4">
        <div className="flex flex-wrap items-center gap-2">
          <select value={testFilter} onChange={(e) => setTestFilter(e.target.value)} className="glass-input rounded-lg px-3 py-2 text-sm">
            <option value="all">All tests</option>
            {tests.map((t) => <option key={t.id} value={t.id}>{t.title}</option>)}
          </select>
          <div className="flex items-center gap-1.5 flex-1 min-w-[160px]"><Search className="h-4 w-4 text-muted-foreground" /><input value={emailFilter} onChange={(e) => setEmailFilter(e.target.value)} placeholder="Search email…" className="glass-input flex-1 px-3 py-2 text-sm" /></div>
          <input type="date" value={dateFilter} onChange={(e) => setDateFilter(e.target.value)} className="glass-input rounded-lg px-3 py-2 text-sm" />
          <input type="number" min={0} max={100} value={minScore} onChange={(e) => setMinScore(e.target.value)} placeholder="Min %" className="glass-input rounded-lg px-3 py-2 text-sm w-24" />
        </div>
      </GlassCard>

      <GlassCard className="p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-foreground/5 text-muted-foreground text-xs uppercase tracking-wider">
              <tr><th className="text-left px-4 py-3">Examinee</th><th className="text-left px-4 py-3">Test</th><th className="text-left px-4 py-3">Score</th><th className="text-left px-4 py-3">Result</th><th className="text-left px-4 py-3">Submitted</th></tr>
            </thead>
            <tbody>
              {submitted.map((a) => {
                const test = tests.find((t) => t.id === a.testId);
                const pct = a.total ? Math.round((a.score / a.total) * 100) : 0;
                return (
                  <tr key={a.id} className="border-t border-foreground/10">
                    <td className="px-4 py-3"><p className="font-medium">{a.lastName}, {a.firstName}</p><p className="text-xs text-muted-foreground">{a.email}</p></td>
                    <td className="px-4 py-3">{test?.title || '—'}</td>
                    <td className="px-4 py-3 font-semibold">{a.score}/{a.total} <span className="text-muted-foreground font-normal">({pct}%)</span></td>
                    <td className="px-4 py-3"><span className={`text-xs font-semibold px-2 py-1 rounded-full ${a.passed ? 'bg-accent2/15 text-accent2' : 'bg-destructive/15 text-destructive'}`}>{a.passed ? 'Passed' : 'Failed'}</span></td>
                    <td className="px-4 py-3 text-muted-foreground text-xs">{a.submittedAt ? new Date(a.submittedAt).toLocaleString() : '—'}</td>
                  </tr>
                );
              })}
              {submitted.length === 0 && (<tr><td colSpan={5} className="text-center text-muted-foreground py-10">No results match your filters.</td></tr>)}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </div>
  );
}