import { Star, Heart, ThumbsUp } from 'lucide-react';
import {
  ICON_OPTIONS,
  LIKERT_5,
  LIKERT_7,
  defaultScaleConfig,
  scaleValues,
  valueLabel,
} from '@/lib/ratingScales';

const ICONS = { star: Star, heart: Heart, like: ThumbsUp };

/**
 * Scale configuration editor for rating questions, shown in the Question Bank
 * in place of the option list. Configures the scale, the graded/survey toggle,
 * and (when graded) the target rating that earns points.
 */
export default function RatingEditor({ editing, setEditing }) {
  const qt = editing.question_type;
  const cfg = editing.scale_config && Object.keys(editing.scale_config).length
    ? editing.scale_config
    : defaultScaleConfig(qt);
  const graded = !!editing.is_graded;

  const updateCfg = (patch) => setEditing({ ...editing, scale_config: { ...cfg, ...patch } });
  const setGraded = (v) => setEditing({ ...editing, is_graded: v, rating_target: v ? editing.rating_target : '' });
  const setTarget = (v) => setEditing({ ...editing, rating_target: v });
  const values = scaleValues({ question_type: qt, scale_config: cfg });

  return (
    <div className="space-y-4">
      {qt === 'likert' && <LikertConfig cfg={cfg} updateCfg={updateCfg} />}
      {qt === 'icon_rating' && <IconConfig cfg={cfg} updateCfg={updateCfg} />}
      {qt === 'percentage_slider' && <SliderConfig cfg={cfg} updateCfg={updateCfg} />}

      <div className="rounded-xl border border-foreground/10 bg-foreground/[0.02] p-3">
        <p className="text-xs text-muted-foreground mb-2 uppercase tracking-wider">Preview</p>
        <RatingPreview qt={qt} cfg={cfg} />
      </div>

      <div className="rounded-xl border border-foreground/10 p-3">
        <div className="flex items-center justify-between gap-3">
          <div>
            <p className="text-sm font-medium">Graded</p>
            <p className="text-xs text-muted-foreground">When on, a target rating earns points. When off, the response is recorded but excluded from the score.</p>
          </div>
          <button
            type="button"
            onClick={() => setGraded(!graded)}
            className={`relative h-7 w-12 rounded-full transition shrink-0 ${graded ? 'bg-accent2' : 'bg-foreground/15'}`}
          >
            <span className={`absolute top-0.5 h-6 w-6 rounded-full bg-foreground transition-all ${graded ? 'left-[1.375rem]' : 'left-0.5'}`} />
          </button>
        </div>
        {graded ? (
          <div className="mt-3">
            <label className="text-sm text-muted-foreground">Target rating (correct answer)</label>
            <TargetPicker qt={qt} cfg={cfg} values={values} target={editing.rating_target} setTarget={setTarget} />
          </div>
        ) : (
          <p className="mt-2 text-xs text-muted-foreground">Survey-style — responses are collected but not scored.</p>
        )}
      </div>
    </div>
  );
}

function LikertConfig({ cfg, updateCfg }) {
  const setPoints = (p) => {
    const labels = p === 7 ? [...LIKERT_7] : [...LIKERT_5];
    updateCfg({ points: p, labels });
  };
  const setLabel = (i, v) => {
    const labels = [...(cfg.labels || [])];
    labels[i] = v;
    updateCfg({ labels });
  };
  const labels = cfg.labels && cfg.labels.length === cfg.points ? cfg.labels : (cfg.points === 7 ? LIKERT_7 : LIKERT_5);
  return (
    <div className="space-y-3">
      <div>
        <label className="text-sm text-muted-foreground">Scale points</label>
        <div className="flex gap-2 mt-1">
          {[5, 7].map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => setPoints(p)}
              className={`rounded-lg px-4 py-2 text-sm font-medium border transition ${(cfg.points || 5) === p ? 'border-primary bg-primary/10 text-primary' : 'border-foreground/10 text-muted-foreground hover:bg-foreground/5'}`}
            >
              {p}-point
            </button>
          ))}
        </div>
      </div>
      <div>
        <label className="text-sm text-muted-foreground">Point labels</label>
        <div className="grid sm:grid-cols-2 gap-2 mt-1">
          {labels.map((l, i) => (
            <div key={i} className="flex items-center gap-2">
              <span className="h-7 w-7 shrink-0 rounded-lg bg-foreground/10 flex items-center justify-center text-xs font-bold">{i + 1}</span>
              <input value={l} onChange={(e) => setLabel(i, e.target.value)} className="glass-input flex-1 px-3 py-2 text-sm" />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function IconConfig({ cfg, updateCfg }) {
  const setIcon = (icon) => updateCfg({ icon });
  const setMax = (max) => updateCfg({ max: Math.max(2, Math.min(10, Number(max) || 5)) });
  return (
    <div className="space-y-3">
      <div>
        <label className="text-sm text-muted-foreground">Icon set</label>
        <div className="flex gap-2 mt-1">
          {ICON_OPTIONS.map((opt) => {
            const Icon = ICONS[opt.Icon] || Star;
            const active = (cfg.icon || 'star') === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setIcon(opt.value)}
                className={`flex items-center gap-2 rounded-lg px-4 py-2 text-sm font-medium border transition ${active ? 'border-primary bg-primary/10 text-primary' : 'border-foreground/10 text-muted-foreground hover:bg-foreground/5'}`}
              >
                <Icon className="h-4 w-4" /> {opt.label}
              </button>
            );
          })}
        </div>
      </div>
      <div className="max-w-[160px]">
        <label className="text-sm text-muted-foreground">Max count (2–10)</label>
        <input type="number" min={2} max={10} value={cfg.max || 5} onChange={(e) => setMax(e.target.value)} className="glass-input w-full px-3 py-2.5 mt-1" />
      </div>
    </div>
  );
}

function SliderConfig({ cfg, updateCfg }) {
  return (
    <div className="grid grid-cols-3 gap-3">
      <div>
        <label className="text-sm text-muted-foreground">Min</label>
        <input type="number" value={cfg.min ?? 0} onChange={(e) => updateCfg({ min: Number(e.target.value) || 0 })} className="glass-input w-full px-3 py-2.5 mt-1" />
      </div>
      <div>
        <label className="text-sm text-muted-foreground">Max</label>
        <input type="number" value={cfg.max ?? 100} onChange={(e) => updateCfg({ max: Number(e.target.value) || 100 })} className="glass-input w-full px-3 py-2.5 mt-1" />
      </div>
      <div>
        <label className="text-sm text-muted-foreground">Step</label>
        <input type="number" min={1} value={cfg.step || 5} onChange={(e) => updateCfg({ step: Math.max(1, Number(e.target.value) || 5) })} className="glass-input w-full px-3 py-2.5 mt-1" />
      </div>
    </div>
  );
}

function TargetPicker({ qt, cfg, values, target, setTarget }) {
  if (qt === 'percentage_slider') {
    return (
      <input
        type="number"
        min={cfg.min ?? 0}
        max={cfg.max ?? 100}
        step={cfg.step || 5}
        value={target ?? ''}
        onChange={(e) => setTarget(Number(e.target.value))}
        className="glass-input w-full px-4 py-2.5 mt-1"
      />
    );
  }
  return (
    <select value={target ?? ''} onChange={(e) => setTarget(Number(e.target.value))} className="glass-input w-full px-4 py-2.5 mt-1">
      <option value="">Select target…</option>
      {values.map((v) => (
        <option key={v} value={v}>
          {valueLabel({ question_type: qt, scale_config: cfg }, v)}
        </option>
      ))}
    </select>
  );
}

function RatingPreview({ qt, cfg }) {
  if (qt === 'likert') {
    const labels = cfg.labels && cfg.labels.length === cfg.points ? cfg.labels : (cfg.points === 7 ? LIKERT_7 : LIKERT_5);
    return (
      <div className="grid sm:grid-cols-2 gap-1.5">
        {labels.map((l, i) => (
          <div key={i} className="flex items-center gap-2 rounded-lg border border-foreground/10 bg-foreground/[0.02] px-3 py-2 text-sm">
            <span className="h-6 w-6 rounded-md bg-foreground/10 flex items-center justify-center text-xs font-bold">{i + 1}</span>
            <span>{l}</span>
          </div>
        ))}
      </div>
    );
  }
  if (qt === 'icon_rating') {
    const Icon = ICONS[cfg.icon || 'star'] || Star;
    const max = cfg.max || 5;
    return (
      <div className="flex items-center gap-1.5">
        {Array.from({ length: max }, (_, i) => (
          <Icon key={i} className="h-7 w-7 text-accent2 fill-accent2" />
        ))}
      </div>
    );
  }
  if (qt === 'percentage_slider') {
    return (
      <div>
        <input type="range" min={cfg.min ?? 0} max={cfg.max ?? 100} step={cfg.step || 5} defaultValue={cfg.min ?? 0} disabled className="w-full accent-primary" />
        <div className="flex justify-between text-xs text-muted-foreground mt-1">
          <span>{cfg.min ?? 0}%</span>
          <span>{cfg.max ?? 100}%</span>
        </div>
      </div>
    );
  }
  return null;
}