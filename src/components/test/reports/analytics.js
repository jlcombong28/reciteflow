/**
 * Psychometric + performance helpers for the Test Simulator reports.
 */

import { isRatingType, valueLabel, scaleValues } from '@/lib/ratingScales';

export function pct(score, total) {
  if (!total) return 0;
  return (score / total) * 100;
}

/**
 * Difficulty Index (p) = proportion of examinees who answered correctly.
 * Higher p = easier item.
 */
export function difficultyInterpretation(p) {
  if (p >= 0.8) return { label: 'Very Easy', tone: 'easy' };
  if (p >= 0.6) return { label: 'Easy', tone: 'easy' };
  if (p >= 0.4) return { label: 'Moderate', tone: 'moderate' };
  if (p >= 0.2) return { label: 'Difficult', tone: 'difficult' };
  return { label: 'Very Difficult', tone: 'verydifficult' };
}

/**
 * Discrimination Index (B-index) = (correct in upper 27%) - (correct in lower 27%),
 * ranked by each examinee's overall test score. Higher = better discrimination.
 */
export function discriminationInterpretation(d) {
  if (d < 0) return { label: 'Negative', tone: 'negative' };
  if (d >= 0.4) return { label: 'Excellent', tone: 'excellent' };
  if (d >= 0.3) return { label: 'Good', tone: 'good' };
  if (d >= 0.2) return { label: 'Fair', tone: 'fair' };
  if (d >= 0.1) return { label: 'Poor', tone: 'poor' };
  return { label: 'Very Poor', tone: 'verypoor' };
}

function distributionFor(respondents, q) {
  const vals = scaleValues(q);
  const counts = {};
  respondents.forEach((r) => {
    const v = r.chosen;
    if (v == null || v === '') return;
    counts[String(v)] = (counts[String(v)] || 0) + 1;
  });
  return vals.map((v) => ({ value: v, label: valueLabel(q, v), count: counts[String(v)] || 0 }));
}

/**
 * Per-question stats across the supplied (already-filtered) attempts.
 * Each attempt's `answers` is [{ questionId, chosen, correct }].
 * Rating questions carry a `distribution`; survey-style rating items are
 * marked isSurvey (no difficulty/discrimination).
 */
export function computeQuestionStats(attempts, questions) {
  const byQ = {};
  attempts.forEach((a) => {
    const apct = pct(a.score, a.total);
    (a.answers || []).forEach((ans) => {
      const qid = ans.questionId;
      if (!qid) return;
      if (!byQ[qid]) byQ[qid] = [];
      byQ[qid].push({ correct: !!ans.chosen && ans.chosen === ans.correct, pct: apct, chosen: ans.chosen });
    });
  });

  return Object.entries(byQ)
    .map(([qid, respondents]) => {
      const q = questions.find((x) => x.id === qid);
      const qt = q?.question_type;
      const isRating = isRatingType(qt);
      const isSurvey = isRating && q?.is_graded === false;
      const n = respondents.length;
      const correctCount = respondents.filter((r) => r.correct).length;
      const p = isSurvey ? null : n ? correctCount / n : 0;

      let d = null;
      if (!isSurvey) {
        const sorted = [...respondents].sort((a, b) => b.pct - a.pct);
        const grp = Math.max(1, Math.round(n * 0.27));
        const upper = sorted.slice(0, grp);
        const lower = sorted.slice(-grp);
        if (upper.length && lower.length) {
          const u = upper.filter((r) => r.correct).length / upper.length;
          const l = lower.filter((r) => r.correct).length / lower.length;
          d = u - l;
        }
      }
      return {
        questionId: qid,
        text: q?.text || '(question missing)',
        group: q?.group || '',
        type: qt || '',
        isRating,
        isSurvey,
        n,
        correct: correctCount,
        p,
        pLabel: isSurvey ? { label: 'Survey', tone: 'na' } : p === null ? { label: '—', tone: 'na' } : difficultyInterpretation(p),
        d,
        dLabel: isSurvey || d === null ? { label: '—', tone: 'na' } : discriminationInterpretation(d),
        distribution: isRating ? distributionFor(respondents, q) : null,
      };
    })
    .sort((a, b) => {
      if (a.p === null && b.p === null) return 0;
      if (a.p === null) return 1;
      if (b.p === null) return -1;
      return a.p - b.p;
    });
}

/**
 * Performance summary per test session.
 */
export function computePerformanceSummary(attempts, tests) {
  const byTest = {};
  attempts.forEach((a) => {
    if (!byTest[a.testId]) byTest[a.testId] = [];
    byTest[a.testId].push(a);
  });

  return tests
    .map((t) => {
      const subs = byTest[t.id] || [];
      const n = subs.length;
      const avg = n ? subs.reduce((s, a) => s + pct(a.score, a.total), 0) / n : 0;
      const passed = subs.filter((a) => a.passed).length;
      const passRate = n ? (passed / n) * 100 : 0;
      return {
        id: t.id,
        title: t.title,
        batchName: t.batchName || '',
        n,
        avg,
        passRate,
        passed,
        passMark: t.passMark || 0,
      };
    })
    .filter((r) => r.n > 0)
    .sort((a, b) => b.n - a.n);
}