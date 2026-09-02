import { Users, TrendingUp, Trophy, Target } from 'lucide-react';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import GlassCard from '@/components/GlassCard';

function short(s, n = 12) {
  return s && s.length > n ? s.slice(0, n - 1) + '…' : (s || '');
}

export default function PerformanceSummary({ summary }) {
  const totalAttempts = summary.reduce((s, r) => s + r.n, 0);
  const totalPassed = summary.reduce((s, r) => s + r.passed, 0);
  const overallPass = totalAttempts ? (totalPassed / totalAttempts) * 100 : 0;
  const overallAvg = totalAttempts ? summary.reduce((s, r) => s + r.avg * r.n, 0) / totalAttempts : 0;

  const chartData = summary.map((r) => ({
    name: short(r.title, 12),
    avg: Math.round(r.avg),
    pass: Math.round(r.passRate),
    title: r.title,
    n: r.n,
  }));

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Kpi icon={Users} label="Attempts" value={totalAttempts} tone="primary" />
        <Kpi icon={TrendingUp} label="Avg Score" value={`${Math.round(overallAvg)}%`} tone="accent2" />
        <Kpi icon={Trophy} label="Pass Rate" value={`${Math.round(overallPass)}%`} tone="accent2" />
        <Kpi icon={Target} label="Test Sessions" value={summary.length} tone="primary" />
      </div>

      <div className="grid lg:grid-cols-2 gap-4">
        <GlassCard className="p-5">
          <h3 className="font-display font-bold text-sm mb-4">Average Score by Test</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-20} textAnchor="end" height={50} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip cursor={{ fill: 'rgba(120,120,120,0.1)' }} formatter={(v) => [`${v}%`, 'Avg Score']} />
                <Bar dataKey="avg" radius={[6, 6, 0, 0]} fill="hsl(var(--primary))" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
        <GlassCard className="p-5">
          <h3 className="font-display font-bold text-sm mb-4">Pass Rate by Test</h3>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={chartData} margin={{ top: 4, right: 8, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} interval={0} angle={-20} textAnchor="end" height={50} />
                <YAxis domain={[0, 100]} tick={{ fontSize: 11 }} />
                <Tooltip cursor={{ fill: 'rgba(120,120,120,0.1)' }} formatter={(v) => [`${v}%`, 'Pass Rate']} />
                <Bar dataKey="pass" radius={[6, 6, 0, 0]} fill="hsl(var(--accent2))" />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </GlassCard>
      </div>

      <GlassCard className="p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-foreground/5 text-muted-foreground text-xs uppercase tracking-wider">
              <tr>
                <th className="text-left px-4 py-3">Test</th>
                <th className="text-left px-4 py-3">Batch</th>
                <th className="text-left px-4 py-3">Attempts</th>
                <th className="text-left px-4 py-3">Avg Score</th>
                <th className="text-left px-4 py-3">Pass Rate</th>
              </tr>
            </thead>
            <tbody>
              {summary.map((r) => (
                <tr key={r.id} className="border-t border-foreground/10">
                  <td className="px-4 py-3 font-medium">{r.title}</td>
                  <td className="px-4 py-3 text-muted-foreground">{r.batchName || '—'}</td>
                  <td className="px-4 py-3">{r.n}</td>
                  <td className="px-4 py-3 font-semibold">{Math.round(r.avg)}%</td>
                  <td className="px-4 py-3">
                    <span className={r.passRate >= r.passMark ? 'text-accent2 font-semibold' : 'text-destructive font-semibold'}>{Math.round(r.passRate)}%</span>
                    <span className="text-xs text-muted-foreground"> / {r.passMark}%</span>
                  </td>
                </tr>
              ))}
              {summary.length === 0 && <tr><td colSpan={5} className="text-center text-muted-foreground py-10">No submitted attempts match your filters.</td></tr>}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </div>
  );
}

function Kpi({ icon: Icon, label, value, tone }) {
  const color = tone === 'accent2' ? 'text-accent2' : 'text-primary';
  return (
    <GlassCard className="p-4 flex items-center gap-3">
      <div className={`h-10 w-10 rounded-xl bg-foreground/5 flex items-center justify-center ${color}`}><Icon className="h-5 w-5" /></div>
      <div><p className="text-xs text-muted-foreground">{label}</p><p className="font-display font-bold text-xl">{value}</p></div>
    </GlassCard>
  );
}