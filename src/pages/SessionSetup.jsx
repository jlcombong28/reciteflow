import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Settings2, Users, ClipboardPaste, Library, Clock, Layers, Check, X, Play, User, Calendar, Palette } from 'lucide-react';
import GlassCard from '@/components/GlassCard';
import SessionColorPicker from '@/components/SessionColorPicker';
import { useSyncedCollection } from '@/lib/cloudData';
import { uid } from '@/lib/seed';
import { parseRoster } from '@/lib/export';
import { isRatingType } from '@/lib/questionMeta';
import VisibilityToggle from '@/components/VisibilityToggle';
import { usePermissions, stampCreator } from '@/lib/permissions';

export default function SessionSetup() {
  const navigate = useNavigate();
  const { isSuperAdmin, canSeeItem } = usePermissions();
  const [trainers] = useSyncedCollection('Trainer', []);
  const [questions] = useSyncedCollection('Question', []);
  const [sets] = useSyncedCollection('QuestionSet', []);
  const [sessions, setSessions] = useSyncedCollection('Session', []);

  const [trainerName, setTrainerName] = useState(trainers[0]?.name || '');
  const [batchName, setBatchName] = useState('');
  const [batchCode, setBatchCode] = useState('');
  const [datetime, setDatetime] = useState(new Date().toISOString().slice(0, 16));
  const [rosterText, setRosterText] = useState('');
  const [participants, setParticipants] = useState([]);
  const [manualName, setManualName] = useState('');
  const [selectedIds, setSelectedIds] = useState([]);
  const [timerEnabled, setTimerEnabled] = useState(true);
  const [timerDuration, setTimerDuration] = useState(30);
  const [color, setColor] = useState('');
  const [visible, setVisible] = useState(true);
  const [error, setError] = useState('');

  const parseBulk = () => {
    const parsed = parseRoster(rosterText);
    const existing = new Set(participants.map((p) => p.toLowerCase()));
    const merged = [...participants];
    for (const name of parsed) {
      if (!existing.has(name.toLowerCase())) {
        merged.push(name);
        existing.add(name.toLowerCase());
      }
    }
    setParticipants(merged);
    setRosterText('');
  };

  const addManual = () => {
    const trimmed = manualName.trim();
    if (!trimmed) return;
    if (participants.some((p) => p.toLowerCase() === trimmed.toLowerCase())) {
      setManualName('');
      return;
    }
    setParticipants([...participants, trimmed]);
    setManualName('');
  };

  const removeParticipant = (name) => setParticipants(participants.filter((p) => p !== name));

  const toggleQuestion = (id) =>
    setSelectedIds(selectedIds.includes(id) ? selectedIds.filter((x) => x !== id) : [...selectedIds, id]);

  const addSet = (setId) => {
    const set = sets.find((s) => s.id === setId);
    if (!set) return;
    const merged = [...selectedIds];
    set.questionIds.forEach((qid) => {
      const q = questions.find((x) => x.id === qid);
      if (q && isRatingType(q.question_type)) return; // rating types are Test Simulator only
      if (!merged.includes(qid)) merged.push(qid);
    });
    setSelectedIds(merged);
  };

  const startSession = () => {
    if (!trainerName) return setError('Please select a trainer.');
    if (!batchName.trim()) return setError('Batch name is required.');
    if (participants.length === 0) return setError('Add at least one participant.');
    if (selectedIds.length === 0) return setError('Select at least one question.');
    setError('');

    const id = uid();
    const session = stampCreator({
      id,
      trainerName,
      batchName: batchName.trim(),
      batchCode: batchCode.trim(),
      datetime,
      color,
      participantNames: participants,
      questionIds: selectedIds,
      timerEnabled,
      timerDuration: Number(timerDuration) || 30,
      status: 'active',
      records: [],
      createdAt: new Date().toISOString(),
      visible_to_admins: visible,
    });
    setSessions([...sessions, session]);
    navigate(`/live/${id}`);
  };

  const selectedQuestions = questions.filter((q) => selectedIds.includes(q.id));

  return (
    <div className="space-y-6">
      <div>
        <h1 className="font-display font-extrabold text-2xl md:text-3xl tracking-tight">Session Setup</h1>
        <p className="text-muted-foreground mt-1 text-sm">Configure the room in under a minute, then go live.</p>
      </div>

      {/* Step 1: Session meta */}
      <GlassCard className="p-6">
        <StepHeader n={1} icon={Settings2} title="Session Details" />
        <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-4">
          <Field label="Trainer" icon={User}>
            <select value={trainerName} onChange={(e) => setTrainerName(e.target.value)} className="glass-input w-full px-4 py-2.5">
              <option value="">Select trainer</option>
              {trainers.map((t) => (
                <option key={t.id} value={t.name}>{t.name}</option>
              ))}
            </select>
          </Field>
          <Field label="Batch Name" icon={Layers}>
            <input value={batchName} onChange={(e) => setBatchName(e.target.value)} placeholder="e.g. Cohort Alpha" className="glass-input w-full px-4 py-2.5" />
          </Field>
          <Field label="Batch Code">
            <input value={batchCode} onChange={(e) => setBatchCode(e.target.value)} placeholder="e.g. CA-2026" className="glass-input w-full px-4 py-2.5" />
          </Field>
          <Field label="Date & Time" icon={Calendar}>
            <input type="datetime-local" value={datetime} onChange={(e) => setDatetime(e.target.value)} className="glass-input w-full px-4 py-2.5" />
          </Field>
        </div>
        <div className="mt-4">
          <label className="text-sm text-muted-foreground flex items-center gap-1.5 mb-2"><Palette className="h-3.5 w-3.5" /> Card Color</label>
          <SessionColorPicker value={color} onChange={setColor} />
        </div>
      </GlassCard>

      {/* Step 2: Roster */}
      <GlassCard className="p-6">
        <StepHeader n={2} icon={Users} title={`Participant Roster (${participants.length})`} />
        <div className="grid lg:grid-cols-2 gap-5 mt-4">
          <div>
            <label className="text-sm text-muted-foreground flex items-center gap-1.5 mb-2">
              <ClipboardPaste className="h-3.5 w-3.5" /> Bulk paste from Excel / Sheets
            </label>
            <textarea
              value={rosterText}
              onChange={(e) => setRosterText(e.target.value)}
              placeholder={'Paste names here...\nOne per line or comma-separated'}
              rows={6}
              className="glass-input w-full px-4 py-2.5 resize-none text-sm"
            />
            <button
              onClick={parseBulk}
              disabled={!rosterText.trim()}
              className="mt-2 rounded-xl bg-foreground/10 hover:bg-foreground/15 disabled:opacity-40 transition px-4 py-2 text-sm font-medium"
            >
              Parse & Add
            </button>
          </div>
          <div>
            <label className="text-sm text-muted-foreground mb-2 block">Add single entry</label>
            <div className="flex gap-2">
              <input
                value={manualName}
                onChange={(e) => setManualName(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && addManual()}
                placeholder="Participant name"
                className="glass-input flex-1 px-4 py-2.5"
              />
              <button onClick={addManual} className="rounded-xl bg-foreground/10 hover:bg-foreground/15 transition px-4 py-2.5 text-sm font-medium">Add</button>
            </div>
            <div className="mt-3 flex flex-wrap gap-1.5 max-h-44 overflow-y-auto">
              {participants.length === 0 ? (
                <p className="text-sm text-muted-foreground">No participants yet.</p>
              ) : (
                participants.map((p) => (
                  <span key={p} className="inline-flex items-center gap-1.5 rounded-full bg-foreground/5 border border-foreground/10 pl-3 pr-1.5 py-1 text-sm">
                    {p}
                    <button onClick={() => removeParticipant(p)} className="rounded-full hover:bg-foreground/10 p-0.5">
                      <X className="h-3 w-3 text-muted-foreground" />
                    </button>
                  </span>
                ))
              )}
            </div>
          </div>
        </div>
      </GlassCard>

      {/* Step 3: Questions */}
      <GlassCard className="p-6">
        <StepHeader n={3} icon={Library} title={`Question Selector (${selectedIds.length} selected)`} />

        <div className="flex flex-wrap gap-2 mt-4 mb-4">
          <span className="text-xs text-muted-foreground self-center">1-click sets:</span>
          {sets.length === 0 && <span className="text-xs text-muted-foreground">No sets available.</span>}
          {sets.map((s) => (
            <button
              key={s.id}
              onClick={() => addSet(s.id)}
              className="inline-flex items-center gap-1.5 rounded-lg bg-accent2/10 border border-accent2/30 text-accent2 px-3 py-1.5 text-xs font-medium hover:bg-accent2/20 transition"
            >
              <Layers className="h-3 w-3" /> {s.name} <span className="opacity-70">({s.questionIds.length})</span>
            </button>
          ))}
        </div>

        <div className="space-y-2 max-h-72 overflow-y-auto pr-1">
          {questions.filter((q) => !isRatingType(q.question_type) && canSeeItem(q)).map((q) => {
            const on = selectedIds.includes(q.id);
            return (
              <button
                key={q.id}
                onClick={() => toggleQuestion(q.id)}
                className={`w-full text-left rounded-xl border px-4 py-3 flex items-start gap-3 transition ${on ? 'border-primary bg-primary/10' : 'border-foreground/10 bg-foreground/5 hover:border-foreground/20'}`}
              >
                <div className={`h-5 w-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${on ? 'border-primary bg-primary text-primary-foreground' : 'border-foreground/20'}`}>
                  {on && <Check className="h-3.5 w-3.5" />}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-medium leading-snug">{q.text}</p>
                  <p className="text-xs text-muted-foreground mt-0.5">{q.type === 'essay' ? 'Essay' : (q.options || []).length === 2 ? 'True/False' : 'MC'} \u00b7 {q.authorTrainerName}</p>
                </div>
              </button>
            );
          })}
        </div>
      </GlassCard>

      {/* Step 4: Timer */}
      <GlassCard className="p-6">
        <StepHeader n={4} icon={Clock} title="Timer Configuration" />
        <div className="flex flex-wrap items-center gap-6 mt-4">
          <label className="flex items-center gap-3 cursor-pointer">
            <button
              onClick={() => setTimerEnabled(!timerEnabled)}
              className={`relative h-7 w-12 rounded-full transition ${timerEnabled ? 'bg-accent2' : 'bg-foreground/15'}`}
            >
              <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-foreground transition-all ${timerEnabled ? 'left-[1.375rem]' : 'left-0.5'}`} />
            </button>
            <span className="text-sm font-medium">{timerEnabled ? 'Timer ON' : 'Timer OFF'}</span>
          </label>
          {timerEnabled && (
            <div className="flex items-center gap-3">
              <label className="text-sm text-muted-foreground">Per-question duration</label>
              <input
                type="number"
                min={5}
                max={300}
                value={timerDuration}
                onChange={(e) => setTimerDuration(e.target.value)}
                className="glass-input w-24 px-3 py-2 text-center"
              />
              <span className="text-sm text-muted-foreground">seconds</span>
            </div>
          )}
        </div>
      </GlassCard>

      {error && <p className="text-destructive text-sm text-center">{error}</p>}

      {isSuperAdmin && (
        <GlassCard className="p-5">
          <VisibilityToggle value={visible} onChange={setVisible} label="Session visible to other admins" />
        </GlassCard>
      )}

      <div className="flex justify-end">
        <button
          onClick={startSession}
          className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-accent2 text-primary-foreground font-bold px-7 py-3.5 hover:opacity-90 transition shadow-lg glow-primary text-lg"
        >
          <Play className="h-5 w-5" /> Go Live
        </button>
      </div>
    </div>
  );
}

function StepHeader({ n, icon: Icon, title }) {
  return (
    <div className="flex items-center gap-3">
      <div className="h-9 w-9 rounded-xl bg-gradient-to-br from-primary/30 to-accent2/30 border border-foreground/10 flex items-center justify-center font-display font-bold text-sm">
        {n}
      </div>
      <h2 className="font-display font-bold text-lg flex items-center gap-2">
        <Icon className="h-4.5 w-4.5 text-muted-foreground" /> {title}
      </h2>
    </div>
  );
}

function Field({ label, icon: Icon, children }) {
  return (
    <div>
      <label className="text-sm text-muted-foreground flex items-center gap-1.5 mb-1.5">
        {Icon && <Icon className="h-3.5 w-3.5" />} {label}
      </label>
      {children}
    </div>
  );
}