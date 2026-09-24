/**
 * Helpers for building per-attempt test questions with randomization and the
 * rich option model, plus behavior-settings-driven per-item configuration.
 */

import { normalizeQuestion, isRatingType } from '@/lib/questionMeta';
import { defaultScaleConfig, ratingTargetLabel } from '@/lib/ratingScales';

export function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

export function getBehaviorSettings(test) {
  return test?.behavior_settings || {};
}

export function getQuestionOverride(test, qid) {
  return (test?.questions_override || []).find((o) => o.question_id === qid) || {};
}

/** Resolve per-item points + timer + retake config for a question in a test. */
export function itemConfig(test, q) {
  const ov = getQuestionOverride(test, q.id);
  const b = getBehaviorSettings(test);
  const timeMode = test?.time_limit_mode || 'per_quiz';

  let time_limit_sec = 0;
  if (timeMode === 'per_question') {
    const raw =
      ov.custom_time_limit_sec !== undefined && ov.custom_time_limit_sec !== ''
        ? Number(ov.custom_time_limit_sec)
        : Number(q.default_time_limit_sec || 0);
    time_limit_sec = raw > 0 ? Math.round(raw) : 0;
  }

  const rawPoints =
    ov.custom_points !== undefined && ov.custom_points !== ''
      ? Number(ov.custom_points)
      : Number(q.default_points ?? 1);
  const points = Number.isFinite(rawPoints) ? rawPoints : 1;

  return {
    points,
    time_limit_sec,
    max_retakes: Number(b.max_retakes_per_item ?? 1) || 0,
    allow_retake: !!b.allow_item_retake_on_wrong,
    remove_wrong_choice: !!b.remove_wrong_choice_on_retake,
    allow_review: !!b.allow_review_answers,
  };
}

/**
 * Build the ordered, option-capped question list for a single attempt.
 * Includes rating questions (likert / icon_rating / percentage_slider);
 * essay / identification (option-less, non-rating) questions are filtered out.
 */
export function buildAttemptQuestions(test, questions) {
  let qs = questions
    .filter((q) => (test.questionIds || []).includes(q.id))
    .filter((q) => {
      if (q.type === 'essay' && !isRatingType(q.question_type)) return false;
      if (isRatingType(q.question_type)) return true;
      return (q.options?.length || 0) > 0;
    });
  if (test.randomizeQuestionOrder) qs = shuffle(qs);

  return qs.map((raw) => {
    const q = normalizeQuestion(raw);
    const cfg = itemConfig(test, q);

    if (isRatingType(q.question_type)) {
      const graded = q.is_graded === true;
      return {
        id: q.id,
        text: q.text,
        textHtml: q.textHtml || '',
        type: 'rating',
        question_type: q.question_type,
        scale_config: q.scale_config && Object.keys(q.scale_config).length ? q.scale_config : defaultScaleConfig(q.question_type),
        is_graded: graded,
        rating_target: q.rating_target,
        correctAnswer: graded ? ratingTargetLabel(q) : '',
        general_rationale: q.general_rationale || '',
        ...cfg,
      };
    }

    let opts = q.options;
    if (test.randomizeChoiceOrder) opts = shuffle(opts);
    const cap = test.choicesPerQuestion > 0 ? test.choicesPerQuestion : opts.length;
    const correctOpts = opts.filter((o) => o.is_correct);
    const distractors = opts.filter((o) => !o.is_correct);
    let chosen = [...correctOpts, ...distractors.slice(0, Math.max(0, cap - correctOpts.length))];
    if (test.randomizeChoiceOrder) chosen = shuffle(chosen);

    return {
      id: q.id,
      text: q.text,
      textHtml: q.textHtml || '',
      type: q.type,
      question_type: q.question_type,
      options: chosen,
      correctAnswer: q.correctAnswer,
      correctIds: q.correctIds,
      general_rationale: q.general_rationale || '',
      ...cfg,
    };
  });
}

export function publicTestUrl(testId) {
  return `${window.location.origin}/t/${testId}`;
}