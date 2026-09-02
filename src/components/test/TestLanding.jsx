import { useState } from 'react';
import { Clock, ListChecks, Target, ArrowRight, Loader2 } from 'lucide-react';
import GlassCard from '@/components/GlassCard';

export default function TestLanding({ test, onStart, error }) {
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const submit = async (e) => {
    e.preventDefault();
    if (!firstName.trim() || !lastName.trim() || !email.trim()) return;
    setSubmitting(true);
    await onStart({ firstName: firstName.trim(), lastName: lastName.trim(), email: email.trim().toLowerCase() });
    setSubmitting(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center px-4 py-10">
      <GlassCard strong className="w-full max-w-xl p-7 md:p-9 animate-rise">
        <p className="text-xs uppercase tracking-[0.25em] text-accent2 font-semibold mb-2">Knowledge Check</p>
        <h1 className="font-display font-extrabold text-2xl md:text-3xl tracking-tight">{test.title}</h1>
        <div className="flex flex-wrap gap-4 mt-4 text-sm text-muted-foreground">
          <span className="flex items-center gap-1.5"><ListChecks className="h-4 w-4 text-primary" /> {test.questionIds.length} Questions</span>
          <span className="flex items-center gap-1.5"><Clock className="h-4 w-4 text-primary" /> {test.timeLimitMinutes} min</span>
          <span className="flex items-center gap-1.5"><Target className="h-4 w-4 text-accent2" /> Pass: {test.passMark}%</span>
        </div>

        {error && (
          <div className="mt-5 rounded-xl bg-destructive/10 border border-destructive/30 text-destructive text-sm px-4 py-3">{error}</div>
        )}

        <form onSubmit={submit} className="mt-6 space-y-3">
          <div className="grid sm:grid-cols-2 gap-3">
            <input value={firstName} onChange={(e) => setFirstName(e.target.value)} placeholder="First Name" className="glass-input w-full px-4 py-2.5" required />
            <input value={lastName} onChange={(e) => setLastName(e.target.value)} placeholder="Last Name" className="glass-input w-full px-4 py-2.5" required />
          </div>
          <input value={email} type="email" onChange={(e) => setEmail(e.target.value)} placeholder="Email Address" className="glass-input w-full px-4 py-2.5" required />
          <button type="submit" disabled={submitting} className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-accent2 text-primary-foreground font-semibold px-5 py-3 hover:opacity-90 transition disabled:opacity-60">
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Start Test <ArrowRight className="h-4 w-4" /></>}
          </button>
        </form>
        <p className="text-[11px] text-muted-foreground text-center mt-4">No sign-up needed. We respect your privacy.</p>
      </GlassCard>
    </div>
  );
}