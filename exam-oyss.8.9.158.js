const difficulties = ['easy', 'medium', 'hard'];

// Reviewed full-skill roots for the active OYSS bank.
export const requiredSkillRoots = {
    'FB.5.2.1': [
        'FB521-V2-E01-D1', 'FB521-V2-E02-D1', 'FB521-V2-E03-D2', 'FB521-V2-E04',
        'FB521-V2-M02-D1', 'FB521-V2-M03-D1', 'FB521-V2-M04-D2', 'FB521-V2-H01', 'FB521-V2-H02'
    ],
    'FB.6.3.6': [
        'FB636-A-E01-D3', 'FB636-A-E02-D3', 'FB636-V1-E02-D2', 'FB636-A-M02', 'FB636-A-H01', 'FB636-OYSS-A3-M01'
    ],
    'FB.7.2.1': [
        'FB721-B-V1-E01-D3', 'FB721-V8-E05-D3', 'FB721-B-V1-M01', 'FB721-C-P2-H01-D3', 'FB721-OYSS-A2-H01', 'FB721-OYSS-A9-M01'
    ],
    'FB.7.2.2': [
        'FB722-V8-E01-D1', 'FB722-V8-E06-D1', 'FB722-PILOT-V2-1',
        'FB722-B-V1-M01-D1', 'FB722-V8-M04', 'FB722-B-V2-H01', 'FB722-V8-H01'
    ]
};

export function oyssCriteria(question, points) {
    if (question.allowed_points && !question.allowed_points.includes(points)) return null;
    const example = question.rubric_point_examples?.[points];
    const criteria = question.rubrics?.[points] ?? (example
        ? question.rubric?.map(item => ({ ...item, points: example[item.id] }))
        : question.rubric);
    if (!criteria?.length || new Set(criteria.map(item => item.id)).size !== criteria.length ||
        criteria.some(item => !item.id || !item.text || !Number.isInteger(item.points) || item.points < 1) ||
        criteria.reduce((total, item) => total + item.points, 0) !== points) return null;
    return criteria;
}

// FenUp X prova standardı (resmî OYSS kotası değildir): en az iki görsel/veri temelli soru.
export function hasExamEvidence(q) {
    return !!(q?.table?.rows?.length ||
        (q?.visual?.kind === 'image' && (q.visual.asset || q.visual.url || q.visual.print_asset)) ||
        q?.visual?.kind === 'html_card');
}
export function semanticConflict(a,b) {
    const aa = a.assessed_facts || [], ba = b.assessed_facts || [];
    return aa.some(f => ba.includes(f) || (b.provided_facts || []).includes(f))
        || ba.some(f => (a.provided_facts || []).includes(f));
}

export function selectOyss({ questions, scenario, profile, historyStats = () => ({ count: 0, last: 0 }), random = Math.random, minEvidence = 2 }) {
    const length = scenario.question_count;
    const rows = scenario.allocation;
    if (!profile || rows.reduce((sum, row) => sum + row.count, 0) !== length ||
        difficulties.reduce((sum, difficulty) => sum + profile.counts[difficulty], 0) !== length) {
        throw new Error('Bu senaryonun OYSS dağılımı geçersiz.');
    }
    const groups = rows.map(row => {
        const skillRoots = requiredSkillRoots[row.outcome_id];
        const candidates = questions.filter(q => q.outcome_id === row.outcome_id && difficulties.includes(q.difficulty)).map(q => {
            const [low, high] = profile.point_ranges[q.difficulty];
            const scores = Array.from({ length: high - low + 1 }, (_, i) => low + i)
                .filter(points => oyssCriteria(q, points))
                .sort((a, b) => Number(a % 5 !== 0) - Number(b % 5 !== 0) || a - b);
            return { q, scores, fullSkill: skillRoots?.includes(q.id), ...historyStats(q), tie: random() };
        }).filter(candidate => candidate.scores.length && (!skillRoots || row.count > 1 || candidate.fullSkill))
            .sort((a, b) => a.count - b.count || a.last - b.last || a.tie - b.tie);
        if (skillRoots && !candidates.some(candidate => candidate.fullSkill)) {
            throw new Error(row.outcome_id + ' için zorunlu beceriyi ölçen puanlanabilir soru bulunamadı. Mevcut çalışma korundu.');
        }
        return { row, candidates, requiresSkill: Boolean(skillRoots) };
    }).sort((a, b) => Number(b.requiresSkill) - Number(a.requiresSkill) || a.candidates.length - b.candidates.length);
    const slots = groups.flatMap(group => Array(group.row.count).fill(group));
    const remaining = { ...profile.counts };
    const selected = [];
    let visits = 0;
    let exhausted = false;
    const targetBit = 1n << 100n;
    function search(index, totals, multiplesOnly) {
        if (++visits > 300000) {
            exhausted = true;
            return false;
        }
        const evidenceCount = selected.filter(item => hasExamEvidence(item.q)).length;
        if (evidenceCount + length - index < minEvidence) return false;
        if (index === length) {
            if (evidenceCount < minEvidence || !(totals & targetBit)) return false;
            let target = 100;
            for (let i = selected.length - 1; i >= 0; i--) {
                const item = selected[i];
                item.points = item.scores.find(points => points <= target &&
                    (item.previousTotals & (1n << BigInt(target - points))));
                target -= item.points;
            }
            return true;
        }
        let min = 0, max = 0;
        const remSlots = slots.slice(index);
        for (const difficulty of difficulties) {
            if (!remaining[difficulty]) continue;
            let actualLow = Infinity, actualHigh = -Infinity;
            let available = 0;
            const seenGroups = new Map();
            for (const g of remSlots) seenGroups.set(g, (seenGroups.get(g) || 0) + 1);
            for (const [g, need] of seenGroups) {
                const startIdx = (g === slots[index] && slots[index - 1] === g) ? selected.at(-1).candidateIndex + 1 : 0;
                let cap = 0;
                for (let ci = startIdx; ci < g.candidates.length; ci++) {
                    const { q, scores } = g.candidates[ci];
                    if (q.difficulty !== difficulty) continue;
                    let hasValid = false;
                    let qMin = Infinity, qMax = -Infinity;
                    for (const pt of scores) {
                        if (multiplesOnly && pt % 5 !== 0) continue;
                        hasValid = true;
                        if (pt < qMin) qMin = pt;
                        if (pt > qMax) qMax = pt;
                    }
                    if (!hasValid) continue;
                    if (selected.some(({ q: other }) => q.id === other.id || (q.family_id && q.family_id === other.family_id) ||
                        semanticConflict(q,other) || q.incompatible_with?.includes(other.id) || other.incompatible_with?.includes(q.id))) continue;
                    if (qMin < actualLow) actualLow = qMin;
                    if (qMax > actualHigh) actualHigh = qMax;
                    if (cap < need) cap++;
                }
                available += cap;
            }
            if (available < remaining[difficulty] || !Number.isFinite(actualLow)) return false;
            min += remaining[difficulty] * actualLow;
            max += remaining[difficulty] * actualHigh;
        }
        const lowest = Math.max(0, 100 - max);
        const highest = 100 - min;
        if (highest < lowest) return false;
        const feasibleTotals = totals & (((1n << BigInt(highest + 1)) - 1n) ^ ((1n << BigInt(lowest)) - 1n));
        if (!feasibleTotals) return false;
        const group = slots[index];
        const previous = slots[index - 1] === group ? selected.at(-1).candidateIndex + 1 : 0;
        const skillMissing = group.requiresSkill && !selected.some(item => item.group === group && item.fullSkill);
        const mustFillSkill = skillMissing && slots[index + 1] !== group;
        for (let candidateIndex = previous; candidateIndex < group.candidates.length; candidateIndex++) {
            const candidate = group.candidates[candidateIndex];
            const { q } = candidate;
            if ((mustFillSkill && !candidate.fullSkill) || !remaining[q.difficulty] || selected.some(({ q: other }) =>
                q.id === other.id || (q.family_id && q.family_id === other.family_id) ||
                semanticConflict(q,other) || q.incompatible_with?.includes(other.id) || other.incompatible_with?.includes(q.id))) continue;
            const scores = multiplesOnly ? candidate.scores.filter(points => points % 5 === 0) : candidate.scores;
            if (!scores.length) continue;
            const nextTotals = scores.reduce((mask, points) => mask | (feasibleTotals << BigInt(points)), 0n);
            remaining[q.difficulty]--;
            selected.push({ q, scores, previousTotals: feasibleTotals, group, candidateIndex, fullSkill: candidate.fullSkill, count: candidate.count });
            if (search(index + 1, nextTotals, multiplesOnly)) return true;
            selected.pop();
            remaining[q.difficulty]++;
            if (exhausted) return false;
        }
        return false;
    }
    let found = search(0, 1n, true);
    if (!found) {
        visits = 0;
        exhausted = false;
        found = search(0, 1n, false);
    }
    if (!found && exhausted) {
        // Try the most constrained difficulty first when a history-ordered search reaches its limit.
        for (const group of groups) {
            group.candidates.sort((a, b) => profile.counts[a.q.difficulty] - profile.counts[b.q.difficulty] ||
                Number(Boolean(b.fullSkill)) - Number(Boolean(a.fullSkill)));
        }
        visits = 0;
        exhausted = false;
        found = search(0, 1n, false);
    }
    if (!found && exhausted) throw new Error('OYSS arama sınırına ulaşıldı. Mevcut çalışma korundu.');
    if (!found) {
        throw new Error('Bu senaryoda öğrenme çıktısı, zorunlu beceri, zorluk ve kayıtlı rubriklerle 100 puanlık prova oluşturulamadı. Mevcut çalışma korundu.');
    }
    selected.sort((a, b) => rows.findIndex(row => row.outcome_id === a.q.outcome_id) -
        rows.findIndex(row => row.outcome_id === b.q.outcome_id));
    return {
        questions: selected.map(item => item.q),
        repeats: selected.filter(item => item.count > 0).length,
        questionPoints: Object.fromEntries(selected.map(({ q, points }) => [q.id, points]))
    };
}
