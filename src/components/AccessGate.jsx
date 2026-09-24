import { useState, useMemo } from 'react';
import { User, ArrowRight, Building2, Clock, BarChart3, Scale, Shield, ChevronDown } from 'lucide-react';
import { useSyncedCollection } from '@/lib/cloudData';
import { resolveCode, setActiveSession } from '@/lib/permissions';
import { logActivity } from '@/lib/activityLog';

const FEATURES = [
  { icon: Scale, label: 'Fair Selection' },
  { icon: Shield, label: 'Secure Data' },
  { icon: Clock, label: 'Time Saving' },
  { icon: BarChart3, label: 'Data Driven' },
];

export default function AccessGate({ onUnlock }) {
  const [cloudTrainers] = useSyncedCollection('Trainer', []);
  const trainers = useMemo(() => {
    const list = [...cloudTrainers];
    if (!list.some((t) => (t.name || '').toLowerCase() === 'lester')) {
      list.unshift({ id: 'lester-default', name: 'LESTER', createdAt: new Date().toISOString() });
    }
    return list;
  }, [cloudTrainers]);
  const [trainer, setTrainer] = useState('LESTER');
  const [code, setCode] = useState('');
  const [remember, setRemember] = useState(true);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    if (!trainer) {
      setError('Please choose a trainer.');
      return;
    }
    const resolved = resolveCode(code);
    if (!resolved) {
      setError('Incorrect access code.');
      setCode('');
      return;
    }
    setError('');
    setActiveSession(resolved.code, resolved.tier);
    logActivity('sign_in', { trainer, tier: resolved.tier });
    setLoading(true);
    setTimeout(() => onUnlock(trainer, remember), 250);
  };

  return (
    <div className="min-h-screen grid lg:grid-cols-2">
      {/* LEFT — form */}
      <div className="flex flex-col bg-card px-6 sm:px-10 lg:px-16 py-7">
        <div className="max-w-md w-full mx-auto flex-1 flex flex-col justify-center">
          {/* logo */}
          <div className="flex items-center gap-3 mb-10">
            <div className="h-11 w-11 rounded-xl bg-gradient-to-br from-primary to-accent2 flex items-center justify-center shadow-lg shrink-0">
              <span className="font-display font-extrabold text-primary-foreground text-sm">RF</span>
            </div>
            <div>
              <p className="font-display font-bold text-lg leading-none">Recite<span className="text-gradient">Flow</span></p>
              <p className="text-[10px] uppercase tracking-[0.2em] text-muted-foreground mt-1">Live Drill Hub</p>
            </div>
          </div>

          <h1 className="font-display font-extrabold text-3xl">Welcome back!</h1>
          <p className="text-foreground/70 mt-2">Sign in to access your account</p>
          <p className="text-muted-foreground text-sm mt-0.5">Interactive recitation & oral drill platform</p>

          <form onSubmit={submit} className="mt-8 space-y-5">
            {/* trainer select */}
            <div>
              <label className="text-sm font-medium">Choose Trainer</label>
              <div className="relative mt-1.5">
                <User className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
                <select
                  value={trainer}
                  onChange={(e) => { setTrainer(e.target.value); setError(''); }}
                  className={`w-full appearance-none rounded-xl border bg-muted pl-10 pr-10 py-3 text-sm font-medium focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/40 ${error && !trainer ? 'border-destructive' : 'border-border'}`}
                >
                  <option value="">Select a trainer…</option>
                  {trainers.map((t) => (
                    <option key={t.id} value={t.name}>{t.name}</option>
                  ))}
                </select>
                <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
              </div>
            </div>

            {/* 4-digit code */}
            <div>
              <label className="text-sm font-medium">4-Digit Access Code</label>
              <div className="mt-1.5 flex justify-center">
                <input
                  type="password"
                  inputMode="numeric"
                  autoFocus
                  maxLength={4}
                  value={code}
                  onChange={(e) => { setCode(e.target.value.replace(/\D/g, '').slice(0, 4)); setError(''); }}
                  placeholder="••••"
                  className={`w-full max-w-[240px] text-center text-3xl tracking-[0.6em] py-3 rounded-xl border bg-muted focus:outline-none focus:ring-2 focus:ring-primary/30 focus:border-primary/40 ${error ? 'border-destructive animate-shake' : 'border-border'}`}
                />
              </div>
            </div>

            {error && <p className="text-destructive text-sm -mt-1">{error}</p>}

            {/* remember + hint */}
            <div className="flex items-center justify-between">
              <label className="flex items-center gap-2 text-sm text-muted-foreground cursor-pointer select-none">
                <input type="checkbox" checked={remember} onChange={(e) => setRemember(e.target.checked)} className="rounded border-border accent-primary" />
                Remember me
              </label>
              <span className="text-sm text-primary">Ask admin for code</span>
            </div>

            {/* submit */}
            <button
              type="submit"
              disabled={loading}
              className="w-full rounded-xl bg-primary text-primary-foreground font-semibold py-3.5 hover:opacity-90 transition flex items-center justify-center gap-2 shadow-lg disabled:opacity-60"
            >
              {loading ? 'Signing in…' : <>Sign in <ArrowRight className="h-4 w-4" /></>}
            </button>
          </form>

          <p className="text-sm text-muted-foreground mt-6 text-center">
            Don't have access? <span className="text-primary font-medium">Contact your administrator</span>
          </p>
        </div>
      </div>

      {/* RIGHT — hero */}
      <div className="hidden lg:flex flex-col justify-center bg-primary text-primary-foreground px-12 py-10 relative overflow-hidden">
        <div className="absolute -top-16 -right-16 h-72 w-72 rounded-full bg-accent2/10 blur-3xl" />
        <div className="absolute -bottom-20 -left-10 h-64 w-64 rounded-full bg-primary-foreground/5 blur-3xl" />
        <div className="relative max-w-md mx-auto text-center">
          <div className="mx-auto h-16 w-16 rounded-2xl bg-primary-foreground/10 border border-primary-foreground/15 flex items-center justify-center mb-6">
            <Building2 className="h-8 w-8 text-accent2" />
          </div>
          <h2 className="font-display font-extrabold text-3xl leading-tight">Streamlining Live Recitation Drills</h2>
          <p className="mt-4 text-primary-foreground/80 leading-relaxed">
            A modern, efficient, and transparent platform for managing oral drills. Randomized selection, structured evaluation, and hands-free grading.
          </p>
          <div className="grid grid-cols-4 gap-3 mt-10">
            {FEATURES.map((f) => (
              <div key={f.label} className="flex flex-col items-center gap-2">
                <div className="h-14 w-14 rounded-2xl bg-primary-foreground/10 border border-primary-foreground/15 flex items-center justify-center">
                  <f.icon className="h-6 w-6 text-accent2" />
                </div>
                <span className="text-xs text-primary-foreground/85">{f.label}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}