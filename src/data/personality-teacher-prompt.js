// 성격돋보기 교사용 보고서의 AI 프롬프트 생성(순수 함수).
// personality-module-classic.js의 generateTeacherReportAIAnalysis()가 갖고 있던 인라인
// 프롬프트를 이전한 것으로, 하위요인(facet) 프로파일과 응답 신뢰도 판정을 추가해 AI가
// 요인 평균만이 아니라 하위요인 편차·응답 타당도까지 반영해 분석하게 한다.
import {
  FACET_NAMES, computeBig5FacetScores, computeReliabilityReport,
} from './personality-scoring.js';

const DOMAIN_NAMES_KO = {
  extraversion: '외향성',
  agreeableness: '친화성',
  conscientiousness: '성실성',
  neuroticism: '정서성',
  openness: '개방성',
};

const RELIABILITY_LABELS_KO = {
  high: '높음 — 문항을 잘 읽고 일관되게 응답함. 결과를 신뢰하고 활용 가능',
  medium: '보통 — 응답 습관의 영향이 보임. 결과는 참고용으로 신중히 해석',
  low: '낮음 — 무성의/편향 응답 신호가 뚜렷함. 재검사 권장, 결과 해석 유보',
};

const REASON_TEXTS_KO = {
  straightline: '같은 답을 연속으로 매우 많이 선택',
  midrate: "'보통이다' 응답 과다",
  extreme: '양극단 응답 과다',
  acquiescence: '문항 내용과 무관하게 한쪽으로 치우친 응답',
  inconsistent: '정채점 문항과 역채점 문항의 응답이 서로 어긋남',
  missing: '무응답 문항 존재',
};

// 하위요인 점수 블록(v2 답안만 산출됨 — 없으면 빈 문자열).
function facetProfileBlock(answers, questions) {
  const facetScores = computeBig5FacetScores(questions, answers);
  const lines = Object.keys(DOMAIN_NAMES_KO)
    .filter((dimension) => facetScores[dimension])
    .map((dimension) => {
      const parts = Object.entries(facetScores[dimension])
        .map(([facet, score]) => `${FACET_NAMES[facet] || facet} ${score.toFixed(1)}`);
      return `- ${DOMAIN_NAMES_KO[dimension]}: ${parts.join(', ')}`;
    });
  if (lines.length === 0) return '';
  return `
**하위요인 프로파일 (1~5점, BFI-2 구조):**
${lines.join('\n')}

하위요인 해석 지침: 같은 요인 안에서 하위요인 점수 차이가 0.8 이상이면 반드시 그 차이를 구체적으로 언급해주세요(예: "외향성은 보통이지만 사교성은 높고 자기주장은 낮아, 어울리기는 좋아하되 나서서 말하기는 어려워하는 유형").
`;
}

function reliabilityBlock(answers, questions) {
  const report = computeReliabilityReport(answers, questions);
  const reasons = report.reasons.map((code) => REASON_TEXTS_KO[code] || code);
  return `
**응답 신뢰도 판정:** ${RELIABILITY_LABELS_KO[report.grade]}${reasons.length > 0 ? `\n- 판정 근거: ${reasons.join(' / ')}` : ''}
${report.grade === 'high' ? '' : `
⚠️ 필수 지침(반드시 지킬 것): 위 응답 신뢰도가 '${report.grade === 'low' ? '낮음' : '보통'}'이므로, **1. 전체적인 성격특성** 섹션의 첫 문장은 반드시 응답 신뢰도 안내로 시작해주세요${report.grade === 'low' ? ' (예: "이번 검사는 응답 패턴상 결과가 실제 성격과 다를 수 있어 재검사를 권장하며, 아래 분석은 참고용으로만 활용해 주시기 바랍니다.")' : ' (예: "이번 검사는 응답 습관의 영향이 일부 보여 결과를 참고용으로 해석하시길 권합니다.")'}. 이후의 모든 해석도 단정적 표현 대신 "~일 가능성이 있다" 수준으로 신중하게 작성해주세요.
`}`;
}

export function buildTeacherReportPrompt({ studentName, grade, className, convertedScores, answers, questions }) {
  const validAnswers = Array.isArray(answers) ? answers : [];
  const hasAnswers = validAnswers.length > 0 && questions.length === validAnswers.length;
  const facetBlock = hasAnswers ? facetProfileBlock(validAnswers, questions) : '';
  const validityBlock = hasAnswers ? reliabilityBlock(validAnswers, questions) : '';

  return `
초등교육 전문가로서 다음 학생의 Big Five 성격검사 결과를 바탕으로 교사용 전문 분석을 작성해주세요.

**학생 정보:** ${studentName} (${grade}학년 ${className}반)

**Big Five 성격 점수 (100점 만점):**
- 외향성: ${convertedScores.extraversion}점
- 친화성: ${convertedScores.agreeableness}점
- 성실성: ${convertedScores.conscientiousness}점
- 정서안정성: ${convertedScores.neuroticism}점
- 개방성: ${convertedScores.openness}점
${facetBlock}${validityBlock}
⚠️ 점수 해석 원칙 ⚠️
- 이 0~100점은 문항 평균을 보기 쉽게 환산한 값이며 또래 규준의 백분위나 표준점수가 아닙니다.
- 0-25점: 매우 낮음 / 26-45점: 낮음 / 46-55점: 보통 / 56-75점: 높음 / 76-100점: 매우 높음
- 높고 낮음은 우열이나 정상·비정상을 뜻하지 않습니다. 낮은 쪽과 높은 쪽에서 각각 기대되는 행동 경향과 필요한 환경을 중립적으로 설명하세요.
- 단일 점수로 성격을 고정하거나 진단하지 말고, 교실 관찰로 확인할 수 있는 가설의 형태("~할 가능성이 있습니다")로 작성하세요.
- 정서안정성은 원래 정서성 문항을 역산한 점수입니다. 낮은 점수를 단순히 "감정이 풍부하다"고 미화하거나 병리화하지 말고, 스트레스 민감성과 회복 지원을 구체적으로 설명하세요.

다음 4개 섹션으로 나누어 전문적으로 분석해주세요:

**1. 전체적인 성격특성**
이 학생의 Big Five 점수를 종합하여 전반적인 성격 특성을 2-3문단으로 분석해주세요. 점수가 높은 순서대로 나열하지 말고, 두 개 이상의 요인이 실제 학습·관계 상황에서 어떻게 함께 작용하는지 설명하세요. 특히 두드러지는 자원, 부담이 생길 수 있는 조건, 교사가 관찰로 확인할 지점을 구체적으로 포함하세요. 세부 점수가 제공된 경우 같은 요인 안의 차이가 0.8 미만이더라도 의미 있는 조합이 있으면 종합 해석에 반영하세요.

**2. 교실에서 예상되는 모습**
학습 태도, 참여 방식, 친구들과의 관계 형성 패턴, 교사와의 상호작용 특성 등을 2-3문단으로 구체적으로 기술해주세요. 실제 교실 상황에서 어떤 모습을 보일지 예측해주세요.

**3. 성장가능성과 지원방향**
이 학생이 가진 잠재력과 성장 가능성을 파악하고, 효과적인 지도 방향과 접근법을 2-3문단으로 제시해주세요. 특별히 주의하거나 격려해야 할 부분도 포함해주세요.

**4. 가정연계 지원방안**
학부모와의 상담 시 활용할 수 있는 구체적인 지원방안을 4-5가지 제시해주세요.
반드시 다음과 같은 형식으로 각 방안을 작성해주세요:

1. **방안제목**
   - 이유: (이 방안이 왜 필요한지 성격 점수를 근거로 2-3줄 설명)
   - 실행방법: (가정에서 구체적으로 어떻게 실천할지 2-3줄 설명)

2. **방안제목**
   - 이유: (이 방안이 왜 필요한지 성격 점수를 근거로 2-3줄 설명)
   - 실행방법: (가정에서 구체적으로 어떻게 실천할지 2-3줄 설명)

위 형식을 정확히 지켜서 작성해주세요. 각 번호와 **제목**, "이유:", "실행방법:" 키워드를 반드시 포함해야 합니다.

각 섹션은 교사가 학생을 이해하고 지도하는 데 실질적으로 도움이 되는 전문적이고 구체적인 내용으로 작성해주세요. 학생을 특정 "유형"으로 단정하지 말고, 검사 결과와 실제 관찰이 다를 수 있다는 점을 자연스럽게 반영하세요.
        `;
}
