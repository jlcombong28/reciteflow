import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FileBarChart, Download, ChevronRight, CheckCircle2, XCircle, RotateCw, Calendar, Users, Hash, Radio, Trash2, DatabaseBackup } from 'lucide-react';
import GlassCard from '@/components/GlassCard';
import { useSyncedCollection } from '@/lib/cloudData';
import { exportSessionReportExcel, exportJSONBackup } from '@/lib/export';
import { sessionCardStyle, sessionAccent } from '@/lib/sessionColor';
import { usePermissions } from '@/lib/permissions';

export default function Reports() {
  const [sessions, setSessions] = useSyncedCollection('Session', []);
  const [questions] = useSyncedCollection('Question', []);
  const { canSeeItem } = usePermissions();
  const [selectedId, setSelectedId] = useState(sessions[0]?.id || null);

  const list = [...sessions].filter(canSeeItem).sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || ''));
  const session = list.find((s) => s.id === selectedId) || list[0];
  const records = session?.records || [];

  const qType = (id) => {
    const q = questions.find((x) => x.id === id);
    return q ? (q.type === 'essay' ? 'Essay' : 'MC') : '\u2014';
  };

  const deleteSession = (id) => {
    setSessions(sessions.filter((s) => s.id !== id));
    if (selectedId === id) setSelectedId(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-extrabold text-2xl md:text-3xl tracking-tight">Reports & Analytics</h1>
          <p className="text-muted-foreground mt-1 text-sm">Audit trail with one-click APA-styled Excel export.</p>
        </div>
        <button
          onClick={exportJSONBackup}
          className="inline-flex items-center gap-2 rounded-xl glass px-4 py-2.5 text-sm font-medium hover:bg-foreground/10 transition"
        >
          <DatabaseBackup className="h-4 w-4 text-primary" /> Backup All (JSON)
        </button>
      </div>

      <div className="grid lg:grid-cols-3 gap-5">
        {/* Session list */}
        <GlassCard className="p-4 lg:col-span-1">
          <h2 className="font-display font-bold text-sm text-muted-foreground uppercase tracking-wider mb-3 px-2">Sessions</h2>
          <div className="space-y-1.5 max-h-[600px] overflow-y-auto pr-1">
            {list.length === 0 ? (
              <div className="text-center py-10 text-muted-foreground">
                <FileBarChart className="h-8 w-8 mx-auto mb-3 opacity-40" />
                <p>No sessions recorded yet.</p>
                <Link to="/session-setup" className="text-primary hover:underline text-sm">Start one</Link>
              </div>
            ) : (
              list.map((s) => {
                const accent = sessionAccent(s.color);
                const baseStyle = sessionCardStyle(s.color);
                const selected = session?.id === s.id;
                return (
                  <div
                    key={s.id}
                    className="rounded-xl border px-3 py-3 cursor-pointer transition"
                    style={
                      selected
                        ? { borderColor: accent || 'hsl(var(--primary))', backgroundColor: accent ? sessionCardStyle(s.color).backgroundColor : 'hsl(var(--primary) / 0.1)' }
                        : baseStyle || { borderColor: 'hsl(var(--border))', backgroundColor: 'hsl(var(--muted))' }
                    }
                    onClick={() => setSelectedId(s.id)}
                  >
                    <div className="flex items-center justify-between">
                      <p className="font-medium text-sm truncate" style={accent ? { color: accent } : undefined}>{s.batchName}</p>
                      <span className={`text-[10px] px-2 py-0.5 rounded-full ${s.status === 'completed' ? 'bg-accent2/15 text-accent2' : 'bg-primary/15 text-primary'}`}>
                        {s.status === 'completed' ? 'Done' : 'Active'}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1">{s.trainerName} {s.batchCode && `\u00b7 ${s.batchCode}`}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">{s.records?.length || 0} records</p>
                  </div>
                );
              })
            )}
          </div>
        </GlassCard>

        {/* Detail */}
        <div className="lg:col-span-2 space-y-5">
          {session ? (
            <>
              <GlassCard className="p-5">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-display font-bold text-xl">{session.batchName}</p>
                    <div className="flex flex-wrap gap-4 mt-2 text-xs text-muted-foreground">
                      <span className="flex items-center gap-1"><Radio className="h-3 w-3" /> {session.trainerName}</span>
                      <span className="flex items-center gap-1"><Users className="h-3 w-3" /> {session.participantNames?.length || 0} trainees</span>
                      <span className="flex items-center gap-1"><Hash className="h-3 w-3" /> {session.questionIds?.length || 0} questions</span>
                      <span className="flex items-center gap-1"><Calendar className="h-3 w-3" /> {session.datetime ? new Date(session.datetime).toLocaleString() : '\u2014'}</span>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => exportSessionReportExcel(session, records)}
                      disabled={records.length === 0}
                      className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-accent2 text-primary-foreground font-semibold px-4 py-2.5 hover:opacity-90 disabled:opacity-40 transition text-sm"
                    >
                      <Download className="h-4 w-4" /> Export Excel
                    </button>
                    <button onClick={() => deleteSession(session.id)} className="rounded-xl bg-destructive/10 border border-destructive/30 text-destructive p-2.5 hover:bg-destructive/20 transition">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>
              </GlassCard>

              <GlassCard className="p-0 overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead>
                      <tr className="border-b border-foreground/10 bg-foreground/5">
                        {['#', 'Participant', 'Question', 'Type', 'Status', 'Passes', 'Score', 'Time'].map((h) => (
                          <th key={h} className="text-left font-semibold text-muted-foreground px-4 py-3 whitespace-nowrap">{h}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {records.length === 0 ? (
                        <tr>
                          <td colSpan={8} className="text-center py-10 text-muted-foreground">No attempts recorded for this session.</td>
                        </tr>
                      ) : (
                        records.map((r, i) => (
                          <tr key={r.id || i} className="border-b border-foreground/5 hover:bg-foreground/5 transition">
                            <td className="px-4 py-3 text-muted-foreground">{i + 1}</td>
                            <td className="px-4 py-3 font-medium">{r.participantName}</td>
                            <td className="px-4 py-3 text-muted-foreground max-w-xs truncate" title={r.questionText}>{r.questionText}</td>
                            <td className="px-4 py-3 text-muted-foreground">{r.questionType === 'mc' ? 'MC' : r.questionType === 'essay' ? 'Essay' : '\u2014'}</td>
                            <td className="px-4 py-3">
                              <StatusBadge status={r.attemptStatus} />
                            </td>
                            <td className="px-4 py-3 text-center text-yellow-300">{r.passCount || 0}</td>
                            <td className="px-4 py-3 text-center font-semibold text-accent2">{r.score}</td>
                            <td className="px-4 py-3 text-muted-foreground font-mono text-xs">{r.timestamp}</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </GlassCard>

              {records.length > 0 && (
                <GlassCard className="p-5">
                  <h3 className="font-display font-bold mb-3">Summary</h3>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <SummaryCard label="Total Attempts" value={records.length} tint="text-primary" />
                    <SummaryCard label="Correct" value={records.filter((r) => r.attemptStatus === 'correct').length} tint="text-accent2" />
                    <SummaryCard label="Wrong" value={records.filter((r) => r.attemptStatus === 'wrong').length} tint="text-destructive" />
                    <SummaryCard label="Passed" value={records.filter((r) => r.attemptStatus === 'passed').length} tint="text-yellow-300" />
                  </div>
                </GlassCard>
              )}
            </>
          ) : (
            <GlassCard className="p-12 text-center text-muted-foreground">Select a session to view its report.</GlassCard>
          )}
        </div>
      </div>
    </div>
  );
}

function StatusBadge({ status }) {
  const map = {
    correct: { icon: CheckCircle2, label: 'Correct', cls: 'bg-accent2/15 text-accent2' },
    wrong: { icon: XCircle, label: 'Wrong', cls: 'bg-destructive/15 text-destructive' },
    passed: { icon: RotateCw, label: 'Passed', cls: 'bg-yellow-400/15 text-yellow-300' },
  };
  const m = map[status] || map.wrong;
  return (
    <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium ${m.cls}`}>
      <m.icon className="h-3 w-3" /> {m.label}
    </span>
  );
}

function SummaryCard({ label, value, tint }) {
  return (
    <div className="rounded-xl bg-foreground/5 border border-foreground/10 p-4">
      <p className={`font-display font-bold text-2xl ${tint}`}>{value}</p>
      <p className="text-xs text-muted-foreground mt-1">{label}</p>
    </div>
  );
}