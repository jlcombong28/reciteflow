/**
 * Helpers for building per-attempt test questions with randomization.
 */

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/**
 * Build the ordered, option-capped question list for a single attempt.
 * Randomization is computed here so each examinee can see a different layout.
 */
export function buildAttemptQuestions(test, questions) {
  let qs = questions
    .filter((q) => (test.questionIds || []).includes(q.id))
    .filter((q) => q.type !== 'essay' && Array.isArray(q.options) && q.options.length > 0);
  if (test.randomizeQuestionOrder) qs = shuffle(qs);
  return qs.map((q) => ({
    id: q.id,
    text: q.text,
    textHtml: q.textHtml || '',
    type: q.type,
    correctAnswer: q.correctAnswer,
    options: buildOptions(q, test),
  }));
}

function buildOptions(q, test) {
  if (q.type === 'essay' || !q.options || !q.options.length) return q.options || [];
  const correct = q.correctAnswer;
  let distractors = q.options.filter((o) => o !== correct);
  if (test.randomizeChoiceOrder) distractors = shuffle(distractors);
  const cap = test.choicesPerQuestion > 0 ? test.choicesPerQuestion : q.options.length;
  const chosen = distractors.slice(0, Math.max(0, cap - 1));
  let final = correct ? [correct, ...chosen] : chosen;
  if (test.randomizeChoiceOrder) final = shuffle(final);
  return final;
}

export function publicTestUrl(testId) {
  return `${window.location.origin}/t/${testId}`;
}