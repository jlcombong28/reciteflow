import { useState } from 'react';
import { Users, UserPlus, Pencil, Trash2, ShieldCheck, X } from 'lucide-react';
import GlassCard from '@/components/GlassCard';
import PasscodeGate from '@/components/PasscodeGate';
import { useSyncedCollection } from '@/lib/cloudData';
import { uid } from '@/lib/seed';
import { usePermissions } from '@/lib/permissions';

export default function Trainers() {
  const [unlocked, setUnlocked] = useState(false);
  const { canRemoveTrainer } = usePermissions();
  const [trainers, setTrainers] = useSyncedCollection('Trainer', []);
  const [name, setName] = useState('');
  const [editingId, setEditingId] = useState(null);
  const [editName, setEditName] = useState('');

  const addTrainer = () => {
    const trimmed = name.trim();
    if (!trimmed) return;
    if (trainers.some((t) => t.name.toLowerCase() === trimmed.toLowerCase())) {
      setName('');
      return;
    }
    setTrainers([...trainers, { id: uid(), name: trimmed, createdAt: new Date().toISOString() }]);
    setName('');
  };

  const removeTrainer = (id) => {
    setTrainers(trainers.filter((t) => t.id !== id));
  };

  const saveEdit = (id) => {
    const trimmed = editName.trim();
    if (!trimmed) {
      setEditingId(null);
      return;
    }
    setTrainers(trainers.map((t) => (t.id === id ? { ...t, name: trimmed } : t)));
    setEditingId(null);
  };

  if (!unlocked) {
    return (
      <div className="space-y-6">
        <Header />
        <PasscodeGate onSuccess={() => setUnlocked(true)} />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <Header />

      <GlassCard className="p-6">
        <h2 className="font-display font-bold text-lg flex items-center gap-2 mb-4">
          <UserPlus className="h-5 w-5 text-primary" /> Add Trainer
        </h2>
        <div className="flex gap-2">
          <input
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && addTrainer()}
            placeholder="Trainer name"
            className="glass-input flex-1 px-4 py-2.5"
          />
          <button
            onClick={addTrainer}
            className="rounded-xl bg-gradient-to-r from-primary to-accent2 text-primary-foreground font-semibold px-5 hover:opacity-90 transition flex items-center gap-2"
          >
            <UserPlus className="h-4 w-4" /> Add
          </button>
        </div>
      </GlassCard>

      <GlassCard className="p-6">
        <div className="flex items-center justify-between mb-4">
          <h2 className="font-display font-bold text-lg flex items-center gap-2">
            <Users className="h-5 w-5 text-accent2" /> Trainer Roster
          </h2>
          <span className="text-xs text-muted-foreground">{trainers.length} total</span>
        </div>

        {trainers.length === 0 ? (
          <p className="text-center py-8 text-muted-foreground">No trainers yet. Add one above.</p>
        ) : (
          <div className="space-y-2">
            {trainers.map((t) => (
              <div key={t.id} className="flex items-center justify-between rounded-xl bg-foreground/5 px-4 py-3">
                {editingId === t.id ? (
                  <div className="flex items-center gap-2 flex-1">
                    <input
                      autoFocus
                      value={editName}
                      onChange={(e) => setEditName(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') saveEdit(t.id);
                        if (e.key === 'Escape') setEditingId(null);
                      }}
                      className="glass-input flex-1 px-3 py-2"
                    />
                    <button onClick={() => saveEdit(t.id)} className="rounded-lg bg-accent2/20 text-accent2 px-3 py-2 text-sm hover:bg-accent2/30 transition">
                      Save
                    </button>
                    <button onClick={() => setEditingId(null)} className="rounded-lg bg-foreground/5 px-3 py-2 text-sm hover:bg-foreground/10 transition">
                      <X className="h-4 w-4" />
                    </button>
                  </div>
                ) : (
                  <>
                    <div className="flex items-center gap-3">
                      <div className="h-9 w-9 rounded-lg bg-gradient-to-br from-primary/30 to-accent2/30 flex items-center justify-center font-display font-bold">
                        {t.name.charAt(0).toUpperCase()}
                      </div>
                      <div>
                        <p className="font-medium">{t.name}</p>
                        <p className="text-xs text-muted-foreground">Added {new Date(t.createdAt).toLocaleDateString()}</p>
                      </div>
                    </div>
                    <div className="flex gap-1">
                      <button
                        onClick={() => {
                          setEditingId(t.id);
                          setEditName(t.name);
                        }}
                        className="rounded-lg p-2 hover:bg-foreground/10 transition text-muted-foreground hover:text-primary"
                      >
                        <Pencil className="h-4 w-4" />
                      </button>
                      {canRemoveTrainer && (
                        <button
                          onClick={() => removeTrainer(t.id)}
                          className="rounded-lg p-2 hover:bg-foreground/10 transition text-muted-foreground hover:text-destructive"
                          title="Remove trainer (super admin only)"
                        >
                          <Trash2 className="h-4 w-4" />
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            ))}
          </div>
        )}
      </GlassCard>

      <button
        onClick={() => setUnlocked(false)}
        className="text-sm text-muted-foreground hover:text-foreground transition flex items-center gap-2"
      >
        <ShieldCheck className="h-4 w-4" /> Lock admin panel
      </button>
    </div>
  );
}

function Header() {
  return (
    <div>
      <h1 className="font-display font-extrabold text-2xl md:text-3xl tracking-tight">Trainer Management</h1>
      <p className="text-muted-foreground mt-1 text-sm">Add, rename, or remove facilitator profiles. Protected by passcode.</p>
    </div>
  );
}