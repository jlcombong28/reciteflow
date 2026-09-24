/**
 * Helpers for the rich Question option model.
 *
 * Options are stored as objects: { id, text, is_correct, option_rationale }.
 * Legacy questions (string options) are normalized on read so every consumer
 * can treat options uniformly. `correctAnswer` (text) and `correctIds` are
 * derived for backwards compatibility with search and the live stage.
 */

export function normalizedOptions(q) {
  const opts = Array.isArray(q?.options) ? q.options : [];
  if (opts.length && typeof opts[0] === 'object') {
    return opts.map((o, i) => ({
      id: o.id || `opt-${i}`,
      text: o.text || '',
      is_correct: !!o.is_correct,
      option_rationale: o.option_rationale || '',
    }));
  }
  const correct = q?.correctAnswer || '';
  return opts.map((t, i) => ({
    id: `opt-${i}`,
    text: String(t || ''),
    is_correct: String(t) === correct,
    option_rationale: '',
  }));
}

export function inferQuestionType(q) {
  if (q?.question_type) return q.question_type;
  if (!q) return 'single_choice';
  const opts = normalizedOptions(q);
  if (q.type === 'essay' || opts.length === 0) return 'identification';
  if (opts.length === 2) return 'true_false';
  const correctCount = opts.filter((o) => o.is_correct).length;
  return correctCount > 1 ? 'multiple_choice' : 'single_choice';
}

/** Returns a question with normalized object options + derived correct fields. */
export function normalizeQuestion(q) {
  if (!q) return q;
  const options = normalizedOptions(q);
  const correct = options.find((o) => o.is_correct);
  const correctAnswer = correct ? correct.text : q.correctAnswer || '';
  return {
    ...q,
    options,
    correctAnswer,
    correctIds: options.filter((o) => o.is_correct).map((o) => o.id),
    question_type: q.question_type || inferQuestionType({ ...q, options }),
  };
}

/** Build option objects from editor parallel arrays. Filters empty text. */
export function buildOptionObjects(texts = [], correctTexts = [], rationales = []) {
  return (texts || [])
    .map((t, i) => ({
      id: `opt-${i}`,
      text: String(t || '').trim(),
      is_correct: (correctTexts || []).includes(String(t || '').trim()),
      option_rationale: rationales?.[i] || '',
    }))
    .filter((o) => o.text);
}

export const QUESTION_TYPE_LABELS = {
  single_choice: 'Single Choice',
  multiple_choice: 'Multiple Choice',
  true_false: 'True / False',
  identification: 'Identification',
  likert: 'Likert Scale',
  icon_rating: 'Star / Heart / Like',
  percentage_slider: 'Percentage Slider',
};

export const RATING_QUESTION_TYPES = ['likert', 'icon_rating', 'percentage_slider'];

export function isRatingType(qt) {
  return RATING_QUESTION_TYPES.includes(qt);
}