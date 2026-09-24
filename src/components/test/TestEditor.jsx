import { useState, useMemo } from 'react';
import { X, Plus, Check, Search, Layers, ListChecks, Settings2, Clock, Award, RotateCcw, EyeOff, Eye } from 'lucide-react';
import GlassCard from '@/components/GlassCard';
import ExpirationField from '@/components/test/ExpirationField';
import { uid } from '@/lib/seed';
import { SCORING_STRATEGIES } from '@/lib/scoring';
import { normalizeQuestion, isRatingType } from '@/lib/questionMeta';

const DEFAULT_BEHAVIOR = {
  allow_review_answers: false,
  reveal_scores_immediately: false,
  allow_item_retake_on_wrong: false,
  remove_wrong_choice_on_retake: false,
  max_retakes_per_item: 1,
  scoring_strategy: 'last_attempt',
};

const EMPTY = {
  title: '',
  sourceMode: 'individual',
  selectedQids: [],
  chosenSetId: '',
  choicesPerQuestion: 4,
  expirationDate: '',
  maxAttemptsPerEmail: 1,
  timeLimitMinutes: 30,
  time_limit_mode: 'per_quiz',
  randomizeQuestionOrder: true,
  randomizeChoiceOrder: true,
  passMark: 50,
  answerRevealMode: 'never',
  batchName: '',
  behavior_settings: { ...DEFAULT_BEHAVIOR },
  questions_override: [],
};

export default function TestEditor({ editing, questions, sets, trainers, onSave, onClose }) {
  const [form, setForm] = useState(() =>
    editing
      ? {
          ...EMPTY,
          ...editing,
          behavior_settings: { ...DEFAULT_BEHAVIOR, ...(editing.behavior_settings || {}) },
          selectedQids: [...(editing.questionIds || [])],
          questions_override: [...(editing.questions_override || [])],
          sourceMode: 'individual',
        }
      : { ...EMPTY, createdByTrainerName: trainers[0]?.name || '' }
  );
  const [filter, setFilter] = useState('');
  const [groupFilter, setGroupFilter] = useState('all');
  const groups = useMemo(() => Array.from(new Set(questions.map((q) => q.group).filter(Boolean))).sort(), [questions]);

  const set = (patch) => setForm((f) => ({ ...f, ...patch }));
  const setBehavior = (patch) => setForm((f) => ({ ...f, behavior_settings: { ...f.behavior_settings, ...patch } }));
  const chosenSet = sets.find((s) => s.id === form.chosenSetId);
  const effectiveQids = form.sourceMode === 'set' ? chosenSet?.questionIds || [] : form.selectedQids;

  const filteredQs = questions.filter((q) => {
    if (groupFilter !== 'all' && (q.group || '') !== groupFilter) return false;
    const f = filter.trim().toLowerCase();
    if (!f) return true;
    return q.text.toLowerCase().includes(f) || (q.group || '').toLowerCase().includes(f);
  });

  const toggle = (id) => set({ selectedQids: form.selectedQids.includes(id) ? form.selectedQids.filter((x) => x !== id) : [...form.selectedQids, id] });

  const overrideFor = (qid) => form.questions_override.find((o) => o.question_id === qid) || {};
  const setOverride = (qid, patch) => {
    setForm((f) => {
      const rest = f.questions_override.filter((o) => o.question_id !== qid);
      const existing = f.questions_override.find((o) => o.question_id === qid) || { question_id: qid };
      return { ...f, questions_override: [...rest, { ...existing, ...patch }] };
    });
  };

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
      time_limit_mode: form.time_limit_mode || 'per_quiz',
      randomizeQuestionOrder: !!form.randomizeQuestionOrder,
      randomizeChoiceOrder: !!form.randomizeChoiceOrder,
      answerRevealMode: form.answerRevealMode || 'never',
      passMark: Number(form.passMark) || 0,
      batchName: form.batchName || '',
      status: form.status || 'active',
      createdByTrainerName: form.createdByTrainerName || '',
      createdAt: form.createdAt || new Date().toISOString(),
      behavior_settings: form.behavior_settings,
      questions_override: form.questions_override.filter((o) => effectiveQids.includes(o.question_id)),
    });
  };

  const overrideQuestions = effectiveQids
    .map((id) => normalizeQuestion(questions.find((q) => q.id === id)))
    .filter(Boolean)
    .filter((q) => q.type !== 'essay' && (isRatingType(q.question_type) || (q.options || []).length > 0));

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
              <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
                {filteredQs.map((q) => {
                  const on = form.selectedQids.includes(q.id);
                  return (
                    <button key={q.id} onClick={() => toggle(q.id)} className={`w-full text-left rounded-xl border px-4 py-3 flex items-start gap-3 transition ${on ? 'border-accent2 bg-accent2/10' : 'border-foreground/10 bg-foreground/5 hover:border-white/20'}`}>
                      <div className={`h-5 w-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${on ? 'border-accent2 bg-accent2 text-primary-foreground' : 'border-white/20'}`}>{on && <Check className="h-3.5 w-3.5" />}</div>
                      <div>
                        <p className="text-sm font-medium leading-snug">{q.text}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{q.type === 'essay' ? 'Essay' : q.type === 'rating' ? 'Rating' : 'MC'} · {q.group || 'No group'}</p>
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
            <Field label="Pass mark (%)"><input type="number" min={0} max={100} value={form.passMark} onChange={(e) => set({ passMark: e.target.value })} className="glass-input w-full px-4 py-2.5" /></Field>
            <Field label="Max attempts / email"><input type="number" min={1} value={form.maxAttemptsPerEmail} onChange={(e) => set({ maxAttemptsPerEmail: e.target.value })} className="glass-input w-full px-4 py-2.5" /></Field>
            <Field label="Quiz time limit (min)"><input type="number" min={1} value={form.timeLimitMinutes} onChange={(e) => set({ timeLimitMinutes: e.target.value })} disabled={form.time_limit_mode !== 'per_quiz'} className="glass-input w-full px-4 py-2.5 disabled:opacity-50" /></Field>
            <ExpirationField value={form.expirationDate} onChange={(v) => set({ expirationDate: v })} />
          </div>

          <div className="flex flex-wrap items-center gap-6 pt-1">
            <Toggle label="Randomize questions" on={form.randomizeQuestionOrder} onToggle={() => set({ randomizeQuestionOrder: !form.randomizeQuestionOrder })} />
            <Toggle label="Randomize choices" on={form.randomizeChoiceOrder} onToggle={() => set({ randomizeChoiceOrder: !form.randomizeChoiceOrder })} />
          </div>

          <div>
            <label className="text-sm text-muted-foreground">Time limit mode</label>
            <div className="flex gap-1 glass rounded-xl p-1 mt-1 w-fit">
              {[
                { v: 'none', l: 'None' },
                { v: 'per_quiz', l: 'Per quiz' },
                { v: 'per_question', l: 'Per question' },
              ].map((m) => (
                <button key={m.v} onClick={() => set({ time_limit_mode: m.v })} className={`rounded-lg px-3 py-2 text-sm transition ${form.time_limit_mode === m.v ? 'bg-foreground/10 text-primary' : 'text-muted-foreground'}`}>{m.l}</button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-sm text-muted-foreground">Answer reveal</label>
            <div className="flex gap-1 glass rounded-xl p-1 mt-1 w-fit">
              <button onClick={() => set({ answerRevealMode: 'after_each' })} className={`rounded-lg px-3 py-2 text-sm transition ${form.answerRevealMode === 'after_each' ? 'bg-foreground/10 text-primary' : 'text-muted-foreground'}`}>Show after each</button>
              <button onClick={() => set({ answerRevealMode: 'never' })} className={`rounded-lg px-3 py-2 text-sm transition ${form.answerRevealMode !== 'after_each' ? 'bg-foreground/10 text-primary' : 'text-muted-foreground'}`}>Don't show</button>
            </div>
          </div>

          {/* Behavior settings */}
          <div className="rounded-2xl border border-foreground/10 bg-foreground/[0.02] p-4 space-y-4">
            <div className="flex items-center gap-2">
              <Settings2 className="h-4 w-4 text-accent2" />
              <h3 className="font-display font-bold text-sm">Quiz Behavior</h3>
            </div>
            <Toggle label="Allow review of answers after submission" on={form.behavior_settings.allow_review_answers} onToggle={() => setBehavior({ allow_review_answers: !form.behavior_settings.allow_review_answers })} />
            <Toggle label="Reveal score immediately on submit" on={form.behavior_settings.reveal_scores_immediately} onToggle={() => setBehavior({ reveal_scores_immediately: !form.behavior_settings.reveal_scores_immediately })} />
            <div className="space-y-3 pl-0">
              <Toggle label="Allow retake per item on wrong answer" on={form.behavior_settings.allow_item_retake_on_wrong} onToggle={() => setBehavior({ allow_item_retake_on_wrong: !form.behavior_settings.allow_item_retake_on_wrong })} />
              {form.behavior_settings.allow_item_retake_on_wrong && (
                <div className="pl-6 space-y-3">
                  <Toggle label="Eliminate wrong choice on retake" on={form.behavior_settings.remove_wrong_choice_on_retake} onToggle={() => setBehavior({ remove_wrong_choice_on_retake: !form.behavior_settings.remove_wrong_choice_on_retake })} />
                  <div className="flex items-center gap-2">
                    <RotateCcw className="h-3.5 w-3.5 text-muted-foreground" />
                    <label className="text-sm text-muted-foreground">Max retakes per item</label>
                    <input type="number" min={0} value={form.behavior_settings.max_retakes_per_item} onChange={(e) => setBehavior({ max_retakes_per_item: Number(e.target.value) || 0 })} className="glass-input w-20 px-3 py-1.5 text-sm" />
                  </div>
                </div>
              )}
            </div>
            <div>
              <label className="text-sm text-muted-foreground flex items-center gap-1.5"><Award className="h-3.5 w-3.5" /> Scoring strategy</label>
              <div className="flex gap-1 glass rounded-xl p-1 mt-1 flex-wrap">
                {SCORING_STRATEGIES.map((s) => (
                  <button key={s.value} onClick={() => setBehavior({ scoring_strategy: s.value })} className={`rounded-lg px-3 py-1.5 text-xs transition ${form.behavior_settings.scoring_strategy === s.value ? 'bg-foreground/10 text-primary' : 'text-muted-foreground'}`}>{s.label}</button>
                ))}
              </div>
            </div>
          </div>

          {/* Per-question override table */}
          {overrideQuestions.length > 0 && (
            <div className="rounded-2xl border border-foreground/10 bg-foreground/[0.02] p-4 space-y-3">
              <div className="flex items-center gap-2">
                <Clock className="h-4 w-4 text-primary" />
                <h3 className="font-display font-bold text-sm">Per-question overrides</h3>
                <span className="text-xs text-muted-foreground">— pre-filled from each question's defaults</span>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead className="text-muted-foreground text-xs uppercase tracking-wider">
                    <tr>
                      <th className="text-left px-2 py-2">Question</th>
                      <th className="text-left px-2 py-2 w-24">Points</th>
                      <th className="text-left px-2 py-2 w-32">Timer (sec)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {overrideQuestions.map((q, i) => {
                      const ov = overrideFor(q.id);
                      const pts = ov.custom_points !== undefined && ov.custom_points !== '' ? ov.custom_points : q.default_points ?? 1;
                      const timer = ov.custom_time_limit_sec !== undefined && ov.custom_time_limit_sec !== '' ? ov.custom_time_limit_sec : (q.default_time_limit_sec || '');
                      return (
                        <tr key={q.id} className="border-t border-foreground/10">
                          <td className="px-2 py-2">
                            <p className="font-medium leading-snug line-clamp-1">{q.text}</p>
                            <p className="text-xs text-muted-foreground">{q.group || 'No group'}</p>
                          </td>
                          <td className="px-2 py-2">
                            <input type="number" min={0} step={0.5} value={pts} onChange={(e) => setOverride(q.id, { custom_points: e.target.value })} className="glass-input w-20 px-2.5 py-1.5" />
                          </td>
                          <td className="px-2 py-2">
                            <input type="number" min={0} value={timer} placeholder="0" onChange={(e) => setOverride(q.id, { custom_time_limit_sec: e.target.value })} className="glass-input w-24 px-2.5 py-1.5" disabled={form.time_limit_mode !== 'per_question'} />
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            </div>
          )}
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
    <button onClick={onToggle} className="flex items-center gap-2 text-sm text-left">
      <span className={`h-6 w-11 rounded-full p-0.5 transition shrink-0 ${on ? 'bg-accent2' : 'bg-foreground/15'}`}>
        <span className={`block h-5 w-5 rounded-full bg-white transition-transform ${on ? 'translate-x-5' : 'translate-x-0'}`} />
      </span>
      <span className={on ? 'text-foreground font-medium' : 'text-muted-foreground'}>{label}</span>
    </button>
  );
}