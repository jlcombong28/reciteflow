import { useState } from 'react';
import { Lock, ShieldCheck } from 'lucide-react';
import { resolveCode } from '@/lib/permissions';

export default function PasscodeGate({ onSuccess, title = 'Admin Access', description = 'Enter passcode to manage trainers.' }) {
  const [code, setCode] = useState('');
  const [error, setError] = useState(false);

  const submit = (e) => {
    e.preventDefault();
    if (resolveCode(code)) {
      setError(false);
      onSuccess();
    } else {
      setError(true);
    }
  };

  return (
    <div className="flex items-center justify-center py-10">
      <div className="glass-strong rounded-2xl p-8 w-full max-w-sm text-center">
        <div className="mx-auto h-14 w-14 rounded-2xl bg-primary/15 border border-primary/30 flex items-center justify-center mb-4 glow-primary">
          <Lock className="h-6 w-6 text-primary" />
        </div>
        <h3 className="font-display font-bold text-xl">{title}</h3>
        <p className="text-sm text-muted-foreground mt-1.5">{description}</p>
        <form onSubmit={submit} className="mt-5 space-y-3">
          <input
            type="password"
            inputMode="numeric"
            autoFocus
            value={code}
            onChange={(e) => {
              setCode(e.target.value);
              setError(false);
            }}
            placeholder="\u2022\u2022\u2022\u2022"
            className={`glass-input w-full text-center text-2xl tracking-[0.5em] py-3 ${error ? 'border-destructive glow-danger animate-shake' : ''}`}
          />
          {error && <p className="text-destructive text-xs">Incorrect passcode.</p>}
          <button
            type="submit"
            className="w-full rounded-xl bg-gradient-to-r from-primary to-accent2 text-primary-foreground font-semibold py-3 hover:opacity-90 transition flex items-center justify-center gap-2"
          >
            <ShieldCheck className="h-4 w-4" /> Unlock
          </button>
        </form>
      </div>
    </div>
  );
}