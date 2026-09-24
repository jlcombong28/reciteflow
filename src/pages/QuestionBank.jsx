import { useState, useRef, useEffect, useMemo } from 'react';
import { Library, Plus, Pencil, Trash2, X, Layers, Check, PenLine, ListChecks, FileDown, Upload, Search, Tag, ChevronDown, ChevronRight, EyeOff } from 'lucide-react';
import GlassCard from '@/components/GlassCard';
import { useSyncedCollection } from '@/lib/cloudData';
import { useToast } from '@/components/ui/use-toast';
import { uid } from '@/lib/seed';
import { downloadQuestionTemplate, parseQuestionsFromFile } from '@/lib/questionImport';
import RichText from '@/components/RichText';
import RichTextEditor from '@/components/RichTextEditor';
import { sanitizeHtml, stripHtml, escapeHtml } from '@/lib/htmlUtils';
import { normalizeQuestion, buildOptionObjects, inferQuestionType, QUESTION_TYPE_LABELS, isRatingType } from '@/lib/questionMeta';
import RatingEditor from '@/components/question/RatingEditor';
import { defaultScaleConfig, scaleSummary, valueLabel, ratingTargetLabel } from '@/lib/ratingScales';
import VisibilityToggle from '@/components/VisibilityToggle';
import { usePermissions, stampCreator } from '@/lib/permissions';

const EMPTY = {
  text: '',
  textHtml: '',
  type: 'mc',
  question_type: 'single_choice',
  options: ['', ''],
  optionRationales: ['', ''],
  correctTexts: [],
  scale_config: {},
  is_graded: false,
  rating_target: '',
  group: '',
  tags: [],
  general_rationale: '',
  default_points: 1,
  default_time_limit_sec: 0,
  visible_to_admins: true,
};

function useDebounced(value, delay = 250) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), delay);
    return () => clearTimeout(t);
  }, [value, delay]);
  return v;
}

export default function QuestionBank() {
  const [trainers] = useSyncedCollection('Trainer', []);
  const { isSuperAdmin, canSeeItem } = usePermissions();
  const [questions, setQuestions] = useSyncedCollection('Question', []);
  const [sets, setSets] = useSyncedCollection('QuestionSet', []);
  const [editing, setEditing] = useState(null);
  const [filter, setFilter] = useState('all');
  const [tab, setTab] = useState('questions');
  const [setEditor, setSetEditor] = useState(null);
  const { toast } = useToast();
  const fileRef = useRef(null);
  const [importing, setImporting] = useState(false);
  const [groupFilter, setGroupFilter] = useState('all');
  const [tagFilter, setTagFilter] = useState('all');
  const [selected, setSelected] = useState([]);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebounced(search);

  const allTags = useMemo(() => Array.from(new Set(questions.flatMap((q) => q.tags || []))).sort(), [questions]);
  const groups = useMemo(() => Array.from(new Set(questions.map((q) => q.group).filter(Boolean))).sort(), [questions]);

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

  const openNew = () =>
    setEditing({ ...EMPTY, authorTrainerName: trainers[0]?.name || '', id: null });
  const openEdit = (q) => {
    const n = normalizeQuestion(q);
    const opts = n.options || [];
    const rating = isRatingType(n.question_type);
    setEditing({
      ...n,
      options: rating ? [] : (opts.length ? opts.map((o) => o.text) : ['', '']),
      optionRationales: rating ? [] : (opts.length ? opts.map((o) => o.option_rationale || '') : ['', '']),
      correctTexts: rating ? [] : opts.filter((o) => o.is_correct).map((o) => o.text),
      scale_config: rating ? (n.scale_config && Object.keys(n.scale_config).length ? n.scale_config : defaultScaleConfig(n.question_type)) : {},
      is_graded: rating ? !!n.is_graded : false,
      rating_target: rating ? (n.rating_target ?? '') : '',
      textHtml: n.textHtml || (n.text ? `<p>${escapeHtml(n.text)}</p>` : ''),
      tags: n.tags || [],
      general_rationale: n.general_rationale || '',
      default_points: n.default_points ?? 1,
      default_time_limit_sec: n.default_time_limit_sec || 0,
      visible_to_admins: n.visible_to_admins !== false,
    });
  };

  const saveQuestion = () => {
    const rawHtml = sanitizeHtml(editing.textHtml || '');
    const text = stripHtml(rawHtml).trim();
    if (!text) return;
    const isRich = /<(img|strong|em|u|s|b|i|ol|ul|li)\b/i.test(rawHtml);
    const textHtml = isRich ? rawHtml : '';

    const rating = isRatingType(editing.question_type);
    const isIdentification = editing.question_type === 'identification';
    const optionTexts = rating || isIdentification ? [] : editing.options.map((o) => o.trim()).filter(Boolean);
    const rationales = rating || isIdentification ? [] : (editing.optionRationales || []).slice(0, optionTexts.length);
    while (rationales.length < optionTexts.length) rationales.push('');
    const options = buildOptionObjects(optionTexts, editing.correctTexts, rationales);
    const correctAnswer = rating
      ? (editing.is_graded ? ratingTargetLabel({ question_type: editing.question_type, scale_config: editing.scale_config, rating_target: editing.rating_target }) : '')
      : (options.find((o) => o.is_correct)?.text || '');
    const group = (editing.group || '').trim();
    const tags = (editing.tags || []).map((t) => String(t).trim()).filter(Boolean);
    const now = new Date().toISOString();
    const type = rating ? 'rating' : (isIdentification || !options.length ? 'essay' : 'mc');
    const question_type = editing.question_type || inferQuestionType({ type, options });

    const ratingFields = rating
      ? {
          scale_config: editing.scale_config && Object.keys(editing.scale_config).length ? editing.scale_config : defaultScaleConfig(editing.question_type),
          is_graded: !!editing.is_graded,
          rating_target: editing.is_graded ? Number(editing.rating_target) || 0 : 0,
        }
      : { scale_config: {}, is_graded: false, rating_target: 0 };

    const base = {
      text,
      textHtml,
      type,
      question_type,
      options,
      correctAnswer,
      tags,
      general_rationale: editing.general_rationale || '',
      default_points: Number(editing.default_points) || 1,
      default_time_limit_sec: Number(editing.default_time_limit_sec) || 0,
      group,
      authorTrainerName: editing.authorTrainerName || 'Unknown',
      ...ratingFields,
    };

    const ownership = {
      visible_to_admins: editing.visible_to_admins !== false,
    };
    if (editing.id) {
      setQuestions((prev) => prev.map((q) => (q.id === editing.id ? { ...q, ...base, ...ownership, lastModifiedAt: now } : q)));
    } else {
      setQuestions((prev) => [...prev, stampCreator({ id: uid(), ...base, ...ownership, createdAt: now, lastModifiedAt: now })]);
    }
    setEditing(null);
  };

  const deleteQuestion = (id) => {
    setQuestions(questions.filter((q) => q.id !== id));
    setSets(sets.map((s) => ({ ...s, questionIds: s.questionIds.filter((qid) => qid !== id) })));
  };

  const filtered = useMemo(() => {
    const f = debouncedSearch.trim().toLowerCase();
    return questions.filter((q) => {
      if (!canSeeItem(q)) return false;
      if (filter !== 'all' && q.type !== filter) return false;
      if (groupFilter !== 'all' && (q.group || '') !== groupFilter) return false;
      if (tagFilter !== 'all' && !(q.tags || []).includes(tagFilter)) return false;
      if (!f) return true;
      return (
        (q.text || '').toLowerCase().includes(f) ||
        (q.group || '').toLowerCase().includes(f) ||
        (q.authorTrainerName || '').toLowerCase().includes(f) ||
        (q.tags || []).some((t) => t.toLowerCase().includes(f))
      );
    });
  }, [questions, filter, groupFilter, tagFilter, debouncedSearch]);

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
          <p className="text-muted-foreground mt-1 text-sm">Shared repository — every item shows its author.</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <button onClick={downloadQuestionTemplate} className="inline-flex items-center gap-2 rounded-xl glass px-4 py-2.5 text-sm font-medium hover:bg-foreground/10 transition">
            <FileDown className="h-4 w-4 text-primary" /> Template
          </button>
          <button onClick={onImportClick} disabled={importing} className="inline-flex items-center gap-2 rounded-xl glass px-4 py-2.5 text-sm font-medium hover:bg-foreground/10 transition disabled:opacity-50">
            <Upload className="h-4 w-4 text-accent2" /> {importing ? 'Importing…' : 'Import Excel'}
          </button>
          <button onClick={openNew} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-accent2 text-primary-foreground font-semibold px-4 py-2.5 hover:opacity-90 transition">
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
            <div className="flex items-center gap-1.5 flex-1 min-w-[200px] glass rounded-xl px-3 py-1.5">
              <Search className="h-4 w-4 text-muted-foreground" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search questions, tags, author…" className="bg-transparent flex-1 outline-none text-sm" />
            </div>
            {['all', 'mc', 'essay', 'rating'].map((f) => (
              <button key={f} onClick={() => setFilter(f)} className={`rounded-lg px-3 py-1.5 text-sm transition ${filter === f ? 'bg-foreground/10 text-foreground' : 'text-muted-foreground hover:bg-foreground/5'}`}>
                {f === 'all' ? 'All' : f === 'mc' ? 'MC' : f === 'essay' ? 'Essay' : 'Rating'}
              </button>
            ))}
            {groups.length > 0 && (
              <select value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)} className="glass-input rounded-lg px-3 py-1.5 text-sm">
                <option value="all">All groups</option>
                {groups.map((g) => <option key={g} value={g}>{g}</option>)}
              </select>
            )}
            {allTags.length > 0 && (
              <select value={tagFilter} onChange={(e) => setTagFilter(e.target.value)} className="glass-input rounded-lg px-3 py-1.5 text-sm">
                <option value="all">All tags</option>
                {allTags.map((t) => <option key={t} value={t}>#{t}</option>)}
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
            {filtered.map((q) => {
              const n = normalizeQuestion(q);
              const isEssay = n.type === 'essay';
              const isRating = n.type === 'rating';
              return (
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
                      <span className={`text-[10px] font-semibold px-2 py-1 rounded-full ${isEssay ? 'bg-accent2/15 text-accent2' : 'bg-primary/15 text-primary'}`}>
                        {QUESTION_TYPE_LABELS[n.question_type] || (isEssay ? 'Essay' : 'MC')}
                      </span>
                      {n.group && <span className="text-[10px] font-semibold px-2 py-1 rounded-full bg-foreground/10 text-muted-foreground">{n.group}</span>}
                      {isSuperAdmin && q.visible_to_admins === false && <span className="text-[10px] font-semibold px-2 py-1 rounded-full bg-foreground/15 text-muted-foreground flex items-center gap-1"><EyeOff className="h-2.5 w-2.5" /> Private</span>}
                      {(n.tags || []).slice(0, 3).map((t) => (
                        <span key={t} className="text-[10px] font-semibold px-2 py-1 rounded-full bg-primary/10 text-primary">#{t}</span>
                      ))}
                    </div>
                    <div className="flex gap-1">
                      <button onClick={() => openEdit(q)} className="rounded-lg p-1.5 hover:bg-foreground/10 text-muted-foreground hover:text-primary transition"><Pencil className="h-3.5 w-3.5" /></button>
                      <button onClick={() => deleteQuestion(q.id)} className="rounded-lg p-1.5 hover:bg-foreground/10 text-muted-foreground hover:text-destructive transition"><Trash2 className="h-3.5 w-3.5" /></button>
                    </div>
                  </div>
                  {n.textHtml ? (
                    <div className="mt-3"><RichText html={n.textHtml} variant="card" /></div>
                  ) : (
                    <p className="mt-3 font-medium leading-snug">{n.text}</p>
                  )}
                  {n.type === 'mc' && n.options.length > 0 && (
                    <div className="mt-3 space-y-1.5">
                      {n.options.map((o, i) => (
                        <div key={o.id || i} className={`text-sm px-2.5 py-1.5 rounded-lg flex items-center gap-2 ${o.is_correct ? 'bg-accent2/10 text-accent2' : 'text-muted-foreground'}`}>
                          {o.is_correct ? <Check className="h-3.5 w-3.5" /> : <span className="h-1.5 w-1.5 rounded-full bg-muted-foreground/50" />}
                          {o.text}
                        </div>
                      ))}
                    </div>
                  )}
                  {isRating && (
                    <div className="mt-3 flex items-center gap-2 flex-wrap">
                      <span className="text-xs font-medium px-2.5 py-1 rounded-lg bg-foreground/5 text-muted-foreground">{scaleSummary(n)}</span>
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${n.is_graded ? 'bg-accent2/15 text-accent2' : 'bg-foreground/10 text-muted-foreground'}`}>
                        {n.is_graded ? `Graded · ${ratingTargetLabel(n) || 'set target'}` : 'Survey · ungraded'}
                      </span>
                    </div>
                  )}
                  <div className="mt-auto pt-3 text-xs text-muted-foreground flex items-center gap-1.5 flex-wrap">
                    <PenLine className="h-3 w-3" /> {n.authorTrainerName || 'Unknown'} · {new Date(n.lastModifiedAt || n.createdAt).toLocaleDateString()}
                    {n.default_points != null && <span className="ml-auto">· {n.default_points}pt{n.default_time_limit_sec ? ` · ${n.default_time_limit_sec}s` : ''}</span>}
                  </div>
                </GlassCard>
              );
            })}
            {filtered.length === 0 && (
              <GlassCard className="p-10 text-center text-muted-foreground md:col-span-2">
                <Library className="h-8 w-8 mx-auto mb-3 opacity-40" />
                No questions match your filters.
              </GlassCard>
            )}
          </div>
        </>
      )}

      {tab === 'sets' && <SetsTab sets={sets} setSets={setSets} questions={questions} editor={setSetEditor} setEditor={setSetEditor} />}

      {editing && <QuestionEditor editing={editing} setEditing={setEditing} trainers={trainers} groups={groups} onSave={saveQuestion} />}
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

const SET_STEPS = [
  { n: 1, label: 'Name' },
  { n: 2, label: 'Pick Questions' },
  { n: 3, label: 'Save' },
];

function SetStepIndicator({ activeStep, nameFilled, hasSelection }) {
  const state = (n) => {
    if (n < activeStep) return 'done';
    if (n === activeStep) return 'active';
    return 'todo';
  };
  return (
    <div className="flex items-center gap-1.5">
      {SET_STEPS.map((s, i) => {
        const st = state(s.n);
        const done = s.n === 1 ? nameFilled : s.n === 2 ? hasSelection : st === 'done';
        return (
          <div key={s.n} className="flex items-center gap-1.5 flex-1">
            <div className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-medium transition flex-1 ${
              st === 'active' ? 'bg-primary/15 text-primary border border-primary/30' : st === 'done' ? 'bg-accent2/10 text-accent2' : 'bg-foreground/5 text-muted-foreground border border-transparent'
            }`}>
              <span className={`h-5 w-5 rounded-full flex items-center justify-center text-[11px] font-bold ${
                st === 'active' ? 'bg-primary text-primary-foreground' : done ? 'bg-accent2 text-primary-foreground' : 'bg-foreground/15 text-muted-foreground'
              }`}>
                {done ? <Check className="h-3 w-3" /> : s.n}
              </span>
              <span className="truncate">{s.label}</span>
            </div>
            {i < SET_STEPS.length - 1 && <div className={`h-px w-4 shrink-0 ${st === 'done' ? 'bg-accent2/40' : 'bg-foreground/15'}`} />}
          </div>
        );
      })}
    </div>
  );
}

function SetsTab({ sets, setSets, questions, editor, setEditor }) {
  const { canSeeItem } = usePermissions();
  const [name, setName] = useState('');
  const [selected, setSelected] = useState([]);
  const [filter, setFilter] = useState('');
  const [groupFilter, setGroupFilter] = useState('all');
  const groups = Array.from(new Set(questions.map((q) => q.group).filter(Boolean))).sort();

  const filtered = questions.filter((q) => {
    if (!canSeeItem(q)) return false;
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

  const [saving, setSaving] = useState(false);
  const openNew = () => { setName(''); setSelected([]); setSaving(false); setEditor({ id: null }); };
  const openEdit = (s) => { setName(s.name); setSelected([...s.questionIds]); setSaving(false); setEditor({ id: s.id }); };

  const nameFilled = name.trim().length > 0;
  const hasSelection = selected.length > 0;
  const activeStep = !nameFilled ? 1 : !hasSelection ? 2 : 3;
  const canSave = nameFilled && hasSelection && !saving;

  const save = () => {
    if (saving) return;
    const trimmed = name.trim();
    if (!trimmed || selected.length === 0) return;
    setSaving(true);
    if (editor.id) {
      setSets((prev) => prev.map((s) => (s.id === editor.id ? { ...s, name: trimmed, questionIds: selected } : s)));
    } else {
      setSets((prev) => [...prev, { id: uid(), name: trimmed, questionIds: selected, createdAt: new Date().toISOString() }]);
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
                  <button onClick={() => openEdit(s)} className="rounded-lg p-1.5 hover:bg-foreground/10 text-muted-foreground hover:text-primary transition"><Pencil className="h-3.5 w-3.5" /></button>
                  <button onClick={() => setSets(sets.filter((x) => x.id !== s.id))} className="rounded-lg p-1.5 hover:bg-foreground/10 text-muted-foreground hover:text-destructive transition"><Trash2 className="h-3.5 w-3.5" /></button>
                </div>
              </div>
              <p className="font-display font-bold text-lg mt-3">{s.name}</p>
              <p className="text-xs text-muted-foreground mt-1 flex items-center gap-1.5"><ListChecks className="h-3 w-3" /> {s.questionIds.length} questions</p>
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
        <button onClick={() => setEditor(null)} className="rounded-lg p-2 hover:bg-foreground/10 transition"><X className="h-4 w-4" /></button>
      </div>
      <SetStepIndicator activeStep={activeStep} nameFilled={nameFilled} hasSelection={hasSelection} />
      <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Set name (e.g. Module 1 Review)" className="glass-input w-full px-4 py-2.5 mb-4 mt-4" />
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <input value={filter} onChange={(e) => setFilter(e.target.value)} placeholder="Filter questions…" className="glass-input flex-1 min-w-[160px] px-3 py-2 text-sm" />
        <select value={groupFilter} onChange={(e) => setGroupFilter(e.target.value)} className="glass-input rounded-lg px-3 py-2 text-sm">
          <option value="all">All groups</option>
          {groups.map((g) => <option key={g} value={g}>{g}</option>)}
        </select>
        <button onClick={selectAllFiltered} className="rounded-lg bg-foreground/10 hover:bg-foreground/15 transition px-3 py-2 text-xs font-medium">Select all</button>
        <button onClick={clearAll} className="rounded-lg bg-foreground/10 hover:bg-foreground/15 transition px-3 py-2 text-xs font-medium">Clear</button>
        <span className="text-xs text-muted-foreground ml-auto">{selected.length} selected</span>
      </div>
      <div className="space-y-2 max-h-80 overflow-y-auto pr-1">
        {filtered.length === 0 && <p className="text-center text-sm text-muted-foreground py-8">No questions match your filter.</p>}
        {filtered.map((q) => {
          const on = selected.includes(q.id);
          return (
            <button key={q.id} onClick={() => setSelected(on ? selected.filter((x) => x !== q.id) : [...selected, q.id])} className={`w-full text-left rounded-xl border px-4 py-3 flex items-start gap-3 transition ${on ? 'border-accent2 bg-accent2/10' : 'border-foreground/10 bg-foreground/5 hover:border-white/20'}`}>
              <div className={`h-5 w-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${on ? 'border-accent2 bg-accent2 text-primary-foreground' : 'border-white/20'}`}>{on && <Check className="h-3.5 w-3.5" />}</div>
              <div>
                <p className="text-sm font-medium leading-snug">{q.text}</p>
                {q.group && <p className="text-[11px] text-primary mt-0.5">{q.group}</p>}
                <p className="text-xs text-muted-foreground mt-0.5">{q.type === 'essay' ? 'Essay' : q.type === 'rating' ? 'Rating' : 'MC'} · {q.authorTrainerName}</p>
              </div>
            </button>
          );
        })}
      </div>
      <div className="flex justify-end gap-2 mt-5">
        <button onClick={() => setEditor(null)} className="rounded-xl glass px-4 py-2.5 text-sm hover:bg-foreground/10 transition">Cancel</button>
        <button onClick={save} disabled={!canSave} className="rounded-xl bg-gradient-to-r from-primary to-accent2 text-primary-foreground font-semibold px-5 py-2.5 hover:opacity-90 disabled:opacity-40 disabled:cursor-not-allowed transition">{saving ? 'Saving…' : 'Save Set'}</button>
      </div>
    </GlassCard>
  );
}

function QuestionEditor({ editing, setEditing, trainers, groups = [], onSave }) {
  const isIdentification = editing.question_type === 'identification';
  const isRating = isRatingType(editing.question_type);
  const hasOptions = !isIdentification && !isRating;
  const { isSuperAdmin } = usePermissions();

  const setOption = (i, val) => {
    const options = [...editing.options];
    options[i] = val;
    setEditing({ ...editing, options });
  };
  const addOption = () => {
    if (editing.options.length >= 6) return;
    setEditing({ ...editing, options: [...editing.options, ''], optionRationales: [...(editing.optionRationales || []), ''] });
  };
  const removeOption = (i) => {
    if (editing.options.length <= 2) return;
    const options = editing.options.filter((_, idx) => idx !== i);
    const optionRationales = (editing.optionRationales || []).filter((_, idx) => idx !== i);
    const removedText = editing.options[i];
    const correctTexts = editing.correctTexts.filter((t) => t !== removedText);
    setEditing({ ...editing, options, optionRationales, correctTexts });
  };
  const toggleCorrect = (i) => {
    const text = (editing.options[i] || '').trim();
    if (!text) return;
    const isMultiple = editing.question_type === 'multiple_choice';
    let correctTexts;
    if (editing.correctTexts.includes(text)) {
      correctTexts = editing.correctTexts.filter((t) => t !== text);
    } else if (isMultiple) {
      correctTexts = [...editing.correctTexts, text];
    } else {
      correctTexts = [text];
    }
    setEditing({ ...editing, correctTexts });
  };
  const setRationale = (i, val) => {
    const optionRationales = [...(editing.optionRationales || [])];
    optionRationales[i] = val;
    setEditing({ ...editing, optionRationales });
  };
  const setTags = (val) => setEditing({ ...editing, tags: val.split(',').map((t) => t.trim()).filter(Boolean) });

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in" onClick={() => setEditing(null)}>
      <GlassCard strong className="p-6 w-full max-w-2xl max-h-[90vh] overflow-y-auto animate-pop" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-display font-bold text-xl">{editing.id ? 'Edit Question' : 'New Question'}</h2>
          <button onClick={() => setEditing(null)} className="rounded-lg p-2 hover:bg-foreground/10 transition"><X className="h-4 w-4" /></button>
        </div>

        <div className="space-y-4">
          <div>
            <label className="text-sm text-muted-foreground">Question Text <span className="text-xs text-muted-foreground/70">— paste an image or use the image icon to upload inline</span></label>
            <div className="mt-1">
              <RichTextEditor value={editing.textHtml || ''} onChange={(v) => setEditing({ ...editing, textHtml: v, text: stripHtml(v) })} placeholder="Type the question..." />
            </div>
          </div>

          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="text-sm text-muted-foreground">Question Type</label>
              <select
                value={editing.question_type}
                onChange={(e) => {
                  const qt = e.target.value;
                  const next = { ...editing, question_type: qt };
                  if (isRatingType(qt)) {
                    next.type = 'rating';
                    next.options = [];
                    next.optionRationales = [];
                    next.correctTexts = [];
                    if (!next.scale_config || !Object.keys(next.scale_config).length) next.scale_config = defaultScaleConfig(qt);
                    if (next.is_graded === undefined) next.is_graded = false;
                  } else if (qt === 'identification') {
                    next.type = 'essay';
                    next.options = []; next.optionRationales = []; next.correctTexts = [];
                    next.scale_config = {}; next.is_graded = false; next.rating_target = '';
                  } else {
                    next.type = 'mc';
                    if (!editing.options || !editing.options.length) { next.options = ['', '']; next.optionRationales = ['', '']; }
                    next.scale_config = {}; next.is_graded = false; next.rating_target = '';
                    if (qt !== 'multiple_choice' && next.correctTexts.length > 1) next.correctTexts = next.correctTexts.slice(0, 1);
                  }
                  setEditing(next);
                }}
                className="glass-input w-full px-4 py-2.5 mt-1"
              >
                {Object.entries(QUESTION_TYPE_LABELS).map(([v, l]) => <option key={v} value={v}>{l}</option>)}
              </select>
            </div>
            <div>
              <label className="text-sm text-muted-foreground">Author (Trainer)</label>
              <select value={editing.authorTrainerName} onChange={(e) => setEditing({ ...editing, authorTrainerName: e.target.value })} className="glass-input w-full px-4 py-2.5 mt-1">
                <option value="">Select trainer</option>
                {trainers.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
              </select>
            </div>
          </div>

          <div className="grid sm:grid-cols-3 gap-4">
            <div>
              <label className="text-sm text-muted-foreground">Group / Tag</label>
              <input list="qb-groups" value={editing.group || ''} onChange={(e) => setEditing({ ...editing, group: e.target.value })} placeholder="e.g. Science" className="glass-input w-full px-4 py-2.5 mt-1" />
              <datalist id="qb-groups">{groups.map((g) => <option key={g} value={g} />)}</datalist>
            </div>
            <div>
              <label className="text-sm text-muted-foreground">Default points</label>
              <input type="number" min={0} step={0.5} value={editing.default_points} onChange={(e) => setEditing({ ...editing, default_points: e.target.value })} className="glass-input w-full px-4 py-2.5 mt-1" />
            </div>
            <div>
              <label className="text-sm text-muted-foreground">Default time (sec)</label>
              <input type="number" min={0} value={editing.default_time_limit_sec} onChange={(e) => setEditing({ ...editing, default_time_limit_sec: e.target.value })} placeholder="0 = none" className="glass-input w-full px-4 py-2.5 mt-1" />
            </div>
          </div>

          <div>
            <label className="text-sm text-muted-foreground flex items-center gap-1.5"><Tag className="h-3.5 w-3.5" /> Tags <span className="text-xs text-muted-foreground/70">— comma separated</span></label>
            <input value={(editing.tags || []).join(', ')} onChange={(e) => setTags(e.target.value)} placeholder="e.g. recall, module-1" className="glass-input w-full px-4 py-2.5 mt-1" />
          </div>

          {hasOptions && (
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-sm text-muted-foreground">Options ({editing.options.length}/6) — tap a letter to mark correct</label>
                {editing.options.length < 6 && (
                  <button onClick={addOption} className="text-xs text-primary hover:underline flex items-center gap-1"><Plus className="h-3 w-3" /> Add option</button>
                )}
              </div>
              <div className="space-y-2">
                {editing.options.map((o, i) => (
                  <OptionRow
                    key={i}
                    index={i}
                    value={o}
                    rationale={editing.optionRationales?.[i] || ''}
                    isCorrect={editing.correctTexts.includes((o || '').trim())}
                    canRemove={editing.options.length > 2}
                    canMulti={editing.question_type === 'multiple_choice'}
                    onChange={(v) => setOption(i, v)}
                    onRationale={(v) => setRationale(i, v)}
                    onToggleCorrect={() => toggleCorrect(i)}
                    onRemove={() => removeOption(i)}
                  />
                ))}
              </div>
              <p className="text-xs text-muted-foreground mt-2">
                {editing.correctTexts.length ? `Correct: ${editing.correctTexts.join(', ')}` : 'No correct answer set.'}
                {editing.question_type === 'multiple_choice' && ' · Multiple correct allowed.'}
              </p>
            </div>
          )}
          {isIdentification && (
            <div className="glass rounded-xl p-4 border-l-4 border-l-accent2 text-sm text-muted-foreground">
              Identification questions are answered in free text — no answer key required. They are excluded from auto-graded tests.
            </div>
          )}
          {isRating && <RatingEditor editing={editing} setEditing={setEditing} />}

          <div>
            <label className="text-sm text-muted-foreground">General Rationale (shown after answering when review is enabled)</label>
            <div className="mt-1">
              <RichTextEditor value={editing.general_rationale || ''} onChange={(v) => setEditing({ ...editing, general_rationale: v })} placeholder="Explain why the correct answer is correct…" />
            </div>
          </div>
        </div>

        {isSuperAdmin && (
          <div className="pt-2">
            <VisibilityToggle value={editing.visible_to_admins !== false} onChange={(v) => setEditing({ ...editing, visible_to_admins: v })} />
          </div>
        )}

        <div className="flex justify-end gap-2 mt-6">
          <button onClick={() => setEditing(null)} className="rounded-xl glass px-4 py-2.5 text-sm hover:bg-foreground/10 transition">Cancel</button>
          <button onClick={onSave} className="rounded-xl bg-gradient-to-r from-primary to-accent2 text-primary-foreground font-semibold px-5 py-2.5 hover:opacity-90 transition">Save Question</button>
        </div>
      </GlassCard>
    </div>
  );
}

function OptionRow({ index, value, rationale, isCorrect, canRemove, canMulti, onChange, onRationale, onToggleCorrect, onRemove }) {
  const [showRationale, setShowRationale] = useState(false);
  return (
    <div className="rounded-xl border border-foreground/10 bg-foreground/[0.02] p-2">
      <div className="flex items-center gap-2">
        <button
          onClick={onToggleCorrect}
          className={`h-9 w-9 shrink-0 rounded-lg border flex items-center justify-center transition ${isCorrect ? 'border-accent2 bg-accent2/20 text-accent2' : 'border-foreground/15 text-muted-foreground hover:border-accent2/50'}`}
          title={canMulti ? 'Toggle correct' : 'Mark as correct'}
        >
          {String.fromCharCode(65 + index)}
        </button>
        <input value={value} onChange={(e) => onChange(e.target.value)} placeholder={`Option ${String.fromCharCode(65 + index)}`} className="glass-input flex-1 px-4 py-2.5" />
        {canRemove && (
          <button onClick={onRemove} className="rounded-lg p-2 hover:bg-foreground/10 text-muted-foreground hover:text-destructive transition"><X className="h-4 w-4" /></button>
        )}
      </div>
      <button onClick={() => setShowRationale((v) => !v)} className="mt-1.5 ml-12 text-xs text-muted-foreground hover:text-primary flex items-center gap-1 transition">
        {showRationale ? <ChevronDown className="h-3 w-3" /> : <ChevronRight className="h-3 w-3" />} Option rationale
      </button>
      {showRationale && (
        <input
          value={rationale}
          onChange={(e) => onRationale(e.target.value)}
          placeholder="Why this option is right/wrong…"
          className="glass-input w-full px-4 py-2 mt-1.5 ml-12 max-w-[calc(100%-3rem)] text-sm"
        />
      )}
    </div>
  );
}