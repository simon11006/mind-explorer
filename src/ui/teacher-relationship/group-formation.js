/*
 * 모둠(조) 편성 알고리즘 — relationship-classic.js에서 이전(순수 함수화, 테스트 가능하도록
 * 소시오그램 links를 매개변수로 받게 바꿈).
 *
 * 2026-09-06 교사 피드백: 여학생 6명/남학생 11명 학급에서 4인 모둠 구성 + "성별 균형 고려"
 * 체크 시 여학생 4명이 한 모둠에 전부 몰리는 사례가 있었다. 원인: 성별 점수는 후보를 고를
 * 때 +30/-10을 더하는 "약한 가점"일 뿐이었는데, 관계 유형이 study/play/trust/support/leader
 * 5종이라 같은 성별끼리 강하게 뭉친 무리는 관계 점수가 +10씩 여러 번 누적돼(동종선호가
 * 실제 교실 소시오그램에 흔함) 그 정도 가점은 손쉽게 뒤집혔다.
 *
 * 2026-09-07 재설계("자리 배정 먼저, 사람 채우기는 그다음"): 처음엔 모둠 하나를 다 채운
 * 뒤에야 다음 모둠으로 넘어가는 구조라, 그 모둠 안에서만 상한을 걸어도 전체 모둠에 걸친
 * 고른 배분은 보장되지 않았다(앞쪽 모둠들이 상한까지 다 채가면 뒤쪽 모둠은 그 성별이 아예
 * 하나도 없을 수 있음). 이제 성별·학습수준은 "채우기 전에" 전체 모둠에 걸쳐 비례 배분(최대
 * 나머지법)으로 목표 인원수를 먼저 정해두고, 회피 관계 회피·긍정 관계 활용·성격 균형은
 * 그 목표를 만족하는 후보들 중에서 "누가 이 자리에 들어갈지"만 고른다.
 */

const LEARNING_LEVEL_MAP = { '상': 5, '중상': 4, '중': 3, '중하': 2, '하': 1, '미지정': 3 };
const GENDER_CATEGORIES = ['남', '여'];
const LEARNING_LEVEL_CATEGORIES = ['상', '중상', '중', '중하', '하'];

// 최대 나머지법(largest remainder method): total개를 weights(그룹별 남은 자리 수) 비율대로
// 정수 개수로 나눈다. total <= sum(weights)이기만 하면 어느 그룹도 자신의 weight(남은 자리
// 수)를 넘겨 받지 않는다(각 그룹의 raw 몫이 항상 자신의 weight 이하이고, 나머지 배분은
// 소수부가 있는 그룹에만 +1씩만 가하기 때문 — 소수부 합은 언제나 그룹 수보다 작다).
function apportion(total, weights) {
  const sumWeights = weights.reduce((a, b) => a + b, 0);
  if (total <= 0 || sumWeights <= 0) return weights.map(() => 0);

  const raw = weights.map(w => (total * w) / sumWeights);
  const base = raw.map((r, i) => (weights[i] > 0 ? Math.floor(r) : 0));
  const distributed = base.reduce((a, b) => a + b, 0);
  const remainder = total - distributed;

  const byFraction = raw
    .map((r, i) => ({ i, frac: r - Math.floor(r) }))
    .filter(({ i }) => weights[i] > 0) // 남은 자리가 없는 그룹엔 나머지를 배분하지 않는다
    .sort((a, b) => b.frac - a.frac);

  for (let k = 0; k < remainder && k < byFraction.length; k++) {
    base[byFraction[k].i] += 1;
  }
  return base;
}

// categoryFn이 반환하는 값이 categories에 속하는 학생만 대상으로, 각 카테고리의 그룹별
// 목표 인원수를 미리 정한다. 반환값: quotas[그룹 인덱스][카테고리] = 목표 인원.
// categories에 없는 값(예: 성별 미지정)은 애초에 제약 대상이 아니다 — 그 학생은 어느 자리든
// 채울 수 있다.
//
// 카테고리마다 "그룹 전체 크기"가 아니라 "이전 카테고리들을 배분하고 남은 자리 수"를
// 기준으로 순서대로 배분한다 — 그래야 카테고리별 목표를 다 더했을 때 그룹 크기를 넘거나
// 못 미치는 일이 없다(독립적으로 각각 반올림하면 그룹별 합이 어긋날 수 있음: 예를 들어
// 성별을 남/여 각각 따로 반올림하면 특정 모둠은 목표 합이 실제 인원보다 적어져, 그 모둠의
// 마지막 자리를 채울 때 두 성별 다 목표를 채운 것처럼 보여 상한을 무시하는 예외가 불필요하게
// 발동하고, 하필 그 예외가 소수 성별 학생을 다시 골라버리는 부작용이 있었다. 2026-09-07).
function computeCategoryQuotas(students, categoryFn, categories, groupSizes) {
  const quotas = groupSizes.map(() => ({}));
  const remainingCapacity = [...groupSizes];
  categories.forEach((category) => {
    const count = students.filter(s => categoryFn(s) === category).length;
    const perGroup = apportion(count, remainingCapacity);
    perGroup.forEach((n, groupIndex) => {
      quotas[groupIndex][category] = n;
      remainingCapacity[groupIndex] -= n;
    });
  });
  return quotas;
}

// 이 모둠에서 카테고리별 목표 인원(quotaForGroup)에 이미 도달한 카테고리의 후보는 후보
// 풀에서 제외한다. 제외하고 나면 후보가 하나도 안 남을 때만(그 카테고리 학생만 남은 경우 등)
// 목표를 무시하고 전체 풀을 그대로 쓴다 — 인원이 모자라 무한루프/빈 모둠이 되지 않도록.
function applyCategoryQuota(remainingStudents, group, quotaForGroup, categoryFn) {
  const placedCounts = {};
  group.forEach((s) => {
    const category = categoryFn(s);
    placedCounts[category] = (placedCounts[category] || 0) + 1;
  });

  const filtered = remainingStudents.filter((s) => {
    const category = categoryFn(s);
    if (!(category in quotaForGroup)) return true; // 제약 대상 카테고리가 아님
    return (placedCounts[category] || 0) < quotaForGroup[category];
  });

  return filtered.length > 0 ? filtered : remainingStudents;
}

function genderOf(student) {
  return student.gender;
}

function learningLevelOf(student) {
  return student.learningLevel || '미지정';
}

// AI(Gemini)가 직접 구성한 모둠이 목표 인원(computeCategoryQuotas와 동일한 최대 나머지법
// 배분)을 넘겼는지 검사한다. AI 프롬프트에 "성별 균형을 고려하라"고 적어도 관계 점수가
// 강하면 무시될 수 있으므로(2026-09-07 실제 사례: 여학생 4명이 한 모둠에 몰림), AI 결과를
// 그대로 믿지 않고 로컬 알고리즘과 같은 기준으로 사후 검증한다. groups의 각 원소는
// { members: [...] } 모양이면 되고, idOf로 각 member에서 학생 id를 뽑아 students와 대조한다.
// 반환값이 빈 배열이면 통과 — 목표보다 적게 배정된 건(다른 카테고리가 그 자리를 메웠다면)
// 문제 삼지 않고, 목표를 "초과"한 경우만 위반으로 본다.
function findQuotaViolations(students, groups, categoryFn, categories, idOf) {
  const groupSizes = groups.map(g => (g.members || []).length);
  const quotas = computeCategoryQuotas(students, categoryFn, categories, groupSizes);
  const byId = new Map(students.map(s => [s.id, s]));

  const violations = [];
  groups.forEach((group, groupIndex) => {
    const counts = {};
    (group.members || []).forEach((member) => {
      const student = byId.get(idOf(member));
      const category = student ? categoryFn(student) : undefined;
      if (categories.includes(category)) counts[category] = (counts[category] || 0) + 1;
    });
    categories.forEach((category) => {
      const actual = counts[category] || 0;
      const expected = quotas[groupIndex]?.[category] ?? 0;
      if (actual > expected) violations.push({ groupIndex, category, actual, expected });
    });
  });
  return violations;
}

export function findGenderQuotaViolations(students, groups, idOf = (m) => m.id) {
  return findQuotaViolations(students, groups, genderOf, GENDER_CATEGORIES, idOf);
}

export function findLearningLevelQuotaViolations(students, groups, idOf = (m) => m.id) {
  return findQuotaViolations(students, groups, learningLevelOf, LEARNING_LEVEL_CATEGORIES, idOf);
}

// AI(Gemini) 응답의 groups 배열은 배열 순서가 groupNumber 순이라고 보장되지 않는다
// (프롬프트가 예시 객체 하나만 보여줄 뿐, 정렬을 강제하지 않음) — 그래서 아래 두 검증
// 함수는 배열 위치가 아니라 각 모둠 객체 자신의 groupNumber 필드로 대조한다. groupNumber가
// 없는 항목(예: 테스트 픽스처)은 배열 위치+1로 대체한다(2026-09-07, 코드 리뷰에서 발견 —
// 배열 위치로만 비교하면 AI가 순서를 바꿔 응답했을 때 잘못된 짝을 비교해 실제 위반을
// 놓치거나, 정상 응답을 위반으로 오판해 불필요한 재시도/폴백을 일으킬 수 있었다).
function groupNumberOf(group, arrayIndex) {
  return group?.groupNumber ?? arrayIndex + 1;
}

// AI가 지정된 모둠별 정확한 인원수(groupSizes)를 어겼는지 검사한다. considerGender/
// considerLearningLevel 위반 검사와 같은 자리에서 같은 패턴으로 쓰인다 — 위반이 있으면
// 재시도 후 그래도 안 되면 로컬 알고리즘(createOptimalGroups, groupSizes 100% 보장)으로
// 폴백한다.
export function findGroupSizeViolations(groups, expectedGroupSizes) {
  const byGroupNumber = new Map(groups.map((group, i) => [groupNumberOf(group, i), group]));
  const violations = [];
  expectedGroupSizes.forEach((expected, groupIndex) => {
    const group = byGroupNumber.get(groupIndex + 1);
    const actual = (group?.members || []).length;
    if (actual !== expected) violations.push({ groupIndex, actual, expected });
  });
  // 지정된 모둠 수보다 많은 모둠을 AI가 만들면, 앞쪽 모둠의 인원만 맞춰도 통과해
  // 버리는 빈틈이 있었다. 직접 지정 모드에서는 여분 모둠 자체가 위반이다.
  byGroupNumber.forEach((group, groupNumber) => {
    if (groupNumber > expectedGroupSizes.length) {
      violations.push({ groupIndex: groupNumber - 1, actual: (group.members || []).length, expected: 0 });
    }
  });
  return violations;
}

// AI가 역할을 전부 같은 값으로 채우지 않도록 모둠별 최소 역할 구성을 확인한다.
// 3명 이상 모둠에는 모둠장·발표자·기록자가 각각 한 명씩 있어야 하며, 4명부터는
// 남은 학생을 도우미로 둔다. 1~2명 모둠은 강제로 역할을 모두 요구하지 않는다.
export function findGroupRoleViolations(groups) {
  const requiredRoles = ['모둠장', '발표자', '기록자'];
  const violations = [];
  groups.forEach((group, groupIndex) => {
    const members = group.members || [];
    if (members.length < requiredRoles.length) return;
    const roles = members.map((member) => member.role);
    requiredRoles.forEach((role) => {
      const count = roles.filter((value) => value === role).length;
      if (count !== 1) violations.push({ groupIndex, role, actual: count, expected: 1 });
    });
  });
  return violations;
}

// 수동 배치(pins)로 지정한 학생이 AI 응답에서 실제로 그 모둠 번호에 있는지 검사한다.
// groupNumber는 1-based(핀·AI 응답의 groupNumber 필드 모두 동일 규약). 학생을 아예
// 못 찾으면 actualGroupNumber는 null이다.
export function findPinViolations(groups, pins, idOf = (m) => m.id) {
  const violations = [];
  pins.forEach(({ studentId, groupNumber }) => {
    let actualGroupNumber = null;
    groups.forEach((group, arrayIndex) => {
      const found = (group.members || []).some((member) => idOf(member) === studentId);
      if (found) actualGroupNumber = groupNumberOf(group, arrayIndex);
    });
    if (actualGroupNumber !== groupNumber) {
      violations.push({ studentId, expectedGroupNumber: groupNumber, actualGroupNumber });
    }
  });
  return violations;
}

// 후보에 대해 현재 모둠 조합 점수를 계산한다. 성별·학습수준은 이제 후보 풀 자체를
// (applyCategoryQuota로) 미리 걸러서 보장하므로, 여기서는 회피/긍정 관계와 성격 균형만
// 다룬다 — "이 자리에 누가 들어갈지"를 정하는 단계.
function scoreCandidateForGroup(candidate, group, { avoidLinks, positiveLinks }) {
  let score = 0;
  const memberIds = group.map(m => m.id);

  // 1. 회피 관계 패널티 (가장 높은 우선순위)
  const avoidCount = avoidLinks.filter(l =>
    (l.source === candidate.id && memberIds.includes(l.target)) ||
    (l.target === candidate.id && memberIds.includes(l.source))
  ).length;
  score -= avoidCount * 100;

  // 2. 긍정적 관계 보너스
  const positiveCount = positiveLinks.filter(l =>
    (l.source === candidate.id && memberIds.includes(l.target)) ||
    (l.target === candidate.id && memberIds.includes(l.source))
  ).length;
  score += positiveCount * 10;

  // 3. 성격 균형 (외향성)
  const membersWithPersonality = group.filter(m => m.personalityData);
  if (candidate.personalityData && membersWithPersonality.length > 0) {
    const avgExtraversion = membersWithPersonality.reduce((s, m) => s + m.personalityData.extraversion, 0) / membersWithPersonality.length;
    const idealExtraversion = 6 - avgExtraversion;
    score -= Math.abs(candidate.personalityData.extraversion - idealExtraversion) * 2;
  }

  return score;
}

/**
 * 모둠 분석 함수
 */
export function analyzeGroup(members, positiveLinks) {
  let internalConnections = 0;
  const memberIds = members.map(m => m.id);

  positiveLinks.forEach(link => {
    if (memberIds.includes(link.source) && memberIds.includes(link.target)) {
      internalConnections++;
    }
  });

  const maleCount = members.filter(m => m.gender === '남').length;
  const femaleCount = members.filter(m => m.gender === '여').length;

  const learningLevelCounts = {
    '상': members.filter(m => m.learningLevel === '상').length,
    '중상': members.filter(m => m.learningLevel === '중상').length,
    '중': members.filter(m => m.learningLevel === '중').length,
    '중하': members.filter(m => m.learningLevel === '중하').length,
    '하': members.filter(m => m.learningLevel === '하').length,
    '미지정': members.filter(m => !m.learningLevel || m.learningLevel === '').length,
  };

  const levelValues = members.map(m => LEARNING_LEVEL_MAP[m.learningLevel || '미지정'] || 3);
  const avgLevel = levelValues.reduce((sum, val) => sum + val, 0) / levelValues.length;
  const levelVariance = levelValues.reduce((sum, val) => sum + Math.pow(val - avgLevel, 2), 0) / levelValues.length;
  const learningBalanceScore = Math.max(0, 100 - (levelVariance * 20));

  const connectionScore = Math.min(internalConnections * 15, 45);
  const genderScore = Math.max(0, 30 - Math.abs(maleCount - femaleCount) * 10);
  const learningScore = learningBalanceScore * 0.25;
  const balanceScore = connectionScore + genderScore + learningScore;

  return {
    internalConnections,
    maleCount,
    femaleCount,
    learningLevelCounts,
    avgLevel: Math.round(avgLevel * 10) / 10,
    learningBalanceScore: Math.round(learningBalanceScore),
    balanceScore,
    expectedOutcome: generateExpectedOutcome(balanceScore, internalConnections),
  };
}

export function generateExpectedOutcome(balanceScore) {
  if (balanceScore >= 80) {
    return '🌟 매우 협력적인 모둠이 될 것으로 예상됩니다. 리더십과 팔로워십이 잘 분산되어 있어 높은 성과를 기대할 수 있습니다.';
  } else if (balanceScore >= 60) {
    return '👍 균형잡힌 모둠입니다. 적절한 지도와 함께 좋은 협력 관계를 만들어갈 수 있습니다.';
  } else if (balanceScore >= 40) {
    return '⚠️ 관계 형성에 시간이 필요할 수 있습니다. 초기 아이스브레이킹 활동을 통해 친밀감을 높여주세요.';
  }
  return '🔧 특별한 관심이 필요한 모둠입니다. 교사의 적극적인 중재와 관계 개선 활동이 필요합니다.';
}

export function createOptimalGroups(students, {
  groupSize = 4,
  groupSizes = null,
  considerGender = false,
  considerLearningLevel = false,
  links = [],
  pins = [],
} = {}) {
  const groups = [];
  const remainingStudents = [...students];
  const numGroups = groupSizes ? groupSizes.length : Math.ceil(students.length / groupSize);
  if (numGroups === 0) return groups;

  const avoidLinks = links.filter(l => l.type === 'avoid');
  const positiveLinks = links.filter(l => l.type !== 'avoid');
  const leaderLinks = links.filter(l => l.type === 'leader');

  // 자리 배정 먼저: 모둠별 크기를 미리 확정하고(직접 지정했으면 그대로, 아니면 균등 계산),
  // 성별·학습수준 목표 인원을 그 크기 비례로 나눠둔다. 사람 채우기는 이 목표를 만족하는
  // 후보들 중에서만 관계·성격 점수로 고른다.
  const resolvedGroupSizes = groupSizes || Array.from({ length: numGroups }, (_, i) => (
    i < numGroups - 1 ? groupSize : students.length - groupSize * (numGroups - 1)
  ));
  // groupSizes를 직접 지정했는데 합계가 실제 학생 수와 다르면(예: cleanupSociogramData()가
  // 뒤늦게 학생을 빼서 UI가 검증한 시점과 실제 인원이 달라짐), 조용히 학생을 잃어버리거나
  // (합계<인원) 뒷모둠이 이유 없이 덜 채워지는(합계>인원) 대신 경고를 남긴다 — 배정 안
  // 된 학생은 함수 끝에서 마지막 모둠에 추가해 절대 사라지지 않게 한다(2026-09-07,
  // 코드 리뷰에서 발견).
  if (groupSizes) {
    const total = groupSizes.reduce((a, b) => a + b, 0);
    if (total !== students.length) {
      console.warn(`모둠 구성: 지정된 모둠 인원 합계(${total}명)가 실제 학생 수(${students.length}명)와 다릅니다.`);
    }
  }
  const genderQuotas = considerGender
    ? computeCategoryQuotas(students, genderOf, GENDER_CATEGORIES, resolvedGroupSizes)
    : null;
  const levelQuotas = considerLearningLevel
    ? computeCategoryQuotas(students, learningLevelOf, LEARNING_LEVEL_CATEGORIES, resolvedGroupSizes)
    : null;

  // 수동 배치(pins)를 각 모둠에 먼저 채운다. 정원을 넘는 핀은 무시하고 경고만 남긴다
  // (정상 흐름에선 UI가 이미 막으므로 발생하지 않아야 하는 방어 코드).
  const byId = new Map(students.map(s => [s.id, s]));
  const groupArrays = Array.from({ length: numGroups }, () => []);
  pins.forEach(({ studentId, groupNumber }) => {
    const student = byId.get(studentId);
    const groupIndex = groupNumber - 1;
    if (!student || groupIndex < 0 || groupIndex >= numGroups) return;
    if (groupArrays[groupIndex].length >= resolvedGroupSizes[groupIndex]) {
      console.warn(`모둠 구성: ${groupNumber}모둠 정원을 넘는 핀은 무시합니다(학생 ${studentId}).`);
      return;
    }
    const idxInRemaining = remainingStudents.indexOf(student);
    if (idxInRemaining === -1) return; // 이미 배치됨(중복 핀 등)
    groupArrays[groupIndex].push(student);
    remainingStudents.splice(idxInRemaining, 1);
  });

  for (let i = 0; i < numGroups; i++) {
    const group = groupArrays[i];
    const targetSize = resolvedGroupSizes[i];

    if (remainingStudents.length === 0 && group.length === 0) continue;

    // 첫 번째 학생부터 목표 인원을 존중해야 한다 — 안 그러면 계획이 첫 자리부터 어긋난다
    // (예: 이 모둠의 여학생 목표가 0인데 리더십만 보고 여학생을 먼저 뽑아버리면, 이후
    // 자리들이 그 어긋남을 못 바로잡을 수도 있다). 그래서 모든 자리(첫 자리 포함)를 같은
    // 후보 풀 좁히기 절차를 거치게 하고, 그 안에서만 선택 기준(첫 자리=리더십, 이후=관계·
    // 성격 점수)을 다르게 적용한다. 핀으로 이미 채워진 모둠은 group.length가 0이 아니므로
    // 자동으로 "관계·성격 점수 기반 선택"으로 넘어간다 — 별도 분기 없이 "나머지는 알고리즘이
    // 채운다"가 그대로 재현된다.
    while (group.length < targetSize && remainingStudents.length > 0) {
      let candidatePool = remainingStudents;
      if (genderQuotas) candidatePool = applyCategoryQuota(candidatePool, group, genderQuotas[i], genderOf);
      if (levelQuotas) candidatePool = applyCategoryQuota(candidatePool, group, levelQuotas[i], learningLevelOf);

      let chosen;
      if (group.length === 0) {
        // 첫 번째 학생: 리더 지명 횟수 기준으로 선택
        const sortedByLeadership = [...candidatePool].sort((a, b) => {
          const aCount = leaderLinks.filter(l => l.target === a.id).length;
          const bCount = leaderLinks.filter(l => l.target === b.id).length;
          return bCount - aCount;
        });
        chosen = sortedByLeadership[0];
      } else {
        let bestScore = -Infinity;
        chosen = candidatePool[0];
        for (const candidate of candidatePool) {
          const s = scoreCandidateForGroup(candidate, group, { avoidLinks, positiveLinks });
          if (s > bestScore) {
            bestScore = s;
            chosen = candidate;
          }
        }
      }

      group.push(chosen);
      remainingStudents.splice(remainingStudents.indexOf(chosen), 1);
    }

    const groupAnalysis = analyzeGroup(group, positiveLinks);
    groups.push({ id: i + 1, members: group, analysis: groupAnalysis });
  }

  // groupSizes 합계가 실제 인원보다 적었던 경우(위 경고 참고) 등으로 배정 못 한 학생이
  // 남아 있으면, 조용히 사라지게 두지 않고 마지막 모둠에 추가한다.
  if (remainingStudents.length > 0 && groups.length > 0) {
    const lastGroup = groups[groups.length - 1];
    lastGroup.members.push(...remainingStudents);
    lastGroup.analysis = analyzeGroup(lastGroup.members, positiveLinks);
  }

  return groups;
}
