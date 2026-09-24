import { useState, useEffect } from 'react';
import { Clock, ListChecks, Target, ArrowRight, Loader2, CheckCircle2, AlertTriangle, Sparkles } from 'lucide-react';
import GlassCard from '@/components/GlassCard';
import { normalizeNick, isFormatValid, nickBase } from '@/lib/nickname';

export default function TestLanding({ test, onStart, error, checkNickname }) {
  const [nick, setNick] = useState('');
  const [status, setStatus] = useState('idle'); // idle | checking | valid | taken
  const [suggestions, setSuggestions] = useState([]);
  const [submitting, setSubmitting] = useState(false);

  const normalized = normalizeNick(nick);
  const formatOk = isFormatValid(normalized);
  const base = nickBase(normalized);

  useEffect(() => {
    if (!formatOk) { setStatus('idle'); setSuggestions([]); return; }
    let active = true;
    setStatus('checking');
    setSuggestions([]);
    const t = setTimeout(async () => {
      const res = await checkNickname(normalized);
      if (!active) return;
      if (res.taken) { setStatus('taken'); setSuggestions(res.suggestions || []); }
      else setStatus('valid');
    }, 300);
    return () => { active = false; clearTimeout(t); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [normalized, formatOk]);

  // Don't make the user wait on the async uniqueness check to press Start —
  // format validity + not-known-taken is enough; the server re-checks on submit.
  const canStart = formatOk && status !== 'taken';
  const submit = async (e) => {
    e.preventDefault();
    if (!canStart) return;
    setSubmitting(true);
    await onStart({ nickname: normalized });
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
          <label className="block">
            <span className="text-sm text-muted-foreground">Participant Nickname</span>
            <div className="relative mt-1.5">
              <input
                value={nick}
                onChange={(e) => setNick(e.target.value)}
                placeholder="e.g. JOHN01"
                autoFocus
                autoCapitalize="characters"
                autoCorrect="off"
                spellCheck={false}
                className="glass-input w-full px-4 py-3 pr-11 font-mono font-semibold tracking-[0.15em] uppercase text-lg"
                style={{ textTransform: 'uppercase' }}
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2">
                {status === 'checking' && <Loader2 className="h-5 w-5 text-muted-foreground animate-spin" />}
                {status === 'valid' && <CheckCircle2 className="h-5 w-5 text-accent2" />}
                {status === 'taken' && <AlertTriangle className="h-5 w-5 text-destructive" />}
              </span>
            </div>
            <p className="text-xs text-muted-foreground mt-1.5">Letters + 2-digit number, no spaces · all caps · must be unique.</p>
          </label>

          {status === 'taken' && (
            <div className="rounded-xl border border-destructive/30 bg-destructive/5 p-3 animate-pop">
              <p className="text-sm text-destructive flex items-center gap-1.5 font-medium">
                <AlertTriangle className="h-4 w-4" /> "{normalized}" is already taken.
              </p>
              {suggestions.length > 0 && (
                <div className="mt-2.5">
                  <p className="text-xs text-muted-foreground flex items-center gap-1.5 mb-1.5"><Sparkles className="h-3.5 w-3.5 text-accent2" /> Suggested (tap to use):</p>
                  <div className="flex flex-wrap gap-2">
                    {suggestions.map((s) => (
                      <button
                        type="button"
                        key={s}
                        onClick={() => setNick(s)}
                        className="rounded-lg border border-accent2/40 bg-accent2/10 px-3 py-1.5 font-mono font-semibold text-sm hover:bg-accent2/20 transition"
                      >
                        {s}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          <button
            type="submit"
            disabled={!canStart || submitting}
            className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-primary to-accent2 text-primary-foreground font-semibold px-5 py-3 hover:opacity-90 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {submitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <>Start Test <ArrowRight className="h-4 w-4" /></>}
          </button>
        </form>
        <p className="text-[11px] text-muted-foreground text-center mt-4">No sign-up needed. We respect your privacy.</p>
      </GlassCard>
    </div>
  );
}