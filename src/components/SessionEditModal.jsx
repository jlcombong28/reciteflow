import { useState } from 'react';
import { Settings2, Users, Library, Clock, X, Check, ClipboardPaste, Plus, Palette, User, Calendar, Layers } from 'lucide-react';
import GlassCard from '@/components/GlassCard';
import SessionColorPicker from '@/components/SessionColorPicker';
import { parseRoster } from '@/lib/export';
import VisibilityToggle from '@/components/VisibilityToggle';
import { usePermissions } from '@/lib/permissions';

/**
 * Modal editor for an existing session. Mirrors the SessionSetup layout but
 * writes through an onSave callback so the session record updates in place
 * (liveState/records preserved by the caller).
 */
export default function SessionEditModal({ session, trainers, questions, sets, onSave, onClose }) {
  const [trainerName, setTrainerName] = useState(session.trainerName || '');
  const [batchName, setBatchName] = useState(session.batchName || '');
  const [batchCode, setBatchCode] = useState(session.batchCode || '');
  const [datetime, setDatetime] = useState(session.datetime || '');
  const [color, setColor] = useState(session.color || '');
  const [rosterText, setRosterText] = useState('');
  const [participants, setParticipants] = useState(session.participantNames || []);
  const [manualName, setManualName] = useState('');
  const [selectedIds, setSelectedIds] = useState(session.questionIds || []);
  const [timerEnabled, setTimerEnabled] = useState(session.timerEnabled !== false);
  const [timerDuration, setTimerDuration] = useState(session.timerDuration || 30);
  const [visible, setVisible] = useState(session.visible_to_admins !== false);
  const [error, setError] = useState('');
  const { isSuperAdmin, canSeeItem } = usePermissions();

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
    if (participants.some((p) => p.toLowerCase() === trimmed.toLowerCase())) { setManualName(''); return; }
    setParticipants([...participants, trimmed]);
    setManualName('');
  };

  const removeParticipant = (name) => setParticipants(participants.filter((p) => p !== name));
  const toggleQuestion = (id) => setSelectedIds(selectedIds.includes(id) ? selectedIds.filter((x) => x !== id) : [...selectedIds, id]);
  const addSet = (setId) => {
    const set = sets.find((s) => s.id === setId);
    if (!set) return;
    const merged = [...selectedIds];
    set.questionIds.forEach((qid) => { if (!merged.includes(qid)) merged.push(qid); });
    setSelectedIds(merged);
  };

  const save = () => {
    if (!trainerName) return setError('Please select a trainer.');
    if (!batchName.trim()) return setError('Batch name is required.');
    if (participants.length === 0) return setError('Add at least one participant.');
    if (selectedIds.length === 0) return setError('Select at least one question.');
    setError('');
    onSave({
      trainerName,
      batchName: batchName.trim(),
      batchCode: batchCode.trim(),
      datetime,
      color,
      participantNames: participants,
      questionIds: selectedIds,
      timerEnabled,
      timerDuration: Number(timerDuration) || 30,
      visible_to_admins: visible,
    });
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-fade-in" onClick={onClose}>
      <GlassCard strong className="p-6 w-full max-w-3xl max-h-[92vh] overflow-y-auto animate-pop" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between mb-5 sticky -top-6 -mx-6 px-6 pt-6 pb-3 bg-background/80 backdrop-blur z-10 border-b border-foreground/10">
          <h2 className="font-display font-bold text-xl flex items-center gap-2"><Settings2 className="h-5 w-5 text-primary" /> Edit Session</h2>
          <button onClick={onClose} className="rounded-lg p-2 hover:bg-foreground/10 transition"><X className="h-4 w-4" /></button>
        </div>

        <div className="space-y-5">
          {/* Details */}
          <section>
            <SectionTitle icon={Settings2}>Session Details</SectionTitle>
            <div className="grid sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-3">
              <Field label="Trainer" icon={User}>
                <select value={trainerName} onChange={(e) => setTrainerName(e.target.value)} className="glass-input w-full px-4 py-2.5">
                  <option value="">Select trainer</option>
                  {trainers.map((t) => <option key={t.id} value={t.name}>{t.name}</option>)}
                </select>
              </Field>
              <Field label="Batch Name" icon={Layers}>
                <input value={batchName} onChange={(e) => setBatchName(e.target.value)} className="glass-input w-full px-4 py-2.5" />
              </Field>
              <Field label="Batch Code">
                <input value={batchCode} onChange={(e) => setBatchCode(e.target.value)} className="glass-input w-full px-4 py-2.5" />
              </Field>
              <Field label="Date & Time" icon={Calendar}>
                <input type="datetime-local" value={datetime} onChange={(e) => setDatetime(e.target.value)} className="glass-input w-full px-4 py-2.5" />
              </Field>
            </div>
            <div className="mt-4">
              <label className="text-sm text-muted-foreground flex items-center gap-1.5 mb-2"><Palette className="h-3.5 w-3.5" /> Card Color</label>
              <SessionColorPicker value={color} onChange={setColor} />
            </div>
          </section>

          {/* Roster */}
          <section>
            <SectionTitle icon={Users}>Participant Roster ({participants.length})</SectionTitle>
            <div className="grid lg:grid-cols-2 gap-5 mt-3">
              <div>
                <label className="text-sm text-muted-foreground flex items-center gap-1.5 mb-2"><ClipboardPaste className="h-3.5 w-3.5" /> Bulk paste</label>
                <textarea value={rosterText} onChange={(e) => setRosterText(e.target.value)} placeholder={'Paste names…\nOne per line or comma-separated'} rows={4} className="glass-input w-full px-4 py-2.5 resize-none text-sm" />
                <button onClick={parseBulk} disabled={!rosterText.trim()} className="mt-2 rounded-xl bg-foreground/10 hover:bg-foreground/15 disabled:opacity-40 transition px-4 py-2 text-sm font-medium">Parse & Add</button>
              </div>
              <div>
                <label className="text-sm text-muted-foreground mb-2 block">Add single entry</label>
                <div className="flex gap-2">
                  <input value={manualName} onChange={(e) => setManualName(e.target.value)} onKeyDown={(e) => e.key === 'Enter' && addManual()} placeholder="Participant name" className="glass-input flex-1 px-4 py-2.5" />
                  <button onClick={addManual} className="rounded-xl bg-foreground/10 hover:bg-foreground/15 transition px-4 py-2.5 text-sm font-medium">Add</button>
                </div>
                <div className="mt-3 flex flex-wrap gap-1.5 max-h-32 overflow-y-auto">
                  {participants.length === 0 ? (
                    <p className="text-sm text-muted-foreground">No participants.</p>
                  ) : participants.map((p) => (
                    <span key={p} className="inline-flex items-center gap-1.5 rounded-full bg-foreground/5 border border-foreground/10 pl-3 pr-1.5 py-1 text-sm">
                      {p}
                      <button onClick={() => removeParticipant(p)} className="rounded-full hover:bg-foreground/10 p-0.5"><X className="h-3 w-3 text-muted-foreground" /></button>
                    </span>
                  ))}
                </div>
              </div>
            </div>
          </section>

          {/* Questions */}
          <section>
            <SectionTitle icon={Library}>Question Selector ({selectedIds.length} selected)</SectionTitle>
            <div className="flex flex-wrap gap-2 mt-3 mb-3">
              {sets.map((s) => (
                <button key={s.id} onClick={() => addSet(s.id)} className="inline-flex items-center gap-1.5 rounded-lg bg-accent2/10 border border-accent2/30 text-accent2 px-3 py-1.5 text-xs font-medium hover:bg-accent2/20 transition">
                  <Layers className="h-3 w-3" /> {s.name} <span className="opacity-70">({s.questionIds.length})</span>
                </button>
              ))}
            </div>
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
              {questions.filter(canSeeItem).map((q) => {
                const on = selectedIds.includes(q.id);
                return (
                  <button key={q.id} onClick={() => toggleQuestion(q.id)} className={`w-full text-left rounded-xl border px-4 py-3 flex items-start gap-3 transition ${on ? 'border-primary bg-primary/10' : 'border-foreground/10 bg-foreground/5 hover:border-foreground/20'}`}>
                    <div className={`h-5 w-5 rounded-md border flex items-center justify-center shrink-0 mt-0.5 ${on ? 'border-primary bg-primary text-primary-foreground' : 'border-foreground/20'}`}>{on && <Check className="h-3.5 w-3.5" />}</div>
                    <div className="flex-1">
                      <p className="text-sm font-medium leading-snug">{q.text}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">{q.type === 'essay' ? 'Essay' : (q.options?.length === 2 ? 'True/False' : 'MC')} · {q.authorTrainerName}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Timer */}
          <section>
            <SectionTitle icon={Clock}>Timer Configuration</SectionTitle>
            <div className="flex flex-wrap items-center gap-6 mt-3">
              <label className="flex items-center gap-3 cursor-pointer">
                <button onClick={() => setTimerEnabled(!timerEnabled)} className={`relative h-7 w-12 rounded-full transition ${timerEnabled ? 'bg-accent2' : 'bg-foreground/15'}`}>
                  <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-foreground transition-all ${timerEnabled ? 'left-[1.375rem]' : 'left-0.5'}`} />
                </button>
                <span className="text-sm font-medium">{timerEnabled ? 'Timer ON' : 'Timer OFF'}</span>
              </label>
              {timerEnabled && (
                <div className="flex items-center gap-3">
                  <label className="text-sm text-muted-foreground">Per-question duration</label>
                  <input type="number" min={5} max={300} value={timerDuration} onChange={(e) => setTimerDuration(e.target.value)} className="glass-input w-24 px-3 py-2 text-center" />
                  <span className="text-sm text-muted-foreground">seconds</span>
                </div>
              )}
            </div>
          </section>

          {error && <p className="text-destructive text-sm text-center">{error}</p>}

          {isSuperAdmin && (
            <div className="pt-1">
              <VisibilityToggle value={visible} onChange={setVisible} label="Session visible to other admins" />
            </div>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button onClick={onClose} className="rounded-xl glass px-4 py-2.5 text-sm hover:bg-foreground/10 transition">Cancel</button>
            <button onClick={save} className="rounded-xl bg-gradient-to-r from-primary to-accent2 text-primary-foreground font-semibold px-5 py-2.5 hover:opacity-90 transition">Save Changes</button>
          </div>
        </div>
      </GlassCard>
    </div>
  );
}

function SectionTitle({ icon: Icon, children }) {
  return <h3 className="font-display font-bold text-sm uppercase tracking-wider text-muted-foreground flex items-center gap-2"><Icon className="h-4 w-4" /> {children}</h3>;
}

function Field({ label, icon: Icon, children }) {
  return (
    <div>
      <label className="text-sm text-muted-foreground flex items-center gap-1.5 mb-1.5">{Icon && <Icon className="h-3.5 w-3.5" />} {label}</label>
      {children}
    </div>
  );
}