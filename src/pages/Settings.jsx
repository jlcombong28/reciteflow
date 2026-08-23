import { useState } from 'react';
import { KeyRound, Lock, Check } from 'lucide-react';
import GlassCard from '@/components/GlassCard';
import { useLocalStorage } from '@/hooks/useLocalStorage';

export default function Settings() {
  const [accessCode, setAccessCode] = useLocalStorage('rf-access-code', '0000');
  const [, setUnlocked] = useLocalStorage('rf-unlocked', false);
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  const save = (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    if (current !== accessCode) return setErr('Current access code is incorrect.');
    if (!/^\d{4}$/.test(next)) return setErr('New code must be exactly 4 digits.');
    if (next !== confirm) return setErr('Codes do not match.');
    setAccessCode(next);
    setCurrent('');
    setNext('');
    setConfirm('');
    setMsg('Access code updated.');
  };

  const lock = () => {
    setUnlocked(false);
    window.location.href = '/';
  };

  return (
    <div className="space-y-6 max-w-xl">
      <div>
        <h1 className="font-display font-extrabold text-2xl md:text-3xl">Settings</h1>
        <p className="text-muted-foreground text-sm mt-1">Manage site access and security.</p>
      </div>

      <GlassCard className="p-6">
        <h2 className="font-display font-bold text-lg flex items-center gap-2">
          <KeyRound className="h-5 w-5 text-primary" /> Change Access Code
        </h2>
        <p className="text-sm text-muted-foreground mt-1">The 4-digit code required to enter the site.</p>
        <form onSubmit={save} className="mt-5 space-y-4">
          <div>
            <label className="text-sm font-medium">Current code</label>
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              value={current}
              onChange={(e) => setCurrent(e.target.value.replace(/\D/g, '').slice(0, 4))}
              className="glass-input w-full mt-1.5 py-2.5 text-center tracking-[0.4em]"
            />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-sm font-medium">New code</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={next}
                onChange={(e) => setNext(e.target.value.replace(/\D/g, '').slice(0, 4))}
                className="glass-input w-full mt-1.5 py-2.5 text-center tracking-[0.4em]"
              />
            </div>
            <div>
              <label className="text-sm font-medium">Confirm</label>
              <input
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={confirm}
                onChange={(e) => setConfirm(e.target.value.replace(/\D/g, '').slice(0, 4))}
                className="glass-input w-full mt-1.5 py-2.5 text-center tracking-[0.4em]"
              />
            </div>
          </div>
          {err && <p className="text-destructive text-sm">{err}</p>}
          {msg && <p className="text-accent2 text-sm flex items-center gap-1"><Check className="h-4 w-4" /> {msg}</p>}
          <button
            type="submit"
            className="rounded-xl bg-primary text-primary-foreground font-semibold px-5 py-2.5 hover:opacity-90 transition"
          >
            Update code
          </button>
        </form>
      </GlassCard>

      <GlassCard className="p-6">
        <h2 className="font-display font-bold text-lg flex items-center gap-2">
          <Lock className="h-5 w-5 text-accent2" /> Lock Site
        </h2>
        <p className="text-sm text-muted-foreground mt-1">Require the access code again to re-enter.</p>
        <button
          onClick={lock}
          className="mt-4 rounded-xl border border-destructive/30 bg-destructive/10 text-destructive font-semibold px-5 py-2.5 hover:bg-destructive/20 transition"
        >
          Lock now
        </button>
      </GlassCard>
    </div>
  );
}