export const GRADE7_QUESTION_POOL_VERSION = 'g7-1d1y-v8';
const SCORES = [10, 15, 20];

export function recordedCriteria(question, points) {
    const base = question.rubric || [];
    if (!Array.isArray(base) || !SCORES.includes(points)) return null;

    let criteria = question.rubrics?.[points];
    if (question.allowed_points) {
        if (!question.allowed_points.includes(points)) return null;
    } else {
        const examples = question.rubric_point_examples?.[points];
        if (examples && Object.keys(examples).length === base.length) {
            criteria = base.map(criterion => ({
                ...criterion,
                points: examples[criterion.id]
            }));
        } else {
            criteria = base;
        }
    }

    if (!Array.isArray(criteria) || !criteria.length) return null;
    if (new Set(criteria.map(criterion => criterion.id)).size !== criteria.length ||
        criteria.some(criterion => !criterion.id || !criterion.text ||
            !Number.isInteger(criterion.points) || criterion.points < 1)) return null;
    return criteria.reduce((sum, criterion) => sum + criterion.points, 0) === points
        ? criteria
        : null;
}

export function recordedScores(question) {
    return SCORES.filter(points => recordedCriteria(question, points));
}

function compatible(question, selected) {
    return selected.every(({ question: other }) =>
        other.id !== question.id &&
        (!question.family_id || other.family_id !== question.family_id) &&
        !question.incompatible_with?.includes(other.id) &&
        !other.incompatible_with?.includes(question.id)
    );
}

function extendTotals(totals, scores, maximum) {
    const next = new Set();
    for (const total of totals) {
        for (const score of scores) {
            if (total + score <= maximum) next.add(total + score);
        }
    }
    return next;
}

export function assignRecordedExamPoints(questions, targetTotal = 100) {
    let states = new Map([[0, []]]);
    for (const question of questions) {
        const next = new Map();
        for (const [sum, previous] of states) {
            for (const points of recordedScores(question)) {
                const total = sum + points;
                if (total <= targetTotal && !next.has(total)) next.set(total, [...previous, points]);
            }
        }
        states = next;
    }
    const points = states.get(targetTotal);
    if (!points) throw new Error('Bu soruların kayıtlı rubrikleriyle toplam puan oluşturulamadı.');
    return Object.fromEntries(questions.map((question, i) => [question.id, points[i]]));
}

export function selectGrade7Exam({ questions, quota, historyStats, targetTotal = 100, random = Math.random, visualTarget = 0, isMeaningfulVisual = () => false }) {
    const slots = [];
    for (const [outcome, counts] of Object.entries(quota)) {
        for (const [difficulty, count] of Object.entries(counts)) {
            if (!count) continue;
            const candidates = questions
                .filter(question => question.outcome_id === outcome && question.difficulty === difficulty)
                .map(question => ({
                    question,
                    scores: recordedScores(question),
                    ...historyStats(question),
                    tie: random(),
                    visual: visualTarget > 0 ? Number(isMeaningfulVisual(question)) : 0
                }))
                .filter(candidate => candidate.scores.length)
                .sort((a, b) => a.count - b.count || a.last - b.last || a.tie - b.tie);
            for (let i = 0; i < count; i++) slots.push(candidates);
        }
    }
    slots.sort((a, b) => a.length - b.length);

    const suffixTotals = new Array(slots.length + 1);
    suffixTotals[slots.length] = new Set([0]);
    for (let i = slots.length - 1; i >= 0; i--) {
        suffixTotals[i] = extendTotals(
            suffixTotals[i + 1],
            new Set(slots[i].flatMap(candidate => candidate.scores)),
            targetTotal
        );
    }

    const suffixVisuals = new Array(slots.length + 1).fill(0);
    for (let i = slots.length - 1; i >= 0; i--) {
        suffixVisuals[i] = suffixVisuals[i + 1] + Number(slots[i].some(candidate => candidate.visual));
    }

    const selected = [];
    let best = null;
    let visited = 0;
    const optimizationLimit = 6000;
    let minimumVisuals = Math.min(visualTarget, suffixVisuals[0]);

    function search(index, totals, repeats, repeatCount, avoidedPairs, recency, visuals) {
        if (visuals + suffixVisuals[index] < minimumVisuals) return;
        if (best && (visited >= optimizationLimit || (
            repeats > best.repeats ||
            (repeats === best.repeats && repeatCount > best.repeatCount) ||
            (repeats === best.repeats && repeatCount === best.repeatCount && avoidedPairs > best.avoidedPairs)
        ))) return;
        if (![...totals].some(total => suffixTotals[index].has(targetTotal - total))) return;

        visited++;
        if (index === slots.length) {
            if (!best || repeats < best.repeats ||
                (repeats === best.repeats && repeatCount < best.repeatCount) ||
                (repeats === best.repeats && repeatCount === best.repeatCount && avoidedPairs < best.avoidedPairs) ||
                (repeats === best.repeats && repeatCount === best.repeatCount &&
                    avoidedPairs === best.avoidedPairs && recency < best.recency)) {
                best = { candidates: [...selected], repeats, repeatCount, avoidedPairs, recency };
            }
            return;
        }
        for (const candidate of slots[index]) {
            if (!compatible(candidate.question, selected)) continue;
            if (index > 0 && slots[index] === slots[index - 1] &&
                slots[index].indexOf(candidate) <= slots[index].indexOf(selected.at(-1))) continue;

            const preferences = selected.filter(({ question }) =>
                candidate.question.prefer_separate_from?.includes(question.id) ||
                question.prefer_separate_from?.includes(candidate.question.id)
            ).length;
            selected.push(candidate);
            search(index + 1, extendTotals(totals, candidate.scores, targetTotal),
                repeats + Number(candidate.count > 0), repeatCount + candidate.count,
                avoidedPairs + preferences, recency + candidate.last, visuals + candidate.visual);
            selected.pop();
            if (best?.repeats === 0 && best.avoidedPairs === 0) return;
        }
    }

    do {
        visited = 0;
        search(0, new Set([0]), 0, 0, 0, 0, 0);
    } while (!best && minimumVisuals-- > 0);
    if (!best) throw new Error('Kota ve kayıtlı rubriklerle 100 puanlık prova bulunamadı. Mevcut çalışma korundu.');

    const chosen = best.candidates.map(candidate => candidate.question);
    return {
        questions: chosen,
        repeats: best.repeats,
        visualCount: best.candidates.reduce((count, candidate) => count + candidate.visual, 0),
        questionPoints: assignRecordedExamPoints(chosen, targetTotal)
    };
}
