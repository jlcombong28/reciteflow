import { Link } from 'react-router-dom';
import { Users, Library, Radio, FileBarChart, Settings2, Plus, ArrowRight, Clock, Layers } from 'lucide-react';
import GlassCard from '@/components/GlassCard';
import { useSyncedCollection } from '@/lib/cloudData';
import { sessionCardStyle, sessionAccent } from '@/lib/sessionColor';

export default function Dashboard() {
  const [trainers] = useSyncedCollection('Trainer', []);
  const [questions] = useSyncedCollection('Question', []);
  const [sets] = useSyncedCollection('QuestionSet', []);
  const [sessions] = useSyncedCollection('Session', []);

  const stats = [
    { label: 'Trainers', value: trainers.length, icon: Users, to: '/trainers', tint: 'text-primary' },
    { label: 'Questions', value: questions.length, icon: Library, to: '/question-bank', tint: 'text-accent2' },
    { label: 'Question Sets', value: sets.length, icon: Layers, to: '/question-bank', tint: 'text-primary' },
    { label: 'Sessions', value: sessions.length, icon: FileBarChart, to: '/reports', tint: 'text-accent2' },
  ];

  const recent = [...sessions].sort((a, b) => (b.createdAt || '').localeCompare(a.createdAt || '')).slice(0, 4);

  return (
    <div className="space-y-8">
      <section className="relative overflow-hidden glass-strong rounded-3xl p-7 md:p-10">
        <div className="absolute -top-10 -right-10 h-48 w-48 rounded-full bg-primary/20 blur-3xl" />
        <div className="absolute -bottom-10 left-1/3 h-40 w-40 rounded-full bg-accent2/15 blur-3xl" />
        <div className="relative">
          <p className="text-xs uppercase tracking-[0.3em] text-primary font-semibold">Live Recitation & Oral Drill Hub</p>
          <h1 className="font-display font-extrabold text-3xl md:text-5xl tracking-tight mt-3 leading-tight">
            Turn every drill into a <span className="text-gradient">high-energy moment.</span>
          </h1>
          <p className="text-muted-foreground mt-3 max-w-xl">
            Spin the roulette, reveal the board, and grade hands-free with hotkeys. Built for facilitators who run the room.
          </p>
          <div className="flex flex-wrap gap-3 mt-6">
            <Link
              to="/session-setup"
              className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-accent2 text-primary-foreground font-semibold px-5 py-3 hover:opacity-90 transition shadow-lg glow-primary"
            >
              <Plus className="h-4 w-4" /> Start New Session
            </Link>
            <Link
              to="/question-bank"
              className="inline-flex items-center gap-2 rounded-xl glass px-5 py-3 font-medium hover:bg-foreground/10 transition"
            >
              <Library className="h-4 w-4" /> Browse Question Bank
            </Link>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {stats.map((s) => (
          <Link key={s.label} to={s.to}>
            <GlassCard className="p-5 h-full hover:bg-foreground/10 transition group">
              <div className="flex items-center justify-between">
                <s.icon className={`h-5 w-5 ${s.tint}`} />
                <ArrowRight className="h-4 w-4 text-muted-foreground opacity-0 group-hover:opacity-100 transition" />
              </div>
              <p className="font-display font-bold text-3xl mt-3">{s.value}</p>
              <p className="text-sm text-muted-foreground">{s.label}</p>
            </GlassCard>
          </Link>
        ))}
      </section>

      <section className="grid lg:grid-cols-3 gap-5">
        <GlassCard className="p-6 lg:col-span-2">
          <div className="flex items-center justify-between mb-4">
            <h2 className="font-display font-bold text-lg flex items-center gap-2">
              <Clock className="h-4.5 w-4.5 text-primary" /> Recent Sessions
            </h2>
            <Link to="/reports" className="text-sm text-primary hover:underline">View all</Link>
          </div>
          {recent.length === 0 ? (
            <div className="text-center py-10 text-muted-foreground">
              <Radio className="h-8 w-8 mx-auto mb-3 opacity-40" />
              <p>No sessions yet. Set one up to get rolling.</p>
            </div>
          ) : (
            <div className="space-y-2">
              {recent.map((s) => {
                const accent = sessionAccent(s.color);
                return (
                  <Link
                    key={s.id}
                    to={`/live/${s.id}`}
                    className="flex items-center justify-between rounded-xl border hover:bg-foreground/10 transition px-4 py-3"
                    style={sessionCardStyle(s.color) || { backgroundColor: 'rgba(0,0,0,0.03)', borderColor: 'rgba(0,0,0,0.08)' }}
                  >
                    <div>
                      <p className="font-medium" style={accent ? { color: accent } : undefined}>{s.batchName || 'Untitled Batch'} {s.batchCode && <span className="text-muted-foreground text-sm">({s.batchCode})</span>}</p>
                      <p className="text-xs text-muted-foreground">{s.trainerName} \u00b7 {s.participantNames?.length || 0} trainees \u00b7 {s.questionIds?.length || 0} questions</p>
                    </div>
                    <span className={`text-xs px-2.5 py-1 rounded-full ${s.status === 'completed' ? 'bg-accent2/15 text-accent2' : 'bg-primary/15 text-primary'}`}>
                      {s.status === 'completed' ? 'Completed' : 'Ready'}
                    </span>
                  </Link>
                );
              })}
            </div>
          )}
        </GlassCard>

        <GlassCard className="p-6">
          <h2 className="font-display font-bold text-lg flex items-center gap-2 mb-4">
            <Settings2 className="h-4.5 w-4.5 text-accent2" /> Quick Actions
          </h2>
          <div className="space-y-2">
            <Link to="/session-setup" className="flex items-center gap-3 rounded-xl bg-foreground/5 hover:bg-foreground/10 transition px-4 py-3 text-sm">
              <Plus className="h-4 w-4 text-primary" /> New Session
            </Link>
            <Link to="/question-bank" className="flex items-center gap-3 rounded-xl bg-foreground/5 hover:bg-foreground/10 transition px-4 py-3 text-sm">
              <Library className="h-4 w-4 text-accent2" /> Add Question
            </Link>
            <Link to="/trainers" className="flex items-center gap-3 rounded-xl bg-foreground/5 hover:bg-foreground/10 transition px-4 py-3 text-sm">
              <Users className="h-4 w-4 text-primary" /> Manage Trainers
            </Link>
            <Link to="/reports" className="flex items-center gap-3 rounded-xl bg-foreground/5 hover:bg-foreground/10 transition px-4 py-3 text-sm">
              <FileBarChart className="h-4 w-4 text-accent2" /> Export Reports
            </Link>
          </div>
        </GlassCard>
      </section>
    </div>
  );
}