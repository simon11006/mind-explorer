// 교우관계지도 AI 분석 실패 시 대체 분석 생성 + 분석 결과 검증/보완의 순수 로직.
// relationship-module.js의 generateDefaultAnalysis()/validateAndEnhanceAnalysis()를 그대로
// 옮긴 것이다(진행 상태 console.log/warn만 제거). window.analyzeRelationshipStyle/
// window.getRelationshipStyleData 존재 여부 체크는 호출부(relationship-module.js)가 그대로
// 소유하고, 여기는 이미 결정된 styleKey/style 데이터를 받아 결과 객체만 구성한다.

export const DEFAULT_STRENGTHS = ['친구와의 관계를 소중히 여기는 마음', '따뜻한 배려심', '성장하려는 의지'];
export const DEFAULT_MISSIONS = ['친구에게 먼저 인사하기', '친구의 이야기 잘 들어주기', '함께 놀 수 있는 활동 제안하기'];

export function buildDefaultAnalysisResult(styleKey, style) {
  return {
    relationshipStyle: styleKey,
    character: style.name,
    description: style.description,
    strengths: style.abilities || DEFAULT_STRENGTHS,
    missions: style.practiceMethods || DEFAULT_MISSIONS,
    growthTip: style.growthMethods ? style.growthMethods[0] : '친구들과의 관계를 소중히 여기고 더욱 따뜻한 마음으로 대해보세요!',
    specialMessage: '당신은 정말 멋진 친구예요! 계속해서 좋은 관계를 만들어가세요!',
  };
}

const REQUIRED_ANALYSIS_FIELDS = ['relationshipStyle', 'character', 'description', 'strengths', 'missions', 'growthTip'];

export function getMissingRequiredFields(analysisResult) {
  return REQUIRED_ANALYSIS_FIELDS.filter((field) => !analysisResult[field]);
}

const VALID_RELATIONSHIP_STYLES = [
  'bridge_builder', 'reliable_supporter', 'creative_leader', 'warm_friend',
  'growing_sprout', 'cheerful_companion', 'quiet_sage', 'active_explorer',
  'caring_angel', 'balanced_harmonizer',
];

const RELATIONSHIP_STYLE_MAPPING = {
  leader: 'creative_leader',
  connector: 'bridge_builder',
  deepFriend: 'warm_friend',
  helper: 'caring_angel',
  creative: 'creative_leader',
  thoughtful: 'quiet_sage',
  supporter: 'reliable_supporter',
  harmonizer: 'balanced_harmonizer',
  explorer: 'active_explorer',
  companion: 'cheerful_companion',
};

// AI가 잘못된/구버전 스타일 키를 반환한 경우 10가지 스타일 중 하나로 정규화.
export function normalizeRelationshipStyleKey(styleKey) {
  if (VALID_RELATIONSHIP_STYLES.includes(styleKey)) {
    return styleKey;
  }
  return RELATIONSHIP_STYLE_MAPPING[styleKey] || 'balanced_harmonizer';
}
