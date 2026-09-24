/**
 * Shared multi-attempt scoring engine.
 *
 * Each item carries a per-attempt history:
 *   { attempt_number, selected_option_ids, is_correct, points_awarded, time_spent_seconds }
 * The configured strategy decides how the item's awarded points are derived
 * from that history, applying the item's points weight (custom override or
 * the question's default_points).
 */

export const SCORING_STRATEGIES = [
  { value: 'first_attempt', label: 'First attempt' },
  { value: 'last_attempt', label: 'Last attempt' },
  { value: 'highest_attempt', label: 'Best attempt' },
  { value: 'average_attempt', label: 'Average' },
];

function cleanHistory(history) {
  return (Array.isArray(history) ? history : []).filter((h) => h && h.is_correct !== undefined);
}

/** Awarded points + correctness verdict for a single item. */
export function scoreItem(item, strategy = 'last_attempt') {
  const hist = cleanHistory(item.history);
  const points = Number(item.default_points ?? item.points ?? 1) || 0;
  if (!hist.length) return { points: 0, isCorrect: false, attempts: 0 };

  let award = 0;
  let isCorrect = false;
  switch (strategy) {
    case 'first_attempt': {
      const f = hist[0];
      isCorrect = !!f.is_correct;
      award = isCorrect ? points : 0;
      break;
    }
    case 'highest_attempt': {
      isCorrect = hist.some((h) => h.is_correct);
      award = isCorrect ? points : 0;
      break;
    }
    case 'average_attempt': {
      const sum = hist.reduce((s, h) => s + (h.is_correct ? points : 0), 0);
      award = sum / hist.length;
      isCorrect = award > 0;
      break;
    }
    case 'last_attempt':
    default: {
      const l = hist[hist.length - 1];
      isCorrect = !!l.is_correct;
      award = isCorrect ? points : 0;
      break;
    }
  }
  return { points: award, isCorrect, attempts: hist.length };
}

/** Aggregate score across all items. Survey-style rating items
 *  (graded === false) are excluded from both score and max. */
export function scoreTest(items, strategy = 'last_attempt') {
  let score = 0;
  let max = 0;
  items.forEach((it) => {
    if (it.graded === false) return;
    const r = scoreItem(it, strategy);
    score += r.points;
    max += Number(it.default_points ?? it.points ?? 1) || 0;
  });
  const pct = max ? Math.round((score / max) * 100) : 0;
  return { score, max, pct };
}