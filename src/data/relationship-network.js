/*
 * 교우관계 관계망(소시오그램) 모델(순수) — 교사 대시보드 월별 관계망 분석용.
 *
 * 입력 규약(탐험으로 확정한 실제 스키마):
 *  - students: students 컬렉션 문서 [{ id(docId), number, name, ... }]
 *  - results: relationshipResults 문서 [{ studentId('학교_학년_반_번호'), month('YYYY-MM'),
 *      choices: { study|play|support|leader|trust: [친구 docId...], avoid: [...],
 *                 avoidReasons: { docId: 사유 } } }]
 *  - 선택 배열의 값은 학생 문서 docId이며 'none' 센티널이 섞일 수 있다.
 *
 * 출력: 노드(번호/이름/참여 여부/받은 선택 수), 방향 페어 간선(positive/avoid, 상호 여부),
 *       통계(참여율·상호쌍·선택 못 받은 학생·인기 순위·기피 관계 수).
 */
import { POSITIVE_TYPES } from './relationship-class-metrics.js';
import { extractStudentNumberFromId } from './relationship-helpers.js';

export function availableMonths(results) {
  const set = new Set();
  for (const r of results || []) {
    if (typeof r?.month === 'string' && r.month.length >= 7) set.add(r.month);
  }
  return [...set].sort((a, b) => b.localeCompare(a));
}

function resultStudentNumber(result) {
  const direct = parseInt(result?.studentNumber ?? result?.number, 10);
  if (Number.isFinite(direct)) return direct;
  const fromId = parseInt(extractStudentNumberFromId(result?.studentId || ''), 10);
  return Number.isFinite(fromId) ? fromId : null;
}

export function buildNetworkModel({ students = [], results = [], month }) {
  const roster = students
    .map((s) => ({ docId: s.id, number: parseInt(s.number ?? s.studentNumber, 10), name: s.name || '' }))
    .filter((s) => Number.isFinite(s.number))
    .sort((a, b) => a.number - b.number);
  const docIdToNumber = new Map(roster.map((s) => [s.docId, s.number]));
  const numbers = new Set(roster.map((s) => s.number));

  const firstResponseMonth = new Map();
  for (const result of results || []) {
    const studentNumber = resultStudentNumber(result);
    if (!Number.isFinite(studentNumber) || !numbers.has(studentNumber) || typeof result?.month !== 'string') continue;
    const earliest = firstResponseMonth.get(studentNumber);
    if (!earliest || result.month < earliest) firstResponseMonth.set(studentNumber, result.month);
  }

  const monthResults = (results || []).filter((r) => r?.month === month);

  // 방향 선택 집계: positive는 유형 무관 합산, avoid는 별도.
  const positive = new Map(); // 'src>tgt' → { source, target, types:Set }
  const avoid = new Map(); // 'src>tgt' → { source, target, reason }
  const participated = new Set();

  for (const result of monthResults) {
    const source = resultStudentNumber(result);
    if (!Number.isFinite(source) || !numbers.has(source)) continue;
    participated.add(source);
    const choices = result.choices || {};
    const avoidReasons = choices.avoidReasons || {};

    for (const [type, value] of Object.entries(choices)) {
      if (type === 'avoidReasons' || !Array.isArray(value)) continue;
      for (const friendDocId of value) {
        if (!friendDocId || friendDocId === 'none') continue;
        const target = docIdToNumber.get(friendDocId);
        if (!Number.isFinite(target) || target === source) continue;
        const key = `${source}>${target}`;
        if (type === 'avoid') {
          if (!avoid.has(key)) {
            avoid.set(key, { source, target, kind: 'avoid', reason: avoidReasons[friendDocId] || '' });
          }
        } else if (POSITIVE_TYPES.includes(type)) {
          const entry = positive.get(key) || { source, target, kind: 'positive', types: new Set() };
          entry.types.add(type);
          positive.set(key, entry);
        }
      }
    }
  }

  const pairs = [];
  for (const entry of positive.values()) {
    pairs.push({
      source: entry.source,
      target: entry.target,
      kind: 'positive',
      types: [...entry.types],
      mutual: positive.has(`${entry.target}>${entry.source}`),
    });
  }
  for (const entry of avoid.values()) {
    // 서로를 '같이 놀고 싶지 않은 친구'로 지목한 상호 기피(mutual antipathy)는 갈등 신호가 강해 구분 표시한다.
    pairs.push({ ...entry, mutual: avoid.has(`${entry.target}>${entry.source}`) });
  }

  // 해당 달에 검사 결과를 제출한 학생만 그 달 관계망의 구성원이다. 현재 명단에만 있고
  // 당시 검사 기록이 없는 전학생은 과거 달의 미선택 학생이나 노드로 표시하지 않는다.
  const activePairs = pairs.filter((pair) => participated.has(pair.source) && participated.has(pair.target));

  const receivedByNumber = new Map();
  for (const pair of activePairs) {
    if (pair.kind !== 'positive') continue;
    receivedByNumber.set(pair.target, (receivedByNumber.get(pair.target) || 0) + 1);
  }

  const nodes = roster.filter((s) => participated.has(s.number)).map((s) => ({
    number: s.number,
    name: s.name,
    participated: true,
    received: receivedByNumber.get(s.number) || 0,
    firstResponseMonth: firstResponseMonth.get(s.number) || month,
  }));

  const mutualPairKeys = new Set();
  for (const pair of activePairs) {
    if (pair.kind === 'positive' && pair.mutual) {
      const [a, b] = [pair.source, pair.target].sort((x, y) => x - y);
      mutualPairKeys.add(`${a}-${b}`);
    }
  }

  const popularTop = [...nodes]
    .filter((n) => n.received > 0)
    .sort((a, b) => b.received - a.received || a.number - b.number)
    .slice(0, 3)
    .map((n) => ({ number: n.number, name: n.name, received: n.received }));

  const unchosen = participated.size > 0
    ? nodes.filter((n) => n.received === 0)
    : [];

  return {
    month,
    nodes,
    pairs: activePairs,
    stats: {
      totalCount: nodes.length,
      participatedCount: participated.size,
      mutualPairCount: mutualPairKeys.size,
      avoidCount: activePairs.filter((p) => p.kind === 'avoid').length,
      popularTop,
      unchosen: unchosen.map((n) => ({ number: n.number, name: n.name })),
    },
  };
}

// 두 달의 positive 페어를 비교해 새로 생긴/사라진/유지된 관계를 구분한다.
export function diffPairs(currentPairs, prevPairs) {
  const key = (p) => `${p.source}>${p.target}`;
  const cur = (currentPairs || []).filter((p) => p.kind === 'positive');
  if (!prevPairs) {
    return { added: [], removed: [], keptCount: cur.length, hasPrev: false };
  }
  const prevKeys = new Set(prevPairs.filter((p) => p.kind === 'positive').map(key));
  const curKeys = new Set(cur.map(key));
  const added = cur.filter((p) => !prevKeys.has(key(p)));
  const removed = prevPairs.filter((p) => p.kind === 'positive' && !curKeys.has(key(p)));
  return { added, removed, keptCount: cur.length - added.length, hasPrev: true };
}

function positiveCount(model) {
  return model?.pairs?.filter((pair) => pair.kind === 'positive').length || 0;
}

function relationshipLabel(pair, nodeNames) {
  const source = nodeNames.get(pair.source) || `${pair.source}번`;
  const target = nodeNames.get(pair.target) || `${pair.target}번`;
  return `${source} → ${target}`;
}

export function compareNetworkModels(baseModel, comparisonModel, diff) {
  if (!baseModel || !comparisonModel || !diff?.hasPrev) return null;

  const metricDefinitions = [
    ['participated', '검사 참여', comparisonModel.stats.participatedCount, baseModel.stats.participatedCount, '명', false],
    ['positive', '긍정 선택 관계', positiveCount(comparisonModel), positiveCount(baseModel), '건', false],
    ['mutual', '서로 선택한 쌍', comparisonModel.stats.mutualPairCount, baseModel.stats.mutualPairCount, '쌍', false],
    ['avoid', '기피 관계', comparisonModel.stats.avoidCount, baseModel.stats.avoidCount, '건', true],
    ['unchosen', '선택받지 못한 학생', comparisonModel.stats.unchosen.length, baseModel.stats.unchosen.length, '명', true],
  ];
  const metrics = metricDefinitions.map(([key, label, comparisonValue, baseValue, unit, lowerIsBetter]) => {
    const delta = baseValue - comparisonValue;
    const trend = delta === 0 ? 'same' : (lowerIsBetter ? delta < 0 : delta > 0) ? 'good' : 'bad';
    return { key, label, comparisonValue, baseValue, unit, delta, trend };
  });

  const comparisonNumbers = new Set(comparisonModel.nodes.map((node) => node.number));
  const transferStudents = baseModel.nodes
    .filter((node) => !comparisonNumbers.has(node.number) && node.firstResponseMonth > comparisonModel.month)
    .sort((a, b) => a.number - b.number);
  const transferNumbers = new Set(transferStudents.map((student) => student.number));
  const comparisonReceived = new Map(comparisonModel.nodes.map((node) => [node.number, node.received]));
  const studentChanges = baseModel.nodes.filter((node) => !transferNumbers.has(node.number)).map((node) => {
    const before = comparisonReceived.get(node.number) || 0;
    return { number: node.number, name: node.name, before, current: node.received, delta: node.received - before };
  });
  const gained = studentChanges.filter((item) => item.delta > 0).sort((a, b) => b.delta - a.delta || a.number - b.number);
  const declined = studentChanges.filter((item) => item.delta < 0).sort((a, b) => a.delta - b.delta || a.number - b.number);

  const comparisonUnchosen = new Set(comparisonModel.stats.unchosen.map((student) => student.number));
  const baseUnchosen = new Set(baseModel.stats.unchosen.map((student) => student.number));
  const newlyUnchosen = baseModel.nodes.filter((node) => baseUnchosen.has(node.number) && !comparisonUnchosen.has(node.number));
  const reconnected = baseModel.nodes.filter((node) => comparisonUnchosen.has(node.number) && !baseUnchosen.has(node.number));
  const nodeNames = new Map(
    [...comparisonModel.nodes, ...baseModel.nodes].map((node) => [node.number, `${node.number}번 ${node.name}`]),
  );

  return {
    metrics,
    gained,
    declined,
    newlyUnchosen,
    reconnected,
    transferStudents,
    addedRelationships: diff.added
      .filter((pair) => !transferNumbers.has(pair.source) && !transferNumbers.has(pair.target))
      .map((pair) => relationshipLabel(pair, nodeNames)),
    removedRelationships: diff.removed.map((pair) => relationshipLabel(pair, nodeNames)),
  };
}
