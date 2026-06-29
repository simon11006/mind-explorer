// 교우관계(소시오그램) 학급 단위 지표 — 사회측정법(sociometry) / 사회연결망분석(SNA) 근거 기반.
//
// 입력 데이터 모델 (teacher/t-relationship.js):
//   nodes: [{ id(=학생번호), name, gender, hasTestData }]
//   links: [{ source(=번호), target(=번호), type }]  // 카테고리당 1개. type ∈ POSITIVE ∪ {'avoid'}
//   ⚠️ 한 학생이 같은 친구를 여러 카테고리로 고르면 source→target 링크가 여러 개 생김 → 지명 카운트는 "고유 지명자"로 중복 제거해야 함.
//
// 학술 근거(주석에 출처 표기):
//  - 지명 기반 사회측정 지위 분류(거부/방치/인기/양면/보통): Coie, Dodge & Coppotelli (1982),
//    표준화된 긍정/부정 지명으로 사회적 선호(SP=zPos−zNeg)·사회적 영향(SI=zPos+zNeg)을 계산.
//    또래 거부는 학급의 약 10% 수준이 통상 범위로 보고됨(peer rejection ~10%).
//  - 리더십 "분산"은 집중도(inequality) 문제 → 지니계수(Gini coefficient). 0=완전 균등(분산),
//    1=한 명에게 완전 집중. 분산도 = 1 − Gini.
//  - 상호 선택은 사회연결망의 상호성(reciprocity, dyad method): 연결된 쌍 중 양방향 쌍의 비율
//    (Hanneman & Riddle, Introduction to Social Network Methods, Ch.8). 긍정 관계만 대상으로 하며
//    회피(부정) 관계는 제외한다.
//  - 갈등 위험도는 또래 거부율(rejected 비율) 기반 + 상호 회피(mutual antipathy) 쌍을 보조 신호로.
//
// ⚠️ 판정 경계값(높음/보통/낮음 cut-off)은 위 문헌이 제시하는 범위(거부 ~10% 등)를 참고한
//    교육적 보정값이며, 모든 학급에 적용되는 절대 상수는 아니다. 해석은 교사의 판단을 보조한다.

export const POSITIVE_TYPES = ['study', 'play', 'support', 'trust', 'leader'];

function idKey(v) {
  return String(v);
}

// 분석 대상 학생 집단(P). 일부 노드에 hasTestData가 표시돼 있으면 참여자만,
// 아니면(구 데이터 경로) 전체 노드. 미참여 학생을 "방치"로 잘못 분류하지 않기 위함.
function resolvePopulation(nodes) {
  const list = Array.isArray(nodes) ? nodes : [];
  const anyFlagged = list.some(n => n && n.hasTestData === true);
  const pop = anyFlagged ? list.filter(n => n && n.hasTestData === true) : list.slice();
  return pop;
}

// target → (고유 지명자 source들의 Set). 같은 지명자가 여러 카테고리로 골라도 1로 센다.
function buildDistinctNominators(links, allowedTypes, popKeys) {
  const map = new Map();
  popKeys.forEach(k => map.set(k, new Set()));
  (links || []).forEach(link => {
    if (!link || !allowedTypes.includes(link.type)) return;
    const s = idKey(link.source);
    const t = idKey(link.target);
    if (!popKeys.has(s) || !popKeys.has(t) || s === t) return; // 집단 내부 + 자기지명 제외
    map.get(t).add(s);
  });
  return map; // Map<targetKey, Set<sourceKey>>
}

function mean(arr) {
  if (arr.length === 0) return 0;
  return arr.reduce((a, b) => a + b, 0) / arr.length;
}

function stdDev(arr, m) {
  if (arr.length === 0) return 0;
  const variance = arr.reduce((a, b) => a + (b - m) * (b - m), 0) / arr.length;
  return Math.sqrt(variance);
}

/**
 * 지니계수 — 값 분포의 불평등(집중) 정도. 0=완전 균등, 1=완전 집중.
 * G = Σ_i (2i − n − 1) x_i / (n · Σ x_i), x 오름차순 정렬, i 1-based.
 */
export function giniCoefficient(values) {
  const arr = (values || []).slice().filter(v => typeof v === 'number' && !isNaN(v));
  const n = arr.length;
  if (n === 0) return 0;
  const total = arr.reduce((a, b) => a + b, 0);
  if (total === 0) return 0; // 모두 0이면 불평등 없음
  arr.sort((a, b) => a - b);
  let weighted = 0;
  for (let i = 0; i < n; i++) {
    weighted += (2 * (i + 1) - n - 1) * arr[i];
  }
  return weighted / (n * total);
}

/**
 * Coie–Dodge–Coppotelli(1982) 사회측정 지위 분류.
 * 긍정 지명 수(LM)와 부정 지명 수(LL=avoid)를 학급 내에서 표준화(z)하여
 *   SP = zPos − zNeg (사회적 선호),  SI = zPos + zNeg (사회적 영향).
 *   - 거부(rejected):     SP < −1, zPos < 0, zNeg > 0
 *   - 방치(neglected):    SI < −1, zPos < 0, zNeg < 0
 *   - 인기(popular):      SP >  1, zPos > 0, zNeg < 0
 *   - 양면(controversial):SI >  1, zPos > 0, zNeg > 0
 *   - 보통(average):      그 외
 * 표준편차가 0(변별 불가)이면 모두 보통으로 둔다.
 */
export function classifySociometricStatus(nodes, links) {
  const population = resolvePopulation(nodes);
  const popKeys = new Set(population.map(n => idKey(n.id)));

  const posNoms = buildDistinctNominators(links, POSITIVE_TYPES, popKeys);
  const negNoms = buildDistinctNominators(links, ['avoid'], popKeys);

  const pos = population.map(n => posNoms.get(idKey(n.id)).size);
  const neg = population.map(n => negNoms.get(idKey(n.id)).size);

  const mPos = mean(pos);
  const mNeg = mean(neg);
  const sdPos = stdDev(pos, mPos);
  const sdNeg = stdDev(neg, mNeg);

  const byStatus = { popular: 0, rejected: 0, neglected: 0, controversial: 0, average: 0 };
  const students = population.map((n, i) => {
    const zPos = sdPos > 0 ? (pos[i] - mPos) / sdPos : 0;
    const zNeg = sdNeg > 0 ? (neg[i] - mNeg) / sdNeg : 0;
    const sp = zPos - zNeg;
    const si = zPos + zNeg;

    // "높은 부정"(rejected/controversial)은 zNeg>0(평균 초과 회피)으로, "낮은 부정"(neglected/popular)은
    // zNeg<=0으로 본다. 학급에 회피 지명이 전혀 없어 부정 분산이 0이면 zNeg=0이 되는데, 이때도
    // 긍정 지명이 없는 학생은 방치(neglected)로 잡혀야 하므로 <=0 경계를 쓴다.
    let status = 'average';
    if (sp < -1 && zPos < 0 && zNeg > 0) status = 'rejected';
    else if (si < -1 && zPos < 0 && zNeg <= 0) status = 'neglected';
    else if (sp > 1 && zPos > 0 && zNeg <= 0) status = 'popular';
    else if (si > 1 && zPos > 0 && zNeg > 0) status = 'controversial';

    byStatus[status]++;
    return { id: n.id, name: n.name, posCount: pos[i], negCount: neg[i], sp, si, status };
  });

  return { students, counts: byStatus, populationSize: population.length };
}

/**
 * 관심 필요 학생 = 사회측정상 거부(rejected) + 방치(neglected).
 * (학급 내 또래로부터 거부당하거나, 긍정·부정 어느 쪽으로도 주목받지 못해 고립된 학생)
 */
export function computeAttentionNeeded(nodes, links) {
  const { counts, students, populationSize } = classifySociometricStatus(nodes, links);
  const count = counts.rejected + counts.neglected;
  return {
    count,
    rejected: counts.rejected,
    neglected: counts.neglected,
    populationSize,
    students: students.filter(s => s.status === 'rejected' || s.status === 'neglected'),
  };
}

/**
 * 리더십 분산도 = 1 − Gini(리더 지명 수신 분포).
 * 리더로 지명받은 횟수가 여러 학생에게 고르게 퍼질수록 Gini↓ → 분산도↑.
 * 소수에게 집중되면 Gini↑ → 분산도↓.
 */
export function computeLeadershipDistribution(nodes, links) {
  const population = resolvePopulation(nodes);
  const popKeys = new Set(population.map(n => idKey(n.id)));
  const leaderNoms = buildDistinctNominators(links, ['leader'], popKeys);
  const counts = population.map(n => leaderNoms.get(idKey(n.id)).size);
  const totalLeaderNoms = counts.reduce((a, b) => a + b, 0);

  if (totalLeaderNoms === 0 || population.length === 0) {
    return { level: '측정불가', gini: null, distribution: null, label: '측정불가' };
  }

  const gini = giniCoefficient(counts);
  const distribution = 1 - gini; // 0~1
  const distPct = Math.round(distribution * 100);

  // 지명 데이터(다수의 0 포함) 특성에 맞춘 보정 경계: 분산도 0.45/0.25.
  let level;
  if (distribution >= 0.45) level = '높음';
  else if (distribution >= 0.25) level = '보통';
  else level = '낮음';

  return { level, gini, distribution, label: `${level} (분산 ${distPct}%)` };
}

/**
 * 상호 선택 관계 = 긍정 관계의 상호성(reciprocity, dyad method).
 * 연결된 쌍(한 방향 이상 긍정 지명이 있는 쌍) 중 양방향(서로 지명) 쌍의 비율.
 * 회피(부정) 관계는 제외 — 서로를 긍정적으로 선택한 관계만 "상호 선택"으로 본다.
 */
export function computeMutualSelection(nodes, links) {
  const population = resolvePopulation(nodes);
  const popKeys = new Set(population.map(n => idKey(n.id)));

  // 긍정 방향 집합(중복 카테고리 제거): "a->b" 키
  const directed = new Set();
  (links || []).forEach(link => {
    if (!link || !POSITIVE_TYPES.includes(link.type)) return;
    const s = idKey(link.source);
    const t = idKey(link.target);
    if (!popKeys.has(s) || !popKeys.has(t) || s === t) return;
    directed.add(`${s}->${t}`);
  });

  // 무방향 쌍별로 양방향 여부 집계
  const pairs = new Map(); // "min|max" -> {ab, ba}
  directed.forEach(key => {
    const [s, t] = key.split('->');
    const a = s < t ? s : t;
    const b = s < t ? t : s;
    const pk = `${a}|${b}`;
    const rec = pairs.get(pk) || { hasMin2Max: false, hasMax2Min: false };
    if (s === a) rec.hasMin2Max = true; else rec.hasMax2Min = true;
    pairs.set(pk, rec);
  });

  let tiedDyads = 0;
  let mutualDyads = 0;
  pairs.forEach(rec => {
    tiedDyads++;
    if (rec.hasMin2Max && rec.hasMax2Min) mutualDyads++;
  });

  if (tiedDyads === 0) {
    return { level: '측정불가', reciprocity: null, mutualDyads: 0, tiedDyads: 0, label: '측정불가' };
  }

  const reciprocity = mutualDyads / tiedDyads;
  const pct = Math.round(reciprocity * 100);

  // 학급 우정망 상호성은 통상 ~0.3–0.5 범위. 0.5/0.3 보정 경계.
  let level;
  if (reciprocity >= 0.5) level = '높음';
  else if (reciprocity >= 0.3) level = '보통';
  else level = '낮음';

  return { level, reciprocity, mutualDyads, tiedDyads, label: `${level} (${pct}%)` };
}

/**
 * 갈등 위험도 = 또래 거부율(거부로 분류된 학생 비율) 기반.
 * 문헌상 또래 거부는 학급의 약 10%가 통상 범위 → 10%/20%를 보정 경계로.
 * 상호 회피(서로를 avoid한 쌍, mutual antipathy)는 구체적 갈등 신호로 함께 보고.
 */
export function computeConflictRisk(nodes, links) {
  const { counts, populationSize, students } = classifySociometricStatus(nodes, links);
  const population = resolvePopulation(nodes);
  const popKeys = new Set(population.map(n => idKey(n.id)));
  const nameByKey = new Map(population.map(n => [idKey(n.id), n.name]));
  const labelOf = key => {
    const name = nameByKey.get(key);
    // 이름이 이미 "12번"처럼 번호를 포함하면 그대로, 아니면 "이름(번호)"로.
    if (!name) return `${key}번`;
    return String(name).includes(key) ? name : `${name}(${key}번)`;
  };

  // 회피 방향 집합(집단 내부·자기지명 제외, 카테고리 중복 제거)
  const avoidDirected = new Set();
  (links || []).forEach(link => {
    if (!link || link.type !== 'avoid') return;
    const s = idKey(link.source);
    const t = idKey(link.target);
    if (!popKeys.has(s) || !popKeys.has(t) || s === t) return;
    avoidDirected.add(`${s}->${t}`);
  });

  // 상호 회피(서로 avoid) 쌍과 일방적 회피를 분리해 구체 명단까지 수집
  const mutualPairs = [];
  const onewayPairs = [];
  const seen = new Set();
  avoidDirected.forEach(key => {
    const [s, t] = key.split('->');
    const pk = s < t ? `${s}|${t}` : `${t}|${s}`;
    if (seen.has(pk)) return;
    seen.add(pk);
    if (avoidDirected.has(`${t}->${s}`)) {
      const a = s < t ? s : t;
      const b = s < t ? t : s;
      mutualPairs.push({
        a: { id: a, name: nameByKey.get(a) || a, label: labelOf(a) },
        b: { id: b, name: nameByKey.get(b) || b, label: labelOf(b) },
      });
    } else {
      onewayPairs.push({
        from: { id: s, name: nameByKey.get(s) || s, label: labelOf(s) },
        to: { id: t, name: nameByKey.get(t) || t, label: labelOf(t) },
      });
    }
  });
  const mutualAntipathy = mutualPairs.length;

  // 거부(rejected)로 분류된 학생 명단(높음/보통의 또 다른 원인)
  const rejectedStudents = (students || [])
    .filter(s => s.status === 'rejected')
    .map(s => ({ id: idKey(s.id), name: s.name, label: labelOf(idKey(s.id)), negCount: s.negCount }));

  if (populationSize === 0) {
    return {
      level: '측정불가', rejectedRatio: null, rejected: 0,
      mutualAntipathy, mutualPairs, onewayPairs, rejectedStudents,
      label: '측정불가',
    };
  }

  const rejectedRatio = counts.rejected / populationSize;
  const pct = Math.round(rejectedRatio * 100);

  let level;
  if (rejectedRatio > 0.20 || mutualAntipathy >= 2) level = '높음';
  else if (rejectedRatio > 0.10 || mutualAntipathy >= 1) level = '보통';
  else level = '낮음';

  return {
    level, rejectedRatio, rejected: counts.rejected,
    mutualAntipathy, mutualPairs, onewayPairs, rejectedStudents,
    label: `${level} (거부 ${pct}%)`,
  };
}
