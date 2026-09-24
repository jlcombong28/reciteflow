import { Star, Heart, ThumbsUp, CheckCircle2 } from 'lucide-react';
import { scaleValues, valueLabel } from '@/lib/ratingScales';

/**
 * Runtime control for rating questions in the Test Simulator runner.
 * Likert → labeled buttons; icon_rating → tappable icons; percentage_slider → range.
 */
export default function RatingControl({ question, value, onPick, disabled, revealed, isCorrect }) {
  const qt = question.question_type;
  const cfg = question.scale_config || {};
  const vals = scaleValues(question);
  const numVal = value == null || value === '' ? null : Number(value);
  const target = question.is_graded ? Number(question.rating_target) : null;

  if (qt === 'likert') {
    const labels = cfg.labels && cfg.labels.length === cfg.points ? cfg.labels : [];
    return (
      <div className="grid gap-2 sm:grid-cols-2">
        {vals.map((v) => {
          const selected = numVal === v;
          const showCorrect = revealed && target !== null && target === v;
          const showWrong = revealed && selected && target !== null && target !== v;
          return (
            <button
              key={v}
              type="button"
              disabled={disabled}
              onClick={() => onPick(v)}
              className={`rounded-xl border px-4 py-3.5 flex items-center gap-3 text-left transition-all w-full ${
                showCorrect
                  ? 'border-accent2 bg-accent2/15 glow-accent2'
                  : showWrong
                  ? 'border-destructive bg-destructive/15'
                  : selected
                  ? 'border-primary bg-primary/10'
                  : disabled
                  ? 'border-foreground/10 bg-foreground/5 opacity-60'
                  : 'border-foreground/10 bg-foreground/5 hover:border-primary/40 hover:bg-primary/5'
              }`}
            >
              <span className="h-8 w-8 shrink-0 rounded-lg bg-foreground/10 flex items-center justify-center text-sm font-bold font-display">{v}</span>
              <span className="font-medium">{labels[v - 1] || `Level ${v}`}</span>
              {showCorrect && <CheckCircle2 className="h-5 w-5 text-accent2 ml-auto" />}
            </button>
          );
        })}
      </div>
    );
  }

  if (qt === 'icon_rating') {
    const icons = { star: Star, heart: Heart, like: ThumbsUp };
    const Icon = icons[cfg.icon || 'star'] || Star;
    return (
      <div className="flex flex-col items-center gap-3">
        <div className="flex items-center justify-center gap-2 flex-wrap">
          {vals.map((v) => {
            const active = numVal != null && numVal >= v;
            const isEdge = numVal === v;
            const showCorrect = revealed && target === v;
            return (
              <button
                key={v}
                type="button"
                disabled={disabled}
                onClick={() => onPick(v)}
                className={`h-12 w-12 rounded-xl flex items-center justify-center transition-all ${
                  showCorrect
                    ? 'bg-accent2/20 ring-2 ring-accent2'
                    : active
                    ? 'bg-accent2/15'
                    : disabled
                    ? 'opacity-50'
                    : 'hover:bg-foreground/10'
                }`}
                aria-label={`Rate ${v}`}
              >
                <Icon className={`h-7 w-7 ${active ? 'text-accent2 fill-accent2' : 'text-foreground/25'}`} />
              </button>
            );
          })}
        </div>
        <p className="text-sm text-muted-foreground">{numVal != null ? valueLabel(question, numVal) : 'Tap to rate'}</p>
      </div>
    );
  }

  if (qt === 'percentage_slider') {
    const min = Number(cfg.min ?? 0);
    const max = Number(cfg.max ?? 100);
    const step = Number(cfg.step) || 5;
    return (
      <div className="flex flex-col items-center gap-3 max-w-xl mx-auto w-full">
        <p className="font-display font-bold text-4xl text-gradient">{numVal != null ? `${numVal}%` : '—'}</p>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={numVal ?? min}
          disabled={disabled}
          onChange={(e) => onPick(Number(e.target.value))}
          className="w-full accent-primary h-2"
        />
        <div className="flex justify-between w-full text-xs text-muted-foreground">
          <span>{min}%</span>
          <span>{max}%</span>
        </div>
      </div>
    );
  }

  return null;
}