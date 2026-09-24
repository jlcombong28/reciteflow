/**
 * Rating & scale question helpers shared by the Question Bank editor,
 * the Test Simulator runner, results, and reports.
 *
 * Rating question_types: likert, icon_rating, percentage_slider.
 * Each produces a numeric value; `is_graded` decides whether the item
 * counts toward the score (graded, with a `rating_target`) or is
 * survey-style (recorded, excluded from score + pass/fail).
 */

export const RATING_TYPES = ['likert', 'icon_rating', 'percentage_slider'];

export const RATING_TYPE_LABELS = {
  likert: 'Likert Scale',
  icon_rating: 'Star / Heart / Like',
  percentage_slider: 'Percentage Slider',
};

export const ICON_OPTIONS = [
  { value: 'star', label: 'Stars', Icon: 'Star' },
  { value: 'heart', label: 'Hearts', Icon: 'Heart' },
  { value: 'like', label: 'Thumbs Up', Icon: 'ThumbsUp' },
];

export const LIKERT_5 = ['Strongly Disagree', 'Disagree', 'Neutral', 'Agree', 'Strongly Agree'];
export const LIKERT_7 = [
  'Strongly Disagree',
  'Disagree',
  'Slightly Disagree',
  'Neutral',
  'Slightly Agree',
  'Agree',
  'Strongly Agree',
];

export function isRatingType(qt) {
  return RATING_TYPES.includes(qt);
}

export function defaultScaleConfig(qt) {
  if (qt === 'likert') return { points: 5, labels: [...LIKERT_5] };
  if (qt === 'icon_rating') return { icon: 'star', max: 5 };
  if (qt === 'percentage_slider') return { min: 0, max: 100, step: 5 };
  return {};
}

/** Numeric values the scale can produce, in order. */
export function scaleValues(q) {
  const cfg = q?.scale_config || {};
  const qt = q?.question_type;
  if (qt === 'likert') return Array.from({ length: cfg.points || 5 }, (_, i) => i + 1);
  if (qt === 'icon_rating') return Array.from({ length: cfg.max || 5 }, (_, i) => i + 1);
  if (qt === 'percentage_slider') {
    const min = Number(cfg.min ?? 0);
    const max = Number(cfg.max ?? 100);
    const step = Number(cfg.step) || 5;
    if (step <= 0 || max < min) return [min];
    const vals = [];
    for (let v = min; v <= max; v += step) vals.push(v);
    if (vals[vals.length - 1] !== max) vals.push(max);
    return vals;
  }
  return [];
}

/** Human label for a chosen value, e.g. "Agree" or "4 stars" or "75%". */
export function valueLabel(q, value) {
  if (value == null || value === '') return '—';
  const v = Number(value);
  const cfg = q?.scale_config || {};
  const qt = q?.question_type;
  if (qt === 'likert') return (cfg.labels || [])[v - 1] || `Level ${v}`;
  if (qt === 'icon_rating') {
    const icon = cfg.icon || 'star';
    return `${v} ${icon}${v === 1 ? '' : 's'}`;
  }
  if (qt === 'percentage_slider') return `${v}%`;
  return String(v);
}

export function ratingTargetLabel(q) {
  if (q?.rating_target == null || q.rating_target === '') return '';
  return valueLabel(q, Number(q.rating_target));
}

/** Compact summary of a rating question's scale for cards/lists. */
export function scaleSummary(q) {
  const cfg = q?.scale_config || {};
  const qt = q?.question_type;
  if (qt === 'likert') return `${cfg.points || 5}-point Likert`;
  if (qt === 'icon_rating') return `${cfg.max || 5} ${cfg.icon || 'star'}${(cfg.max || 5) === 1 ? '' : 's'}`;
  if (qt === 'percentage_slider') return `${cfg.min ?? 0}–${cfg.max ?? 100}% (step ${cfg.step || 5})`;
  return '';
}