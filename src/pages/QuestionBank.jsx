import { useState, useRef } from 'react';
import { Library, Plus, Pencil, Trash2, X, Layers, Check, PenLine, ListChecks, FileDown, Upload } from 'lucide-react';
import GlassCard from '@/components/GlassCard';
import { useSyncedCollection } from '@/lib/cloudData';
import { useToast } from '@/components/ui/use-toast';
import { uid } from '@/lib/seed';
import { downloadQuestionTemplate, parseQuestionsFromFile } from '@/lib/questionImport';
import RichText from '@/components/RichText';
import RichTextEditor from '@/components/RichTextEditor';
import { sanitizeHtml, stripHtml, escapeHtml } from '@/lib/htmlUtils';

const EMPTY = {
  text: '',
  textHtml: '',
  type: 'mc',
  options: ['', ''],
  correctAnswer: '',
  group: '',
};

export default function QuestionBank() {
  const [trainers] = useSyncedCollection('Trainer', []);
  const [questions, setQuestions] = useSyncedCollection('Question', []);
  const [sets, setSets] = useSyncedCollection('QuestionSet', []);
  const [editing, setEditing] = useState(null); // question being edited/new
  const [filter, setFilter] = useState('all'); // all | mc | essay
  const [tab, setTab] = useState('questions'); // questions | sets
  const [setEditor, setSetEditor] = useState(null);
  const { toast } = useToast();
  const fileRef = useRef(null);
  const [importing, setImporting] = useState(false);
  const [groupFilter, setGroupFilter] = useState('all');
  const [selected, setSelected] = useState([]);
  const groups = Array.from(new Set(questions.map((q) => q.group).filter(Boolean))).sort();

  const onImportClick = () => fileRef.current?.click();

  const onFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setImporting(true);
    try {
      const parsed = await parseQuestionsFromFile(file, trainers[0]?.name || 'Imported');
      if (!parsed.length) {
        toast({ title: 'No questions found', description: 'The file had no valid question rows.', variant: 'destructive' });
        return;
      }
      setQuestions([...questions, ...parsed]);
      toast({ title: `Imported ${parsed.length} question${parsed.length === 1 ? '' : 's'}`, description: 'Added to your Question Bank.' });
    } catch (err) {
      toast({ title: 'Import failed', description: err?.message || 'Could not read the file.', variant: 'destructive' });
    } finally {
      setImporting(false);
    }
  };

  const openNew = () => setEditing({ ...EMPTY, authorTrainerName: trainers[0]?.name || '', id: null });
  const openEdit = (q) =>
    setEditing({
      ...q,
      options: q.options?.length ? [...q.options] : ['', ''],
      textHtml: q.textHtml || (q.text ? `<p>${escapeHtml(q.text)}</p>` : ''),
    });

  const saveQuestion = () => {
    const rawHtml = sanitizeHtml(editing.textHtml || '');
    const text = stripHtml(rawHtml).trim();
    if (!text) return;
    // Only carry rich HTML when the content actually has an image or formatting;
    // otherwise keep questions plain so existing behavior is unchanged.
    const isRich = /<(img|strong|em|u|s|b|i|ol|ul|li)\b/i.test(rawHtml);
    const textHtml = isRich ? rawHtml : '';
    const isEssay = editing.type === 'essay';
    const options = isEssay ? [] : editing.options.map((o) => o.trim()).filter(Boolean);
    const correctAnswer = isEssay ? '' : editing.correctAnswer;
    const group = (editing.group || '').trim();
    const now = new Date().toISOString();

    if (editing.id) {
      setQuestions(
        questions.map((q) =>
          q.id === editing.id ? { ...q, text, textHtml, type: editing.type, options, correctAnswer, group, authorTrainerName: editing.authorTrainerName, lastModifiedAt: now } : q
        )
      );
    } else {
      setQuestions([
        ...questions,
        { id: uid(), text, textHtml, type: editing.type, options, correctAnswer, group, authorTrainerName: editing.authorTrainerName || 'Unknown', createdAt: now, lastModifiedAt: now },
      ]);
    }
    setEditing(null);
  };

  const deleteQuestion = (id) => {
    setQuestions(questions.filter((q) => q.id !== id));
    setSets(sets.map((s) => ({ ...s, questionIds: s.questionIds.filter((qid) => qid !== id) })));
  };

  const filtered = questions.filter((q) => (filter === 'all' || q.type === filter) && (groupFilter === 'all' || (q.group || '') === groupFilter));

  const toggleSelect = (id) => setSelected((s) => (s.includes(id) ? s.filter((x) => x !== id) : [...s, id]));
  const deleteSelected = () => {
    if (!selected.length) return;
    if (!window.confirm(`Delete ${selected.length} question${selected.length === 1 ? '' : 's'}? This cannot be undone.`)) return;
    const toRemove = new Set(selected);
    setQuestions(questions.filter((q) => !toRemove.has(q.id)));
    setSets(sets.map((s) => ({ ...s, questionIds: s.questionIds.filter((qid) => !toRemove.has(qid)) })));
    setSelected([]);
  };
  const selectAllFiltered = () => setSelected(filtered.map((q) => q.id));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display font-extrabold text-2xl md:text-3xl tracking-tight">Question Bank</h1>
          <p className="text-muted-foreground mt-1 text-sm">Shared repository \u2014 every item shows its author.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button
            onClick={downloadQuestionTemplate}
            className="inline-flex items-center gap-2 rounded-xl glass px-4 py-2.5 text-sm font-medium hover:bg-foreground/10 transition"
          >
            <FileDown className="h-4 w-4 text-primary" /> Template
          </button>
          <button
            onClick={onImportClick}
            disabled={importing}
            className="inline-flex items-center gap-2 rounded-xl glass px-4 py-2.5 text-sm font-medium hover:bg-foreground/10 transition disabled:opacity-50"
          >
            <Upload className="h-4 w-4 text-accent2" /> {importing ? 'Importing…' : 'Import Excel'}
          </button>
          <button
            onClick={openNew}
            className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-accent2 text-primary-foreground font-semibold px-4 py-2.5 hover:opacity-90 transition"
          >
            <Plus className="h-4 w-4" /> New Question
          </button>
          <input ref={fileRef} type="file" accept=".xlsx,.xls,.csv" className="hidden" onChange={onFileChange} />
        </div>
      </div>

      <div className="flex gap-1 glass rounded-xl p-1 w-fit">
        <TabBtn active={tab === 'questions'} onClick={() => setTab('questions')} icon={Library} label={`Questions (${questions.length})`} />
        <TabBtn active={tab === 'sets'} onClick={() => setTab('sets')} icon={Layers} label={`Sets (${sets.length})`} />
      </div>

      {tab === 'questions' && (
        <>
          <div className="flex flex-wrap items-center gap-2">
            {['all', 'mc', 'essay'].map((f) => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`rounded-lg px-3 py-1.5 text-sm transition ${filter === f ? 'bg-foreground/10 text-foreground' : 'text-muted-foreground hover:bg-foreground/5'}`}
              >
                {f === 'all' ? 'All' : f === 'mc' ? 'Multiple Choice' : 'Essay'}
              </button>
            ))}
            {groups.length > 0 && (
              <select
                value={groupFilter}
                onChange={(e) => setGroupFilter(e.target.value)}
                className="glass-input rounded-lg px-3 py-1.5 text-sm ml-auto"
              >
                <option value="all">All groups</option>
                {groups.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            )}
          </div>

          {selected.length > 0 && (
            <GlassCard className="p-3 flex items-center justify-between gap-3 border-accent2/30">
              <div className="flex items-center gap-3 flex-wrap">
                <span className="text-sm font-medium">{selected.length} selected</span>
                <button onClick={() => setSelected([])} className="text-xs text-muted-foreground hover:text-foreground transition">Clear</button>
                <button onClick={selectAllFiltered} className="text-xs text-muted-foreground hover:text-foreground transition">Select all ({filtered.length})</button>
              </div>
              <button onClick={deleteSelected} className="inline-flex items-center gap-2 rounded-xl bg-destructive/15 border border-destructive/30 text-destructive px-4 py-2 text-sm font-medium hover:bg-destructive/25 transition">
                <Trash2 className="h-4 w-4" /> Delete ({selected.length})
              </button>
            </GlassCard>
          )}

          <div className="grid md:grid-cols-2 gap-4">
            {filtered.map((q) => (
              <GlassCard key={q.id} className="p-5 flex flex-col">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      onClick={() => toggleSelect(q.id)}
                      className={`h-5 w-5 rounded-md border flex items-center justify-center shrink-0 transition ${selected.includes(q.id) ? 'border-accent2 bg-accent2 text-primary-foreground' : 'border-foreground/20 hover:border-accent2/60'}`}
                      title="Select"
                    >
                      {selected.includes(q.id) && <Check className="h-3.5 w-3.5" />}
                    </button>
                    <span
                      className={`text-[10px] font-semibold px-2 py-1 rounded-full ${
                        q.type === 'essay' ? 'bg-accent2/15 text-accent2' : 'bg-primary/15 text-primary'
                      }`}
                    >
                      {q.type === 'essay' ? 'Essay' : q.options.length === 2 ? 'True/False' : 'MC'}
                    </span>
                    {q.group && (
                      <span className="text-[10px] font-semibold px-2 py-1 rounded-full bg-foreground/10 text-muted-foreground">{q.group}</span>
                    )}
                  </div>
                  <div className="flex gap-1">
                    <button onClick={() => openEdit(q)} className="rounded-lg p-1.5 hover:bg-foreground/10 text-muted-foreground hover:text-primary transition">
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button onClick={() => deleteQuestion(q.id)} className="rounded-lg p-1.5 hover:bg-foreground/10 text-muted-foreground hover:text-destructive transition">
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>
                {q.textHtml ? (
                  <div className="mt-3"><RichText html={q.textHtml} variant="card" /></div>
                ) : (
                  <p className="mt-3 font-medium leading-snug">{q.text}</p>
                )}
                {q.type === 'mc' && (
                  <div className="mt-3 space-y-1.5">
                    {q.options.map((o, i) => (
                      <div key={i} className={`text-sm px-2.5 py-1.5 rounded-lg flex items-center gap-2 ${o === q.correctAnswer ? 'bg-accent2/10 text-accent2' : 'text-muted-foreground'}`}>
                        {o === q.correctAnswer ? <Check className="h-3.5 w-3.5" /> : <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/50" />}
                        {o}
                      </div>
                    ))}
                  </div>
                )}
                <div className="mt-auto pt-3 text-xs text-muted-foreground flex items-center gap-1.5">
                  <PenLine className="h-3 w-3" /> {q.authorTrainerName || 'Unknown'} \u00b7 {new Date(q.lastModifiedAt || q.createdAt).toLocaleDateString()}
                </div>
              </GlassCard>
            ))}
            {filtered.length === 0 && (
              <GlassCard className="p-10 text-center text-muted-foreground md:col-span-2">
                <Library className="h-8 w-8 mx-auto mb-3 opacity-40" />
                No questions here yet.
              </GlassCard>
            )}
          </div>
        </>
      )}

      {tab === 'sets' && (
        <SetsTab
          sets={sets}
          setSets={setSets}
          questions={questions}
          editor={setSetEditor}
          setEditor={setSetEditor}
        />
      )}

      {editing && (
        <QuestionEditor
          editing={editing}
          setEditing={setEditing}
          trainers={trainers}
          groups={groups}
          onSave={saveQuestion}
        />
      )}
    </div>
  );
}

function TabBtn({ active, onClick, icon: Icon, label }) {
  return (
    <button
      onClick={onClick}
      className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium transition ${active ? 'bg-foreground/10 text-foreground' : 'text-muted-foreground hover:bg-foreground/5'}`}
    >
      <Icon className="h-4 w-4" /> {label}
    </button>
  );
}

function SetsTab({ sets, setSets, questions, editor, setEditor }) {
  const [name, setName] = useState('');
  const [selected, setSelected] = useState([]);
  const [filter, setFilter] = useState('');
  const [groupFilter, setGroupFilter] = useState('all');
  const groups = Array.from(new Set(questions.map((q) => q.group).filter(Boolean))).sort();

  const filtered = questions.filter((q) => {
    if (groupFilter !== 'all' && (q.group || '') !== groupFilter) return false;
    const f = filter.trim().toLowerCase();
    if (!f) return true;
    return (
      q.text.toLowerCase().includes(f) ||
      (q.type === 'essay' ? 'essay' : 'mc').includes(f) ||
      (q.authorTrainerName || '').toLowerCase().includes(f) ||
      (q.group || '').toLowerCase().includes(f)
    );
  });
  const selectAllFiltered = () => setSelected(Array.from(new Set([...selected, ...filtered.map((q) => q.id)])));
  const clearAll = () => setSelected([]);

  const openNew = () => {
    setName('');
    setSelected([]);
    setEditor({ id: null });
  };

  const openEdit = (s) => {
    setName(s.name);
    setSelected([...s.questionIds]);
    setEditor({ id: s.id });
  };

  const save = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (editor.id) {
      setSets(sets.map((s) => (s.id === editor.id ? { ...s, name: trimmed, questionIds: selected } : s)));
    } else {
      setSets([...sets, { id: uid(), name: trimmed, questionIds: selected, createdAt: new Date().toISOString() }]);
    }
    setEditor(null);
  };

  if (!editor) {
    return (
      <div className="space-y-4">
        <button onClick={openNew} className="inline-flex items-center gap-2 rounded-xl glass px-4 py-2.5 text-sm font-medium hover:bg-foreground/10 transition">
          <Plus className="h-4 w-4 text-primary" /> New Question Set
        </button>
        <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-4">
          {sets.map((s) => (
            <GlassCard key={s.id} className="p-5">
              <div className="flex items-start justify-between">
                <Layers className="h-5 w-5 text-accent2" />
                <div className="flex gap-1">
                  <button onClick={() => openEdit(s)} className="rounded-lg p-1.5 hover:bg-foreground/10 text-muted-foreground hover:text-primary transition">
                    <Pencil className="h-3.5 w-3.5" />
                  </button>
                  <button onClick={() => setSets(sets.filter((x) => x.id !== s.id))} className="rounded-lg p-1.5 hover:bg-foreground/10 text-muted-foreground hover:text-destructive transition">
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
              </div>
              <p className="font-display font-bold text-lg mt-3">{s.name}</p>
              <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1.5">
                <ListChecks className="h-3 w-3" /> {s.questionIds.length} questions
              </p>
            </GlassCard>
          ))}
          {sets.length === 0 && (
            <GlassCard className="p-10 text-center text-muted-foreground md:col-span-3">
              <Layers className="h-8 w-8 mx-auto mb-3 opacity-40" />
              No question sets yet. Bundle questions for 1-click session importing.
            </GlassCard>
          )}
        </div>
      </div>
    );
  }

  return (
    <GlassCard className="p-6">
      <div className="flex items-center justify-between mb-4">
        <h2 className="font-display font-bold text-lg">{editor.id ? 'Edit Set' : 'New Question Set'}</h2>
        <button onClick={() => setEditor(null)} className="rounded-lg p-2 hover:bg-foreground/10 transition">
          <X className="h-4 w-4" />
        </button>
      </div>
      <input
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Set name (e.g. Module 1 Review)"
        className="glass-input w-full px-4 py-2.5 mb-4"
      />
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <input
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
          placeholder="Filter questions…"
          className="glass-input flex-1 min-w-[160px] px-3 py-2 text-sm"
        />
        <select
          value={groupFilter}
          onChange={(e) => setGroupFilter(e.target.value)}
          className="glass-input rounded-lg px-3 py-2 text-sm"
        >
          <option value="all">All groups</option>
          {groups.map((g) => (
            <option key={g} value={g}>{g}</option>
          ))}
        </select>
        <button onClick={selectAllFiltered} className="rounded-lg bg-foreground/10 hover:bg-foreground/15 transition px-3 py-2 text-xs font-medium">Select all</button>
        <button onClick={clearAll} className="rounded-lg bg-foreground/10 hover:bg-foreground/15 transition px-3 py-2 text-xs font-medium">Clear</button>
        <span className="text-xs text-muted-foreground ml-auto">{selected.length} selected</span>
      </div>
      <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
        {filtered.length === 0 && (
          <p className="text-center text-sm text-muted-foreground py-8">No questions match your filter.</p>
        )}
        {filtered.map((q) => {
          const on = selected.includes(q.id);
          return (
            <button
              key={q.id}
              onClick={() => setSelected(on ? selected.filter((x) => x !== q.id) : [...selected, q.id])}
              className={`w-full text-left rounded-xl border px-4 py-3 flex items-start gap-3 transition ${on ? 'border-accent2 bg-accent2/10' : 'border-foreground/10 bg-foreground/5 hover:border-white/20'}`}
            >
              <div className={`h-5 w-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${on ? 'border-accent2 bg-accent2 text-primary-foreground' : 'border-white/20'}`}>
                {on && <Check className="h-3.5 w-3.5" />}
              </div>
              <div>
                <p className="text-sm font-medium leading-snug">{q.text}</p>
                {q.group && <p className="text-[11px] text-primary mt-0.5">{q.group}</p>}
                <p className="text-xs text-muted-foreground mt-0.5">{q.type === 'essay' ? 'Essay' : 'MC'} \u00b7 {q.authorTrainerName}</p>
              </div>
            </button>
          );
        })}
      </div>
      <div className="flex justify-end gap-2 mt-5">
        <button onClick={() => setEditor(null)} className="rounded-xl glass px-4 py-2.5 text-sm hover:bg-foreground/10 transition">Cancel</button>
        <button onClick={save} className="rounded-xl bg-gradient-to-r from-primary to-accent2 text-primary-foreground font-semibold px-5 py-2.5 hover:opacity-90 transition">Save Set</button>
      </div>
    </GlassCard>
  );
}

function QuestionEditor({ editing, setEditing, trainers, groups = [], onSave }) {
  const isEssay = editing.type === 'essay';

  const setOption = (i, val) => {
    const options = [...editing.options];
    options[i] = val;
    setEditing({ ...editing, options });
  };
  const addOption = () => {
    if (editing.options.length >= 6) return;
    setEditing({ ...editing, options: [...editing.options, ''] });
  };
  const removeOption = (i) => {
    if (editing.options.length <= 2) return;
    const options = editing.options.filter((_, idx) => idx !== i);
    const correctAnswer = editing.correctAnswer === editing.options[i] ? '' : editing.correctAnswer;
    setEditing({ ...editing, options, correctAnswer });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in" onClick={() => setEditing(null)}>
      <GlassCard strong className="p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto animate-pop" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display font-bold text-xl">{editing.id ? 'Edit Question' : 'New Question'}</h2>
          <button onClick={() => setEditing(null)} className="rounded-lg p-2 hover:bg-foreground/10 transition">
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-sm text-muted-foreground">Question Text <span className="text-xs text-muted-foreground/70">— paste an image or use the image icon to upload inline</span></label>
            <div className="mt-1">
              <RichTextEditor
                value={editing.textHtml || ''}
                onChange={(v) => setEditing({ ...editing, textHtml: v, text: stripHtml(v) })}
                placeholder="Type the question..."
              />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-muted-foreground">Type</label>
              <div className="flex gap-1 glass rounded-xl p-1 mt-1">
                <button
                  onClick={() => setEditing({ ...editing, type: 'mc', options: editing.options.length < 2 ? ['', ''] : editing.options, correctAnswer: editing.correctAnswer || '' })}
                  className={`flex-1 rounded-lg px-3 py-2 text-sm transition ${editing.type === 'mc' ? 'bg-foreground/10 text-primary' : 'text-muted-foreground'}`}
                >
                  Multiple Choice
                </button>
                <button
                  onClick={() => setEditing({ ...editing, type: 'essay', options: [], correctAnswer: '' })}
                  className={`flex-1 rounded-lg px-3 py-2 text-sm transition ${editing.type === 'essay' ? 'bg-foreground/10 text-accent2' : 'text-muted-foreground'}`}
                >
                  Essay
                </button>
              </div>
            </div>
            <div>
              <label className="text-sm text-muted-foreground">Author (Trainer)</label>
              <select
                value={editing.authorTrainerName}
                onChange={(e) => setEditing({ ...editing, authorTrainerName: e.target.value })}
                className="glass-input w-full px-4 py-2.5 mt-1"
              >
                <option value="">Select trainer</option>
                {trainers.map((t) => (
                  <option key={t.id} value={t.name}>{t.name}</option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-sm text-muted-foreground">Group / Tag</label>
            <input
              list="qb-groups"
              value={editing.group || ''}
              onChange={(e) => setEditing({ ...editing, group: e.target.value })}
              placeholder="e.g. Science, Module 1…"
              className="glass-input w-full px-4 py-2.5 mt-1"
            />
            <datalist id="qb-groups">
              {groups.map((g) => <option key={g} value={g} />)}
            </datalist>
          </div>

          {!isEssay && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm text-muted-foreground">Options ({editing.options.length}/6)</label>
                {editing.options.length < 6 && (
                  <button onClick={addOption} className="text-xs text-primary hover:underline flex items-center gap-1">
                    <Plus className="h-3 w-3" /> Add option
                  </button>
                )}
              </div>
              <div className="space-y-2">
                {editing.options.map((o, i) => (
                  <div key={i} className="flex items-center gap-2">
                    <button
                      onClick={() => setEditing({ ...editing, correctAnswer: o })}
                      className={`h-9 w-9 shrink-0 rounded-lg border flex items-center justify-center transition ${editing.correctAnswer === o ? 'border-accent2 bg-accent2/20 text-accent2' : 'border-white/15 text-muted-foreground hover:border-accent2/50'}`}
                      title="Mark as correct answer"
                    >
                      {String.fromCharCode(65 + i)}
                    </button>
                    <input
                      value={o}
                      onChange={(e) => setOption(i, e.target.value)}
                      placeholder={`Option ${String.fromCharCode(65 + i)}`}
                      className="glass-input flex-1 px-4 py-2.5"
                    />
                    {editing.options.length > 2 && (
                      <button onClick={() => removeOption(i)} className="rounded-lg p-2 hover:bg-foreground/10 text-muted-foreground hover:text-destructive transition">
                        <X className="h-4 w-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                Tap the letter to mark the correct answer. {editing.correctAnswer ? `Currently: ${editing.correctAnswer}` : 'No correct answer set.'}
              </p>
            </div>
          )}
          {isEssay && (
            <div className="glass rounded-xl p-4 border-l-4 border-l-accent2 text-sm text-muted-foreground">
              Essay questions are evaluated orally by the facilitator \u2014 no answer key required.
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 mt-6">
          <button onClick={() => setEditing(null)} className="rounded-xl glass px-4 py-2.5 text-sm hover:bg-foreground/10 transition">Cancel</button>
          <button onClick={onSave} className="rounded-xl bg-gradient-to-r from-primary to-accent2 text-primary-foreground font-semibold px-5 py-2.5 hover:opacity-90 transition">Save Question</button>
        </div>
      </GlassCard>
    </div>
  );
}