import { useState, useMemo } from 'react';
import { X, Plus, Check, Search, Layers, ListChecks } from 'lucide-react';
import GlassCard from '@/components/GlassCard';
import ExpirationField from '@/components/test/ExpirationField';
import { uid } from '@/lib/seed';

const EMPTY = {
  title: '',
  sourceMode: 'individual',
  selectedQids: [],
  chosenSetId: '',
  choicesPerQuestion: 4,
  expirationDate: '',
  maxAttemptsPerEmail: 1,
  timeLimitMinutes: 30,
  randomizeQuestionOrder: true,
  randomizeChoiceOrder: true,
  passMark: 50,
  answerRevealMode: 'never',
  batchName: '',
};

export default function TestEditor({ editing, questions, sets, trainers, onSave, onClose }) {
  const [form, setForm] = useState(() =>
    editing
      ? { ...EMPTY, ...editing, selectedQids: [...(editing.questionIds || [])], sourceMode: 'individual' }
      : { ...EMPTY, createdByTrainerName: trainers[0]?.name || '' }
  );
  const [filter, setFilter] = useState('');
  const [groupFilter, setGroupFilter] = useState('all');
  const groups = useMemo(() => Array.from(new Set(questions.map((q) => q.group).filter(Boolean))).sort(), [questions]);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const chosenSet = sets.find((s) => s.id === form.chosenSetId);
  const effectiveQids = form.sourceMode === 'set' ? (chosenSet?.questionIds || []) : form.selectedQids;

  const filteredQs = questions.filter((q) => {
    if (groupFilter !== 'all' && (q.group || '') !== groupFilter) return false;
    const f = filter.trim().toLowerCase();
    if (!f) return true;
    return q.text.toLowerCase().includes(f) || (q.group || '').toLowerCase().includes(f);
  });

  const toggle = (id) => set({ selectedQids: form.selectedQids.includes(id) ? form.selectedQids.filter((x) => x !== id) : [...form.selectedQids, id] });

  const save = () => {
    if (!form.title.trim() || !effectiveQids.length) return;
    onSave({
      id: form.id || uid(),
      title: form.title.trim(),
      questionIds: effectiveQids,
      choicesPerQuestion: Number(form.choicesPerQuestion) || 4,
      expirationDate: form.expirationDate || '',
      maxAttemptsPerEmail: Number(form.maxAttemptsPerEmail) || 1,
      timeLimitMinutes: Number(form.timeLimitMinutes) || 30,
      randomizeQuestionOrder: !!form.randomizeQuestionOrder,
      randomizeChoiceOrder: !!form.randomizeChoiceOrder,
      answerRevealMode: form.answerRevealMode || 'never',
      batchName: form.batchName || '',
      passMark: Number(form.passMark) || 0,
      status: form.status || 'active',
      createdByTrainerName: form.createdByTrainerName || '',
      createdAt: form.createdAt || new Date().toISOString(),
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in" onClick={onClose}>
      <GlassCard strong className="p-6 w-full max-w-3xl max-h-[92vh] overflow-y-auto animate-pop" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display font-bold text-xl">{form.id ? 'Edit Test' : 'New Test'}</h2>
          <button onClick={onClose} className="rounded-lg p-2 hover:bg-foreground/10 transition"><X className="h-4 w-4" /></button>
        </div>

        <div className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-muted-foreground">Test Title</label>
              <input value={form.title} onChange={(e) => set({ title: e.target.value })} placeholder="Enter test title" className="glass-input w-full px-4 py-2.5 mt-1" />
            </div>
            <div>
              <label className="text-sm text-muted-foreground">Author (Trainer)</label>
              <select value={form.createdByTrainerName} onChange={(e) => set({ createdByTrainerName: e.target.value })} className="glass-input w-full px-4 py-2.5 mt-1">
                <option value="">Select trainer</option>
                {trainers.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
              </select>
            </div>
          </div>

          <div>
            <label className="text-sm text-muted-foreground">Question Source</label>
            <div className="flex gap-1 glass rounded-xl p-1 mt-1 w-fit">
              <button onClick={() => set({ sourceMode: 'individual' })} className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm transition ${form.sourceMode === 'individual' ? 'bg-foreground/10 text-primary' : 'text-muted-foreground'}`}><ListChecks className="h-4 w-4" /> Pick individually</button>
              <button onClick={() => set({ sourceMode: 'set' })} className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm transition ${form.sourceMode === 'set' ? 'bg-foreground/10 text-primary' : 'text-muted-foreground'}`}><Layers className="h-4 w-4" /> Attach a set</button>
            </div>
          </div>

          {form.sourceMode === 'set' ? (
            <div>
              <label className="text-sm text-muted-foreground">Question Set</label>
              <select value={form.chosenSetId} onChange={(e) => set({ chosenSetId: e.target.value })} className="glass-input w-full px-4 py-2.5 mt-1">
                <option value="">Select a set</option>
                {sets.map((s) => <option key={s.id} value={s.id}>{s.name} ({s.questionIds.length})</option>)}
              </select>
              <p className="text-xs text-muted-foreground mt-2">{effectiveQids.length} questions in this set.</p>
            </div>
          ) : (
            <div>
              <div className="flex flex-wrap items-center gap-2 mb-2">
                <div className="flex items-center gap-1.5 flex-1 min-w-[160px]">
                  <Search className="h-4 w-4 text-muted-foreground" />
                  <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter questions…" className="glass-input flex-1 px-3 py-2 text-sm" />
                </div>
                <select value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)} className="glass-input rounded-lg px-3 py-2 text-sm">
                  <option value="all">All groups</option>
                  {groups.map((g) => <option key={g} value={g}>{g}</option>)}
                </select>
                <button onClick={() => set({ selectedQids: Array.from(new Set([...form.selectedQids, ...filteredQs.map((q) => q.id)])) })} className="rounded-lg bg-foreground/10 hover:bg-foreground/15 transition px-3 py-2 text-xs font-medium">Select all</button>
                <button onClick={() => set({ selectedQids: [] })} className="rounded-lg bg-foreground/10 hover:bg-foreground/15 transition px-3 py-2 text-xs font-medium">Clear</button>
                <span className="text-xs text-muted-foreground ml-auto">{form.selectedQids.length} selected</span>
              </div>
              <div className="space-y-2 max-h-96 overflow-y-auto pr-1">
                {filteredQs.map((q) => {
                  const on = form.selectedQids.includes(q.id);
                  return (
                    <button key={q.id} onClick={() => toggle(q.id)} className={`w-full text-left rounded-xl border px-4 py-3 flex items-start gap-3 transition ${on ? 'border-accent2 bg-accent2/10' : 'border-foreground/10 bg-foreground/5 hover:border-white/20'}`}>
                      <div className={`h-5 w-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${on ? 'border-accent2 bg-accent2 text-primary-foreground' : 'border-white/20'}`}>{on && <Check className="h-3.5 w-3.5" />}</div>
                      <div>
                        <p className="text-sm font-medium leading-snug">{q.text}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{q.type === 'essay' ? 'Essay' : 'MC'} · {q.group || 'No group'}</p>
                      </div>
                    </button>
                  );
                })}
                {filteredQs.length === 0 && <p className="text-center text-sm text-muted-foreground py-6">No questions match.</p>}
              </div>
            </div>
          )}

          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <Field label="Batch name"><input value={form.batchName || ''} onChange={(e) => set({ batchName: e.target.value })} placeholder="e.g. Batch 240" className="glass-input w-full px-4 py-2.5" /></Field>
            <Field label="Choices per question"><input type="number" min={2} max={6} value={form.choicesPerQuestion} onChange={(e) => set({ choicesPerQuestion: e.target.value })} className="glass-input w-full px-4 py-2.5" /></Field>
            <Field label="Time limit (minutes)"><input type="number" min={1} value={form.timeLimitMinutes} onChange={(e) => set({ timeLimitMinutes: e.target.value })} className="glass-input w-full px-4 py-2.5" /></Field>
            <Field label="Pass mark (%)"><input type="number" min={0} max={100} value={form.passMark} onChange={(e) => set({ passMark: e.target.value })} className="glass-input w-full px-4 py-2.5" /></Field>
            <Field label="Max attempts / email"><input type="number" min={1} value={form.maxAttemptsPerEmail} onChange={(e) => set({ maxAttemptsPerEmail: e.target.value })} className="glass-input w-full px-4 py-2.5" /></Field>
            <ExpirationField value={form.expirationDate} onChange={(v) => set({ expirationDate: v })} />
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-2">
            <Toggle label="Randomize questions" on={form.randomizeQuestionOrder} onToggle={() => set({ randomizeQuestionOrder: !form.randomizeQuestionOrder })} />
            <Toggle label="Randomize choices" on={form.randomizeChoiceOrder} onToggle={() => set({ randomizeChoiceOrder: !form.randomizeChoiceOrder })} />
          </div>

          <div>
            <label className="text-sm text-muted-foreground">Answer reveal</label>
            <div className="flex gap-1 glass rounded-xl p-1 mt-1 w-fit">
              <button onClick={() => set({ answerRevealMode: 'after_each' })} className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm transition ${form.answerRevealMode === 'after_each' ? 'bg-foreground/10 text-primary' : 'text-muted-foreground'}`}>Show after each</button>
              <button onClick={() => set({ answerRevealMode: 'never' })} className={`flex items-center gap-1.5 rounded-lg px-3 py-2 text-sm transition ${form.answerRevealMode !== 'after_each' ? 'bg-foreground/10 text-primary' : 'text-muted-foreground'}`}>Don't show</button>
            </div>
          </div>
        </div>

        <div className="flex justify-end gap-2 mt-6">
          <button onClick={onClose} className="rounded-xl glass px-4 py-2.5 text-sm hover:bg-foreground/10 transition">Cancel</button>
          <button onClick={save} disabled={!form.title.trim() || !effectiveQids.length} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-accent2 text-primary-foreground font-semibold px-5 py-2.5 hover:opacity-90 transition disabled:opacity-50">
            <Plus className="h-4 w-4" /> {form.id ? 'Save' : 'Generate Link'}
          </button>
        </div>
      </GlassCard>
    </div>
  );
}

function Field({ label, children }) {
  return <div><label className="text-sm text-muted-foreground">{label}</label><div className="mt-1">{children}</div></div>;
}

function Toggle({ label, on, onToggle }) {
  return (
    <button onClick={onToggle} className="flex items-center gap-2 text-sm">
      <span className={`h-6 w-11 rounded-full p-0.5 transition ${on ? 'bg-accent2' : 'bg-foreground/15'}`}>
        <span className={`block h-5 w-5 rounded-full bg-white transition-transform ${on ? 'translate-x-5' : 'translate-x-0'}`} />
      </span>
      <span className={on ? 'text-foreground font-medium' : 'text-muted-foreground'}>{label}</span>
    </button>
  );
}