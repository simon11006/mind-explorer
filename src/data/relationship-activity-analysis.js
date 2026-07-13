function classSummary(data) {
  const isolated = data.isolatedStudentIds?.length
    ? `긍정 관계에서 선택받지 못한 학생은 ${data.isolatedStudentIds.join(', ')}번입니다.`
    : '긍정 관계에서 선택받지 못한 학생은 없습니다.';
  const avoided = data.highlyAvoidedStudents?.length
    ? `회피 선택이 집중된 학생은 ${data.highlyAvoidedStudents.map((item) => `${item.id}번(${item.count}회)`).join(', ')}입니다.`
    : '회피 선택이 특정 학생에게 집중된 현상은 없습니다.';
  return `전체 ${data.totalStudents}명에게 긍정 관계 ${data.positiveRelationships}건, 상호 관계 ${data.mutualRelationships}쌍, 회피 관계 ${data.avoidRelationships}건이 확인되었습니다. ${isolated} ${avoided} 공개적인 지목이나 강제 화해는 피하고, 교사가 안전한 짝과 모둠을 미리 정한 뒤 짧은 협력 경험부터 단계적으로 늘려야 합니다.`;
}

export function buildActivityAnalysisOutputContract(data) {
  return `## 출력 규칙
- 반드시 아래 형태의 JSON 객체만 반환한다.
- overallRecommendation을 첫 번째 키로 작성하고, 긍정 관계 ${data.positiveRelationships}건, 상호 관계 ${data.mutualRelationships}쌍, 회피 관계 ${data.avoidRelationships}건, 고립 위험 학생 ${data.isolatedStudents}명을 모두 언급한다.
- 활동은 정확히 2개이며 소통·협력 증진과 관계 형성 지원을 하나씩 작성한다.
- 각 활동은 이 학급의 수치와 위험 요인에 맞춘 서로 다른 활동이어야 하며, 공개 지목·강제 사과·강제 친밀감 형성은 금지한다.
- steps는 교사가 그대로 실행할 수 있는 4~5단계로 작성한다.
- expectedEffect는 짧은 효과 3개를 마침표로 구분한다.
- 아래 필드 외의 장문 설명이나 추가 필드는 만들지 않는다.

{
  "overallRecommendation": "학급 수치에 근거한 추천 이유와 안전 원칙 3~4문장",
  "activities": [
    {
      "category": "소통·협력 증진",
      "icon": "🤝",
      "title": "활동명",
      "description": "학급 상황을 반영한 목적과 방법 2~3문장",
      "materials": "준비물",
      "steps": ["1단계", "2단계", "3단계", "4단계"],
      "expectedEffect": "효과 1. 효과 2. 효과 3"
    },
    {
      "category": "관계 형성 지원",
      "icon": "💝",
      "title": "활동명",
      "description": "학급 상황을 반영한 목적과 방법 2~3문장",
      "materials": "준비물",
      "steps": ["1단계", "2단계", "3단계", "4단계"],
      "expectedEffect": "효과 1. 효과 2. 효과 3"
    }
  ]
}`;
}

export function buildFallbackActivityAnalysis(data = {}) {
  const isolatedIds = data.isolatedStudentIds || [];
  const avoidCount = data.avoidRelationships || 0;
  const isolatedText = isolatedIds.length ? `${isolatedIds.join(', ')}번 학생` : '관계 확장이 필요한 학생';
  return {
    overallRecommendation: classSummary(data),
    activities: [
      {
        category: '소통·협력 증진',
        icon: '🤝',
        title: '관계 다리 협력 미션',
        description: `상호 관계 ${data.mutualRelationships}쌍을 안전한 관계 다리로 활용해 기존 친한 짝과 새로운 친구가 함께 짧은 과제를 해결합니다. 회피 관계 ${avoidCount}건에 해당하는 조합은 같은 팀에 두지 않습니다.`,
        materials: '협력 미션 카드, 역할 카드, 관찰 기록지, 타이머',
        steps: [
          '교사가 상호 선택 관계를 한 명씩 포함하되 회피 관계는 분리한 3인 모둠을 미리 구성합니다.',
          '기록자, 재료 담당, 발표자 역할을 학생이 선택하게 하고 8분짜리 공동 과제를 제시합니다.',
          '첫 과제 후 역할만 교대하여 모든 학생이 말하고 도움을 요청하는 경험을 갖게 합니다.',
          '모둠별로 친구에게서 도움받은 장면 한 가지를 익명 기록지에 적습니다.',
          '교사는 참여가 적었던 학생과 불편 신호를 기록해 다음 모둠 편성에 반영합니다.',
        ],
        expectedEffect: '새로운 대화 경험. 안전한 협력 확대. 상호 선택 증가',
      },
      {
        category: '관계 형성 지원',
        icon: '💝',
        title: '안전한 3인 연결 순환',
        description: `${isolatedText}을 공개하지 않고, 안정적인 또래 두 명과 함께 부담이 낮은 공통점 찾기 활동을 진행합니다. 친밀감을 강요하지 않고 긍정적인 접촉 횟수를 조금씩 늘리는 데 초점을 둡니다.`,
        materials: '공통점 질문 카드, 선택형 활동 카드, 개인 소감지',
        steps: [
          '교사가 고립 위험과 회피 관계를 확인해 심리적으로 안전한 3인 조합을 구성합니다.',
          '학생들은 답하기 싫은 질문은 건너뛸 수 있다는 원칙을 먼저 확인합니다.',
          '질문 카드로 공통점 두 가지를 찾고 세 명이 함께할 5분 활동을 하나 선택합니다.',
          '활동 뒤 서로의 도움이 된 행동을 한 가지씩 구체적으로 말하거나 적습니다.',
          '교사는 2주 동안 조합을 천천히 바꾸며 자발적 대화와 상호 선택 변화를 관찰합니다.',
        ],
        expectedEffect: '고립 위험 완화. 긍정 접촉 확대. 관계 안전감 향상',
      },
    ],
  };
}

export function normalizeActivityAnalysisResult(result, data) {
  if (!result || !Array.isArray(result.activities) || result.activities.length !== 2) return null;
  const fallback = buildFallbackActivityAnalysis(data);
  const categories = ['소통·협력 증진', '관계 형성 지원'];
  const activities = result.activities.map((activity, index) => {
    if (!activity || !activity.title || !activity.description || !Array.isArray(activity.steps)) return null;
    if (activity.steps.length < 4 || activity.steps.length > 6) return null;
    return {
      category: categories[index],
      icon: index === 0 ? '🤝' : '💝',
      title: String(activity.title).trim(),
      description: String(activity.description).trim(),
      materials: String(activity.materials || fallback.activities[index].materials).trim(),
      steps: activity.steps.map((step) => String(step).trim()).filter(Boolean),
      expectedEffect: String(activity.expectedEffect || fallback.activities[index].expectedEffect).trim(),
    };
  });
  if (activities.some((activity) => !activity)) return null;
  const recommendation = String(result.overallRecommendation || '').trim();
  return {
    activities,
    overallRecommendation: recommendation.length >= 180
      ? recommendation
      : `${recommendation} ${fallback.overallRecommendation}`.trim(),
  };
}
