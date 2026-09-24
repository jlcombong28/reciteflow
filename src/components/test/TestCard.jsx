import { useState } from 'react';
import { Clock, ListChecks, Target, Copy, Trash2, Pencil, Link2, Check, Users, Eye, EyeOff } from 'lucide-react';
import GlassCard from '@/components/GlassCard';
import ExposeToggle from '@/components/ExposeToggle';
import { publicTestUrl } from '@/lib/testUtils';

export default function TestCard({ test, attempts, onEdit, onDelete, onCopy, isSuperAdmin, onToggleVisibility }) {
  const [copied, setCopied] = useState(false);
  const url = publicTestUrl(test.id);
  const used = attempts.filter((a) => a.testId === test.id).length;
  const copy = () => {
    navigator.clipboard?.writeText(url);
    setCopied(true);
    setTimeout(() => setCopied(false), 1500);
  };
  return (
    <GlassCard className="p-5 flex flex-col">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-display font-bold text-lg">{test.title}</p>
          <p className="text-xs text-muted-foreground mt-1">By {test.createdByTrainerName || '—'} · {new Date(test.createdAt).toLocaleDateString()}</p>
        </div>
        <div className="flex gap-1">
          <button onClick={onEdit} title="Edit" className="rounded-lg p-1.5 hover:bg-foreground/10 text-muted-foreground hover:text-primary transition"><Pencil className="h-3.5 w-3.5" /></button>
          <button onClick={onCopy} title="Duplicate" className="rounded-lg p-1.5 hover:bg-foreground/10 text-muted-foreground hover:text-primary transition"><Copy className="h-3.5 w-3.5" /></button>
          <button onClick={onDelete} title="Delete" className="rounded-lg p-1.5 hover:bg-foreground/10 text-muted-foreground hover:text-destructive transition"><Trash2 className="h-3.5 w-3.5" /></button>
        </div>
      </div>
      <div className="flex flex-wrap gap-4 mt-4 text-sm text-muted-foreground">
        <span className="flex items-center gap-1.5"><ListChecks className="h-4 w-4 text-primary" /> {test.questionIds.length} Q</span>
        <span className="flex items-center gap-1.5"><Clock className="h-4 w-4 text-primary" /> {test.timeLimitMinutes}m</span>
        <span className="flex items-center gap-1.5"><Target className="h-4 w-4 text-accent2" /> {test.passMark}%</span>
        <span className="flex items-center gap-1.5"><Users className="h-4 w-4 text-primary" /> {used} attempts</span>
        <span className={`flex items-center gap-1.5 ${test.answerRevealMode === 'after_each' ? 'text-accent2' : 'text-muted-foreground'}`}>
          {test.answerRevealMode === 'after_each' ? <Eye className="h-4 w-4" /> : <EyeOff className="h-4 w-4" />} {test.answerRevealMode === 'after_each' ? 'Reveal' : 'Hidden'}
        </span>
        {isSuperAdmin && (
          <ExposeToggle
            visible={test.visible_to_admins !== false}
            onChange={onToggleVisibility}
          />
        )}
      </div>
      {test.expirationDate && <p className="text-xs text-muted-foreground mt-2">Expires {new Date(test.expirationDate).toLocaleString()}</p>}
      <div className="mt-4 flex items-center gap-2 rounded-xl glass p-2 pl-3">
        <Link2 className="h-4 w-4 text-accent2 shrink-0" />
        <input readOnly value={url} className="flex-1 bg-transparent text-xs outline-none truncate" onFocus={(e) => e.target.select()} />
        <button onClick={copy} className="shrink-0 rounded-lg bg-gradient-to-r from-primary to-accent2 text-primary-foreground text-xs font-semibold px-3 py-1.5 hover:opacity-90 transition">
          {copied ? <Check className="h-3.5 w-3.5" /> : 'Copy'}
        </button>
      </div>
    </GlassCard>
  );
}