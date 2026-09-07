export function buildGroupFormationOutputContract({
  studentCount,
  groupSize,
  groupSizes = null,
  positiveCount,
  avoidCount,
  considerGender = false,
  considerLearningLevel = false,
}) {
  const expectedGroupCount = groupSizes ? groupSizes.length : Math.ceil(studentCount / groupSize);
  const optionText = [
    considerGender ? '성별 균형' : '',
    considerLearningLevel ? '학습수준 균형' : '',
  ].filter(Boolean).join('과 ') || '교우관계와 성격 특성';
  const sizeRuleText = groupSizes
    ? `각 모둠은 위 "모둠 인원 지정"에 명시된 인원수를 정확히 지켜서 구성하세요.`
    : `각 모둠은 가능한 한 ${groupSize}명으로 구성하되, 전체 학생 수를 ${groupSize}로 나눈 나머지가 있으면 일부 모둠은 ${groupSize + 1}명 또는 ${groupSize - 1}명으로 구성할 수 있습니다.`;

  return `
## 출력 규칙
- 다른 설명이나 마크다운 없이 유효한 JSON 객체 하나만 출력하세요.
- overallStrategy를 반드시 첫 번째 필드로 작성하세요.
- overallStrategy는 3~5문장, 250~450자로 작성하고 다음 내용을 모두 포함하세요: 긍정 관계 ${positiveCount}개를 분산·활용한 방식, 회피 관계 ${avoidCount}개의 분리 원칙, 성격 강점의 보완, 역할 운영 방식, 교사가 첫 활동에서 관찰할 지점.
- ${optionText}을 실제 배치에 어떻게 반영했는지 구체적으로 설명하세요. "균형 있게 구성했다" 같은 일반적인 한 문장으로 끝내지 마세요.
- members에는 studentId, studentName, role만 작성하세요. 학생별 reason이나 장문 설명은 작성하지 마세요.
- groupCharacteristics는 모둠별 1~2문장, teachingTips는 짧고 실행 가능한 문장 2개로 제한하세요.
- ${sizeRuleText}

{
  "overallStrategy": "구체적인 전체 모둠 구성 전략 3~5문장",
  "groups": [
    {
      "groupNumber": 1,
      "members": [
        { "studentId": 1, "studentName": "학생명", "role": "모둠장" }
      ],
      "groupCharacteristics": "관계와 성격 근거를 포함한 모둠 특징",
      "teachingTips": ["첫 번째 지도 팁", "두 번째 지도 팁"]
    }
  ]
}

전체 ${studentCount}명을 빠짐없이 정확히 한 번씩 배정하고, ${expectedGroupCount}개 모둠을 구성하세요. role은 "모둠장", "발표자", "기록자", "도우미" 중 하나만 사용하세요.`;
}

// 모둠별 인원(groupSizes)과 수동 배치(pins)를 프롬프트의 "필수 조건"에 넣을 문구로
// 만든다. 지난번 성별 균형이 "교육적 원칙"(권장 수준) 목록에만 있어서 AI가 관계 점수에
// 밀려 무시한 사례가 있었으므로(2026-09-07), 이 함수의 결과는 "🚨 필수 조건" 섹션
// 바로 뒤에 삽입해 최우선 규칙으로 다룬다. 두 값 다 없으면 빈 문자열(기존 프롬프트 그대로).
export function buildManualPlacementInstructions({ groupSizes, pins, students }) {
  const sections = [];

  if (groupSizes && groupSizes.length > 0) {
    const sizeLines = groupSizes.map((size, i) => `- ${i + 1}모둠: ${size}명`).join('\n');
    sections.push(`## 모둠 인원 지정 (필수)\n다음 모둠별 인원수를 정확히 지켜주세요:\n${sizeLines}`);
  }

  if (pins && pins.length > 0) {
    const byId = new Map(students.map(s => [s.id, s]));
    const pinLines = pins.map(({ studentId, groupNumber }) => {
      const student = byId.get(studentId);
      const label = student ? `${studentId}번 ${student.name}` : `${studentId}번`;
      return `- ${label} → ${groupNumber}모둠`;
    }).join('\n');
    sections.push(`## 수동 배치 (필수)\n다음 학생들은 반드시 지정된 모둠 번호에 배치해야 합니다:\n${pinLines}`);
  }

  return sections.join('\n\n');
}

export function buildGroupFormationFallbackStrategy({
  studentCount,
  groupCount,
  positiveCount = 0,
  avoidCount = 0,
  considerGender = false,
  considerLearningLevel = false,
}) {
  const optionSentence = [
    considerGender ? '성별이 한쪽에 몰리지 않도록 조정했습니다' : '',
    considerLearningLevel ? '학습수준이 특정 모둠에 편중되지 않도록 분산했습니다' : '',
  ].filter(Boolean).join(' 또한 ');

  return `전체 ${studentCount}명을 ${groupCount}개 모둠으로 나누면서 ${positiveCount}개의 긍정 관계는 협력의 연결고리로 분산하고, ${avoidCount}개의 회피 관계는 가능한 서로 다른 모둠에 배치했습니다. 관계 선택이 많은 학생과 관계 지원이 필요한 학생이 한 모둠에 과도하게 몰리지 않도록 조정하고, 외향성·친화성·성실성 등 서로 다른 강점이 보완되도록 구성했습니다. ${optionSentence ? `${optionSentence}. ` : ''}첫 활동에서는 모둠장에게 의견 조정, 발표자에게 참여 촉진, 기록자에게 과정 정리, 도우미에게 소외 학생 확인을 맡기고 실제 상호작용을 관찰해 다음 활동 전에 필요한 학생만 미세 조정하는 것이 좋습니다.`;
}

// AI 호출이 실패하거나 결과가 필수 조건을 지키지 않아 로컬 알고리즘으로 전환될 때도,
// 모든 학생을 같은 "도우미"로 표시하지 않도록 관계·성격 정보로 모둠 안 역할을 정한다.
// 반환 Map의 키는 학생 번호, 값은 모둠 활동 역할이다.
export function assignFallbackGroupRoles(members = [], links = []) {
  const remaining = [...members];
  const roles = new Map();
  const positiveLinks = links.filter((link) => link.type !== 'avoid');

  const count = (predicate) => links.filter(predicate).length;
  const score = (student, role) => {
    const id = student.id;
    const leadership = count((link) => link.type === 'leader' && link.target === id);
    const incoming = count((link) => positiveLinks.includes(link) && link.target === id);
    const outgoing = count((link) => positiveLinks.includes(link) && link.source === id);
    const extraversion = Number(student.personalityData?.extraversion) || 0;
    const conscientiousness = Number(student.personalityData?.conscientiousness) || 0;

    if (role === '모둠장') return leadership * 100 + incoming * 10 + extraversion;
    if (role === '발표자') return extraversion * 100 + outgoing * 10 + incoming;
    return conscientiousness * 100 + outgoing * 10 + incoming;
  };

  const choose = (role) => {
    if (remaining.length === 0) return;
    const chosen = remaining.reduce((best, student) => {
      const difference = score(student, role) - score(best, role);
      if (difference !== 0) return difference > 0 ? student : best;
      return Number(student.id) < Number(best.id) ? student : best;
    });
    roles.set(chosen.id, role);
    remaining.splice(remaining.indexOf(chosen), 1);
  };

  ['모둠장', '발표자', '기록자'].forEach(choose);
  remaining.forEach((student) => roles.set(student.id, '도우미'));
  return roles;
}

export function ensureDetailedGroupStrategy(result, context) {
  if (!result || typeof result !== 'object') return result;
  const strategy = typeof result.overallStrategy === 'string' ? result.overallStrategy.trim() : '';
  if (strategy.length >= 180) return result;

  const fallback = buildGroupFormationFallbackStrategy(context);
  return {
    ...result,
    overallStrategy: strategy ? `${strategy} ${fallback}` : fallback,
  };
}
