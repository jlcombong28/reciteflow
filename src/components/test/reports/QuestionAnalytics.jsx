import { ScatterChart, Scatter, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, ReferenceLine } from 'recharts';
import GlassCard from '@/components/GlassCard';

const toneClass = {
  easy: 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
  moderate: 'bg-accent2/15 text-accent2',
  difficult: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  verydifficult: 'bg-destructive/15 text-destructive',
  excellent: 'bg-accent2/15 text-accent2',
  good: 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
  fair: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  poor: 'bg-orange-500/15 text-orange-600 dark:text-orange-400',
  verypoor: 'bg-destructive/15 text-destructive',
  negative: 'bg-destructive/15 text-destructive',
  na: 'bg-foreground/10 text-muted-foreground',
};

export default function QuestionAnalytics({ stats }) {
  const scatterData = stats.map((s) => ({ x: s.p, y: s.d ?? 0, text: s.text, group: s.group, n: s.n, p: s.p, d: s.d }));

  return (
    <div className="space-y-4">
      <GlassCard className="p-5">
        <div className="flex items-center justify-between mb-1">
          <h3 className="font-display font-bold text-sm">Difficulty vs Discrimination</h3>
          <p className="text-xs text-muted-foreground">X = Difficulty (p) · Y = Discrimination (B-index)</p>
        </div>
        <div className="h-72">
          <ResponsiveContainer width="100%" height="100%">
            <ScatterChart margin={{ top: 8, right: 12, bottom: 8, left: -4 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" />
              <XAxis type="number" dataKey="x" domain={[0, 1]} tick={{ fontSize: 11 }} tickFormatter={(v) => v.toFixed(1)} label={{ value: 'Difficulty (p)', position: 'insideBottom', offset: -2, fontSize: 11 }} />
              <YAxis type="number" dataKey="y" domain={[-1, 1]} tick={{ fontSize: 11 }} label={{ value: 'B-index', angle: -90, position: 'insideLeft', fontSize: 11 }} />
              <ReferenceLine y={0} stroke="hsl(var(--muted-foreground))" strokeDasharray="4 4" />
              <ReferenceLine x={0.5} stroke="hsl(var(--muted-foreground))" strokeDasharray="4 4" />
              <Tooltip cursor={{ strokeDasharray: '3 3' }} content={<QTooltip />} />
              <Scatter data={scatterData} fill="hsl(var(--primary))" />
            </ScatterChart>
          </ResponsiveContainer>
        </div>
      </GlassCard>

      <GlassCard className="p-0 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-foreground/5 text-muted-foreground text-xs uppercase tracking-wider">
              <tr>
                <th className="text-left px-4 py-3">#</th>
                <th className="text-left px-4 py-3">Question</th>
                <th className="text-left px-4 py-3">Group</th>
                <th className="text-left px-4 py-3">N</th>
                <th className="text-left px-4 py-3">p (Diff.)</th>
                <th className="text-left px-4 py-3">Difficulty</th>
                <th className="text-left px-4 py-3">B-index</th>
                <th className="text-left px-4 py-3">Discrimination</th>
                <th className="text-left px-4 py-3">Responses</th>
              </tr>
            </thead>
            <tbody>
              {stats.map((s, i) => (
                <tr key={s.questionId} className="border-t border-foreground/10 align-top">
                  <td className="px-4 py-3 text-muted-foreground">{i + 1}</td>
                  <td className="px-4 py-3 max-w-sm">
                    <p className="font-medium leading-snug">{s.text.length > 80 ? s.text.slice(0, 79) + '…' : s.text}</p>
                    {s.isSurvey && <span className="inline-block mt-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-foreground/10 text-muted-foreground">Survey · ungraded</span>}
                  </td>
                  <td className="px-4 py-3 text-muted-foreground text-xs">{s.group || '—'}</td>
                  <td className="px-4 py-3">{s.n}</td>
                  <td className="px-4 py-3 font-semibold">{s.p === null ? '—' : s.p.toFixed(2)}</td>
                  <td className="px-4 py-3"><span className={`text-xs font-semibold px-2 py-1 rounded-full ${toneClass[s.pLabel.tone]}`}>{s.pLabel.label}</span></td>
                  <td className="px-4 py-3 font-semibold">{s.d === null ? '—' : s.d.toFixed(2)}</td>
                  <td className="px-4 py-3"><span className={`text-xs font-semibold px-2 py-1 rounded-full ${toneClass[s.dLabel.tone]}`}>{s.dLabel.label}</span></td>
                  <td className="px-4 py-3">{s.distribution ? <Distribution dist={s.distribution} total={s.n} /> : <span className="text-muted-foreground">—</span>}</td>
                </tr>
              ))}
              {stats.length === 0 && <tr><td colSpan={9} className="text-center text-muted-foreground py-10">No question data for these filters.</td></tr>}
            </tbody>
          </table>
        </div>
      </GlassCard>
    </div>
  );
}

function Distribution({ dist, total }) {
  if (!dist || !dist.length) return <span className="text-muted-foreground">—</span>;
  const max = Math.max(1, ...dist.map((d) => d.count));
  return (
    <div className="space-y-1 min-w-[140px]">
      {dist.map((d) => (
        <div key={d.value} className="flex items-center gap-1.5">
          <span className="text-[10px] text-muted-foreground w-16 shrink-0 truncate" title={d.label}>{d.label}</span>
          <div className="flex-1 h-2.5 rounded-full bg-foreground/10 overflow-hidden">
            <div className="h-full bg-gradient-to-r from-primary to-accent2" style={{ width: `${(d.count / max) * 100}%` }} />
          </div>
          <span className="text-[10px] text-muted-foreground w-5 text-right">{d.count}</span>
        </div>
      ))}
    </div>
  );
}

function QTooltip({ active, payload }) {
  if (!active || !payload || !payload.length) return null;
  const p = payload[0].payload;
  return (
    <div className="glass-strong rounded-xl p-3 text-xs max-w-xs">
      <p className="font-medium leading-snug mb-1">{p.text}</p>
      <p className="text-muted-foreground">Group: {p.group || '—'} · N={p.n}</p>
      <p>p = {p.p.toFixed(2)} · B = {p.d === null ? '—' : p.d.toFixed(2)}</p>
    </div>
  );
}