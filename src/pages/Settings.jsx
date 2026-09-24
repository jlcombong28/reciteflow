import { useState } from 'react';
import { KeyRound, Lock, Check, ShieldCheck, Plus, Trash2, UserCog } from 'lucide-react';
import GlassCard from '@/components/GlassCard';
import { useLocalStorage } from '@/hooks/useLocalStorage';
import { usePermissions, SUPER_CODE, saveCodes, setActiveSession } from '@/lib/permissions';
import { useLogs } from '@/hooks/useLogs';
import { logActivity, clearActivityLog, clearVersionLog } from '@/lib/activityLog';
import SettingsLogs from '@/components/SettingsLogs';

export default function Settings() {
  const [, setUnlocked] = useLocalStorage('rf-unlocked', false);
  const { codes, activeCode, activeTier, activeLabel, isSuperAdmin } = usePermissions();
  const { activity, versions } = useLogs();

  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirm, setConfirm] = useState('');
  const [msg, setMsg] = useState('');
  const [err, setErr] = useState('');

  // Access Code Manager state
  const [newCode, setNewCode] = useState('');
  const [newTier, setNewTier] = useState('admin');
  const [codeMsg, setCodeMsg] = useState('');
  const [codeErr, setCodeErr] = useState('');

  const lock = () => {
    logActivity('lock_site');
    setUnlocked(false);
    window.location.href = '/';
  };

  // Change the active code's own value (super admin only).
  const saveCode = (e) => {
    e.preventDefault();
    setMsg('');
    setErr('');
    if (current !== activeCode) return setErr('Current code is incorrect.');
    if (!/^\d{4}$/.test(next)) return setErr('New code must be exactly 4 digits.');
    if (next !== activeCode && codes[next]) return setErr('That code is already in use.');
    if (next !== confirm) return setErr('Codes do not match.');
    const tier = activeTier === 'super' ? 'super' : 'admin';
    const map = { ...codes };
    delete map[current];
    map[next] = { tier, label: tier === 'super' ? 'Super Admin' : 'Admin' };
    saveCodes(map);
    setActiveSession(next, tier);
    logActivity('code_change', { from: current, to: next });
    setCurrent(''); setNext(''); setConfirm('');
    setMsg('Access code updated.');
  };

  const addCode = () => {
    setCodeMsg(''); setCodeErr('');
    const c = newCode.trim();
    if (!/^\d{4}$/.test(c)) return setCodeErr('Code must be exactly 4 digits.');
    if (codes[c]) return setCodeErr('That code already exists.');
    const map = { ...codes, [c]: { tier: newTier === 'super' ? 'super' : 'admin', label: newTier === 'super' ? 'Super Admin' : 'Admin' } };
    saveCodes(map);
    logActivity('code_add', { code: c, tier: newTier });
    setNewCode(''); setNewTier('admin');
    setCodeMsg(`Added code ${c}.`);
  };

  const removeCode = (c) => {
    if (c === SUPER_CODE) return;
    const map = { ...codes };
    delete map[c];
    saveCodes(map);
    logActivity('code_remove', { code: c });
    setCodeMsg(`Removed code ${c}.`);
  };

  const changeTier = (c, tier) => {
    if (c === SUPER_CODE) return;
    const map = { ...codes, [c]: { tier, label: tier === 'super' ? 'Super Admin' : 'Admin' } };
    saveCodes(map);
    logActivity('code_tier', { code: c, tier });
  };

  return (
    <div className="space-y-6 max-w-xl">
      <div className="flex items-end justify-between gap-3 flex-wrap">
        <div>
          <h1 className="font-display font-extrabold text-2xl md:text-3xl">Settings</h1>
          <p className="text-muted-foreground text-sm mt-1">Manage site access, security, and admin permissions.</p>
        </div>
        <span className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold ${isSuperAdmin ? 'bg-primary/15 text-primary' : 'bg-foreground/10 text-muted-foreground'}`}>
          <ShieldCheck className="h-3.5 w-3.5" /> Signed in as {activeLabel}
        </span>
      </div>

      {isSuperAdmin && (
        <GlassCard className="p-6">
          <h2 className="font-display font-bold text-lg flex items-center gap-2">
            <UserCog className="h-5 w-5 text-primary" /> Access Code Manager
          </h2>
          <p className="text-sm text-muted-foreground mt-1">Create additional access codes and assign each a permission tier. Super admins can change codes, remove trainers, and see all data.</p>

          <div className="mt-5 space-y-2">
            {Object.entries(codes).map(([c, info]) => {
              const isSuper = info.tier === 'super';
              const isPrimary = c === SUPER_CODE;
              const isActive = c === activeCode;
              return (
                <div key={c} className="flex items-center justify-between rounded-xl bg-foreground/5 px-4 py-2.5">
                  <div className="flex items-center gap-3">
                    <span className="font-mono font-semibold tracking-[0.2em] text-lg">{c}</span>
                    {isActive && <span className="text-[10px] uppercase tracking-wider text-accent2 font-bold">active</span>}
                  </div>
                  <div className="flex items-center gap-2">
                    <span className={`text-[11px] font-semibold px-2.5 py-1 rounded-full ${isSuper ? 'bg-primary/15 text-primary' : 'bg-foreground/10 text-muted-foreground'}`}>{isSuper ? 'Super Admin' : 'Admin'}</span>
                    {!isPrimary && (
                      <select
                        value={info.tier === 'super' ? 'super' : 'admin'}
                        onChange={(e) => changeTier(c, e.target.value)}
                        className="glass-input rounded-lg px-2 py-1 text-xs"
                        title="Change tier"
                      >
                        <option value="admin">Admin</option>
                        <option value="super">Super Admin</option>
                      </select>
                    )}
                    {!isPrimary && (
                      <button onClick={() => removeCode(c)} title="Remove code" className="rounded-lg p-2 hover:bg-destructive/10 text-muted-foreground hover:text-destructive transition">
                        <Trash2 className="h-4 w-4" />
                      </button>
                    )}
                    {isPrimary && <span className="text-[10px] text-muted-foreground px-2">protected</span>}
                  </div>
                </div>
              );
            })}
          </div>

          <div className="mt-5 pt-4 border-t border-foreground/10">
            <p className="text-sm font-medium mb-2">Add a new code</p>
            <div className="flex flex-wrap gap-2">
              <input
                value={newCode}
                onChange={(e) => setNewCode(e.target.value.replace(/\D/g, '').slice(0, 4))}
                placeholder="4-digit code"
                inputMode="numeric"
                className="glass-input w-32 px-3 py-2.5 text-center tracking-[0.3em] font-mono"
              />
              <select value={newTier} onChange={(e) => setNewTier(e.target.value)} className="glass-input rounded-lg px-3 py-2.5 text-sm">
                <option value="admin">Admin</option>
                <option value="super">Super Admin</option>
              </select>
              <button onClick={addCode} className="inline-flex items-center gap-2 rounded-xl bg-gradient-to-r from-primary to-accent2 text-primary-foreground font-semibold px-4 py-2.5 hover:opacity-90 transition">
                <Plus className="h-4 w-4" /> Add code
              </button>
            </div>
            {codeErr && <p className="text-destructive text-sm mt-2">{codeErr}</p>}
            {codeMsg && <p className="text-accent2 text-sm mt-2 flex items-center gap-1"><Check className="h-4 w-4" /> {codeMsg}</p>}
          </div>
        </GlassCard>
      )}

      {isSuperAdmin && (
        <GlassCard className="p-6">
          <h2 className="font-display font-bold text-lg flex items-center gap-2">
            <KeyRound className="h-5 w-5 text-primary" /> Change My Access Code
          </h2>
          <p className="text-sm text-muted-foreground mt-1">Change the code you're currently signed in with ({activeCode}).</p>
          <form onSubmit={saveCode} className="mt-5 space-y-4">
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
            <button type="submit" className="rounded-xl bg-primary text-primary-foreground font-semibold px-5 py-2.5 hover:opacity-90 transition">
              Update code
            </button>
          </form>
        </GlassCard>
      )}

      <GlassCard className="p-6">
        <h2 className="font-display font-bold text-lg flex items-center gap-2">
          <Lock className="h-5 w-5 text-accent2" /> Lock Site
        </h2>
        <p className="text-sm text-muted-foreground mt-1">Require an access code again to re-enter.</p>
        <button onClick={lock} className="mt-4 rounded-xl border border-destructive/30 bg-destructive/10 text-destructive font-semibold px-5 py-2.5 hover:bg-destructive/20 transition">
          Lock now
        </button>
      </GlassCard>

      {isSuperAdmin && (
        <SettingsLogs
          activity={activity}
          versions={versions}
          onClearActivity={clearActivityLog}
          onClearVersion={clearVersionLog}
        />
      )}
    </div>
  );
}