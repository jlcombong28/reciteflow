import { useState } from 'react';
import { ClipboardCheck, Plus, ListChecks, Radio, FileBarChart } from 'lucide-react';
import GlassCard from '@/components/GlassCard';
import { useSyncedCollection } from '@/lib/cloudData';
import { useToast } from '@/components/ui/use-toast';
import { uid } from '@/lib/seed';
import TestCard from '@/components/test/TestCard';
import TestEditor from '@/components/test/TestEditor';
import LiveAttempts from '@/components/test/LiveAttempts';
import TestReports from '@/components/test/TestReports';

export default function TestSimulator() {
  const [tests, setTests] = useSyncedCollection('Test', []);
  const [attempts, setAttempts] = useSyncedCollection('TestAttempt', []);
  const [questions] = useSyncedCollection('Question', []);
  const [sets] = useSyncedCollection('QuestionSet', []);
  const [trainers] = useSyncedCollection('Trainer', []);
  const [tab, setTab] = useState('tests');
  const [editing, setEditing] = useState(null);
  const { toast } = useToast();

  const saveTest = (data) => {
    const exists = tests.some((t) => t.id === data.id);
    setTests(exists ? tests.map((t) => (t.id === data.id ? data : t)) : [...tests, data]);
    setEditing(null);
    toast({ title: exists ? 'Test updated' : 'Test created', description: 'Share the link to invite examinees.' });
  };

  const copyTest = (t) => {
    const dup = { ...t, id: uid(), title: `${t.title} (Copy)`, createdAt: new Date().toISOString() };
    setTests([...tests, dup]);
    toast({ title: 'Test duplicated', description: `"${dup.title}" ready to edit.` });
  };

  const deleteTest = (t) => setTests(tests.filter((x) => x.id !== t.id));
  const deleteAttempt = (a) => setAttempts(attempts.filter((x) => x.id !== a.id));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-extrabold text-2xl md:text-3xl tracking-tight">Test Simulator</h1>
          <p className="text-muted-foreground mt-1 text-sm">Build shareable, no-signup quizzes and track results live.</p>
        </div>
        <button onClick={() => setEditing({})} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-accent2 text-primary-foreground font-semibold px-4 py-2.5 hover:opacity-90 transition">
          <Plus className="h-4 w-4" /> New Test
        </button>
      </div>

      <div className="flex gap-1 glass rounded-xl p-1 w-fit">
        <TabBtn active={tab === 'tests'} onClick={() => setTab('tests')} icon={ListChecks} label={`Tests (${tests.length})`} />
        <TabBtn active={tab === 'live'} onClick={() => setTab('live')} icon={Radio} label="Live" />
        <TabBtn active={tab === 'reports'} onClick={() => setTab('reports')} icon={FileBarChart} label="Reports" />
      </div>

      {tab === 'tests' && (
        tests.length === 0 ? (
          <GlassCard className="p-12 text-center text-muted-foreground">
            <ClipboardCheck className="h-10 w-10 mx-auto mb-4 opacity-40" />
            <p>No tests yet.</p>
            <button onClick={() => setEditing({})} className="mt-4 inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-accent2 text-primary-foreground font-semibold px-4 py-2.5 hover:opacity-90 transition"><Plus className="h-4 w-4" /> Create your first test</button>
          </GlassCard>
        ) : (
          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
            {tests.map((t) => (
              <TestCard key={t.id} test={t} attempts={attempts} onEdit={() => setEditing(t)} onCopy={() => copyTest(t)} onDelete={() => deleteTest(t)} />
            ))}
          </div>
        )
      )}

      {tab === 'live' && <LiveAttempts tests={tests} attempts={attempts} onDelete={deleteAttempt} />}
      {tab === 'reports' && <TestReports tests={tests} attempts={attempts} questions={questions} />}

      {editing && (
        <TestEditor editing={editing.id ? editing : null} questions={questions} sets={sets} trainers={trainers} onSave={saveTest} onClose={() => setEditing(null)} />
      )}
    </div>
  );
}

function TabBtn({ active, onClick, icon: Icon, label }) {
  return (
    <button onClick={onClick} className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${active ? 'bg-foreground/10 text-foreground' : 'text-muted-foreground hover:bg-foreground/5'}`}>
      <Icon className="h-4 w-4" /> {label}
    </button>
  );
}