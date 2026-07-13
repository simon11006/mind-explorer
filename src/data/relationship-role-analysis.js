export const ROLE_CATEGORIES = ['리더', '의견조율', '관리·정리', '창의·아이디어'];

const ROLE_ALIASES = {
  리더: ['리더', '회장', '모둠장', '발표'],
  의견조율: ['의견조율', '조율', '중재', '협력'],
  '관리·정리': ['관리·정리', '관리정리', '관리', '정리', '기록'],
  '창의·아이디어': ['창의·아이디어', '창의 아이디어', '창의', '아이디어', '기획'],
};

function number(value, fallback = 3) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
}

function canonicalRole(value) {
  const text = String(value || '');
  return ROLE_CATEGORIES.find((role) => ROLE_ALIASES[role].some((alias) => text.includes(alias))) || null;
}

function studentMetrics(student, links = []) {
  const id = Number(student.id ?? student.studentId);
  const personality = student.personalityData || null;
  const incoming = links.filter((link) => Number(link.target) === id && link.type !== 'avoid');
  const avoidIncoming = links.filter((link) => Number(link.target) === id && link.type === 'avoid').length;
  return {
    id,
    personality,
    extraversion: number(personality?.extraversion),
    agreeableness: number(personality?.agreeableness),
    conscientiousness: number(personality?.conscientiousness),
    neuroticism: number(personality?.neuroticism),
    openness: number(personality?.openness),
    positiveIncoming: incoming.length,
    leaderIncoming: incoming.filter((link) => link.type === 'leader').length,
    supportIncoming: incoming.filter((link) => link.type === 'support' || link.type === 'trust').length,
    avoidIncoming,
  };
}

function roleScore(role, metrics) {
  if (role === '리더') {
    return (metrics.extraversion + metrics.conscientiousness) / 2
      + Math.min(metrics.leaderIncoming, 3) * 0.3
      + Math.min(metrics.positiveIncoming, 8) * 0.04
      - metrics.avoidIncoming * 0.08;
  }
  if (role === '의견조율') {
    return (metrics.agreeableness + (6 - metrics.neuroticism)) / 2
      + Math.min(metrics.supportIncoming, 4) * 0.18
      - metrics.avoidIncoming * 0.06;
  }
  if (role === '관리·정리') return metrics.conscientiousness;
  return (metrics.openness + metrics.extraversion) / 2;
}

function priorityForScore(score) {
  if (score >= 4.2) return 'high';
  if (score >= 3.2) return 'medium';
  return 'low';
}

function evidenceReason(role, metrics, considerLearningLevel, learningLevel) {
  const learning = considerLearningLevel && learningLevel && learningLevel !== '미지정'
    ? `, 학습수준 ${learningLevel}`
    : '';
  if (!metrics.personality) {
    return `성격검사 미완료로 선택받은 관계 ${metrics.positiveIncoming}회와 리더 지목 ${metrics.leaderIncoming}회를 중심으로 ${role} 역할을 제안함${learning}`;
  }
  if (role === '리더') {
    return `외향성 ${metrics.extraversion}점, 성실성 ${metrics.conscientiousness}점, 리더 지목 ${metrics.leaderIncoming}회를 근거로 주도 역할을 제안함${learning}`;
  }
  if (role === '의견조율') {
    return `친화성 ${metrics.agreeableness}점, 정서 안정 지표 ${6 - metrics.neuroticism}점, 신뢰·도움 선택 ${metrics.supportIncoming}회를 근거로 조율 역할을 제안함${learning}`;
  }
  if (role === '관리·정리') {
    return `성실성 ${metrics.conscientiousness}점과 선택받은 관계 ${metrics.positiveIncoming}회를 근거로 기록과 진행 관리 역할을 제안함${learning}`;
  }
  return `개방성 ${metrics.openness}점과 외향성 ${metrics.extraversion}점을 근거로 아이디어 제안 역할을 추천함${learning}`;
}

function buildStrategy({ students, links, considerLearningLevel }) {
  const personalityCount = students.filter((student) => student.personalityData).length;
  const positiveCount = links.filter((link) => link.type !== 'avoid').length;
  const avoidCount = links.filter((link) => link.type === 'avoid').length;
  const learningText = considerLearningLevel
    ? '학습수준은 역할 난이도와 또래 지원 가능성을 조정하는 보조 기준으로 반영했습니다.'
    : '학습수준은 제외하고 교우관계와 성격 특성에 집중했습니다.';
  return `전체 ${students.length}명의 역할은 성격검사 완료 ${personalityCount}명과 긍정 관계 ${positiveCount}건을 바탕으로 강점이 실제 참여로 이어지도록 배치했습니다. 회피 관계 ${avoidCount}건은 리더나 조율 역할에 부담이 집중되지 않도록 함께 살펴야 합니다. ${learningText} 추천 강도는 해당 역할과 데이터가 일치하는 정도를 나타내므로, 교사는 첫 활동에서 학생의 수용도와 수행 모습을 확인한 뒤 역할을 순환하거나 조정해야 합니다.`;
}

export function buildRoleAnalysisOutputContract({ studentIds = [], considerLearningLevel = false } = {}) {
  return `## 출력 규칙
- 반드시 아래 형태의 JSON 객체만 반환한다.
- overallStrategy를 첫 번째 키로 작성하고, 실제 학급 수치와 역할 배정 원칙을 포함한 3~4문장으로 작성한다.
- 학생 ${studentIds.length}명(${studentIds.join(', ')})을 정확히 한 번씩 모두 포함한다.
- role은 "리더", "의견조율", "관리·정리", "창의·아이디어" 중 하나만 사용한다.
- priority는 근거가 2개 이상 뚜렷하면 high, 근거가 1개면 medium, 성장 기회 또는 자료 부족이면 low로 한다.
- 모든 학생에게 같은 priority를 주지 말고, 실제 근거에 따라 최소 두 단계 이상 사용한다.
- reason은 성격 점수, 선택 횟수, 리더 지목 횟수${considerLearningLevel ? ', 학습수준' : ''} 중 실제 수치 2개 이상을 포함한 한 문장으로 작성한다.
- 학생별 장문 설명이나 추가 필드는 만들지 않는다.

{
  "overallStrategy": "전체 역할 분담 전략",
  "roleAssignments": [
    { "studentId": 1, "role": "리더", "priority": "high", "reason": "실제 수치에 근거한 한 문장" }
  ]
}`;
}

export function buildFallbackRoleAssignments({ students = [], links = [], considerLearningLevel = false } = {}) {
  const capacity = Math.ceil(students.length / ROLE_CATEGORIES.length);
  const counts = Object.fromEntries(ROLE_CATEGORIES.map((role) => [role, 0]));
  const candidates = students.map((student) => {
    const metrics = studentMetrics(student, links);
    const scores = Object.fromEntries(ROLE_CATEGORIES.map((role) => [role, roleScore(role, metrics)]));
    const ordered = ROLE_CATEGORIES.slice().sort((a, b) => scores[b] - scores[a]);
    return { student, metrics, scores, ordered, confidence: scores[ordered[0]] - scores[ordered[1]] };
  }).sort((a, b) => b.confidence - a.confidence);

  const assignments = candidates.map(({ student, metrics, scores, ordered }) => {
    const role = ordered.find((candidate) => counts[candidate] < capacity) || ordered[0];
    counts[role] += 1;
    return {
      studentId: Number(student.id),
      studentName: student.name,
      recommendedRoles: [{
        role,
        priority: priorityForScore(scores[role]),
        reason: evidenceReason(role, metrics, considerLearningLevel, student.learningLevel),
      }],
      personalityMatch: '',
      teachingTips: [],
    };
  }).sort((a, b) => a.studentId - b.studentId);

  return {
    roleAssignments: assignments,
    overallStrategy: buildStrategy({ students, links, considerLearningLevel }),
  };
}

export function normalizeRoleAnalysisResult(result, context = {}) {
  const { students = [], links = [], considerLearningLevel = false } = context;
  if (!result || !Array.isArray(result.roleAssignments)) return null;
  const studentById = new Map(students.map((student) => [Number(student.id), student]));
  const seen = new Set();
  const normalized = [];

  for (const assignment of result.roleAssignments) {
    const studentId = Number(assignment.studentId);
    const student = studentById.get(studentId);
    const sourceRole = assignment.role || assignment.recommendedRoles?.[0]?.role;
    const role = canonicalRole(sourceRole);
    if (!student || !role || seen.has(studentId)) return null;
    seen.add(studentId);
    const metrics = studentMetrics(student, links);
    const aiReason = String(assignment.reason || assignment.recommendedRoles?.[0]?.reason || '').trim();
    const reason = /\d/.test(aiReason) && aiReason.length >= 20
      ? aiReason
      : evidenceReason(role, metrics, considerLearningLevel, student.learningLevel);
    const score = roleScore(role, metrics);
    normalized.push({
      studentId,
      studentName: student.name,
      recommendedRoles: [{ role, priority: priorityForScore(score), reason }],
      personalityMatch: '',
      teachingTips: [],
      _roleScore: score,
    });
  }

  if (seen.size !== studentById.size) return null;
  const priorities = new Set(normalized.map((item) => item.recommendedRoles[0].priority));
  if (priorities.size === 1 && normalized.length >= 3) {
    const ranked = normalized.slice().sort((a, b) => b._roleScore - a._roleScore || a.studentId - b.studentId);
    const edgeCount = Math.max(1, Math.floor(ranked.length / 4));
    ranked.forEach((item, index) => {
      item.recommendedRoles[0].priority = index < edgeCount
        ? 'high'
        : index >= ranked.length - edgeCount ? 'low' : 'medium';
    });
  }
  normalized.forEach((item) => { delete item._roleScore; });
  const fallbackStrategy = buildStrategy({ students, links, considerLearningLevel });
  const strategy = String(result.overallStrategy || '').trim();
  return {
    roleAssignments: normalized,
    overallStrategy: strategy.length >= 180 ? strategy : `${strategy} ${fallbackStrategy}`.trim(),
  };
}
