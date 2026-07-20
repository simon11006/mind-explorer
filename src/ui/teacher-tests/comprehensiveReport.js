import {
  extractDomainScores, calculateComprehensiveScoreFromDomains, getRiskLevelFromScore,
} from '../../data/comprehensive-score.js';

// 종합분석("종합분석 (SCT, HTP)") 보고서를 실제로 만드는 프롬프트 생성 + AI 호출 + 응답 파싱 로직.
// 원래 src/ui/teacher-overview/overview-classic.js에 있던 generateComprehensiveReport 본문을
// 그대로 옮겨왔다(classic-ratchet: classic 파일엔 새 로직을 추가할 수 없어서, PITR/KFD 4종
// 확장을 위해 이 로직 자체를 React/ESM으로 이전). classic의 generateComprehensiveReport는
// 이제 이 모듈을 호출하는 얇은 래퍼로만 남는다.

// classic의 cleanCalculationContent와 100% 동일(문자열 정리 로직, 이전 그대로).
function cleanCalculationContent(text) {
  return text
    .replace(/📊\s*\*\*종합점수\s*계산\s*결과\*\*[\s\S]*?(?=\*\*|\n\n|$)/gi, '')
    .replace(/📊\s*\*\*종합점수\s*계산[\s\S]*?(?=\*\*|\n\n|$)/gi, '')
    .replace(/\([가-힣\w\s]*특성\s*\d+\s*[×*]\s*[\d.%]+\)\s*\+[\s\S]*?=\s*[\d.]+/gi, '')
    .replace(/\(인지적\s*특성\s*\d+\s*[×*]\s*[\d.%]+\)[\s\S]*?=\s*[\d.]+/gi, '')
    .replace(/\(정서적\s*특성\s*\d+\s*[×*]\s*[\d.%]+\)[\s\S]*?=\s*[\d.]+/gi, '')
    .replace(/\(사회적\s*특성\s*\d+\s*[×*]\s*[\d.%]+\)[\s\S]*?=\s*[\d.]+/gi, '')
    .replace(/\(자아개념\s*\d+\s*[×*]\s*[\d.%]+\)[\s\S]*?=\s*[\d.]+/gi, '')
    .replace(/\([^)]*반올림[^)]*\)/gi, '')
    .replace(/반올림하여\s*\d+/gi, '')
    .replace(/[\d.]+\s*\+\s*[\d.]+\s*\+\s*[\d.]+\s*\+\s*[\d.]+\s*=\s*[\d.]+/gi, '')
    .replace(/\d+\s*\*\s*[\d.%]+\s*=\s*[\d.]+/gi, '')
    .replace(/\n\s*\n\s*\n/g, '\n\n')
    .replace(/[^\S\r\n]+/g, ' ')
    .trim();
}

// classic의 extractSectionImproved와 100% 동일(=== 구분자로 섹션 추출, 이전 그대로).
export function extractSectionImproved(text, sectionName) {
  if (!text) return '';
  const sections = text.split('===');
  for (let i = 0; i < sections.length; i++) {
    const section = sections[i].trim();
    if (section.includes(sectionName)) {
      if (i + 1 < sections.length) {
        let content = sections[i + 1].trim();
        if (sectionName === '학생프로필') {
          content = cleanCalculationContent(content);
        }
        return content;
      }
    }
  }
  return '';
}

const RISK_LEVEL_TEXT_KO = {
  excellent: '매우 건강함', good: '건강함', normal: '성장중', attention: '관심 필요', danger: '집중 지원',
};

function riskText(level) {
  return RISK_LEVEL_TEXT_KO[level] || '성장중';
}

// PITR/KFD teacherAnalysis(정규화된 형태 — pitr-result-helpers.js/kfd-result-helpers.js 참고,
// { summary, riskLevel, attentionPoints[] } 공통 필드 보유)를 프롬프트용 텍스트 섹션으로 변환.
function formatSupplementarySection(label, analysis) {
  if (!analysis) return '';
  const points = (analysis.attentionPoints || []).slice(0, 3).map((p) => `- ${p}`).join('\n');
  return `\n\n**${label} 추가 관찰(위험도: ${riskText(analysis.riskLevel)}):**\n${analysis.summary || '요약 없음'}${points ? `\n${points}` : ''}`;
}

// 있는 검사만 반영하는 데이터 기반 프롬프트. SCT/HTP는 항상 필수(수치 점수 보유),
// PITR/KFD는 있을 때만 보강 섹션으로 덧붙는다(둘 다 없으면 원래 2종 프롬프트와 동일).
export function buildComprehensivePrompt({ student, sct, htp, pitr, kfd }) {
  const grade = parseInt(student.grade);
  const supplementary = `${formatSupplementarySection('빗속의 사람(PITR)', pitr)}${formatSupplementarySection('가족그림탐험(KFD)', kfd)}`;

  return `
당신은 초등학교 전문 교육심리상담사입니다. ${grade}학년 ${student.class}반 ${student.number}번 ${student.name} 학생의 SCT(문장완성검사)와 HTP(그림검사) 결과를 종합분석해주세요.

**검사 결과:**
- SCT 점수: ${sct.totalScore}/10점 (${riskText(sct.riskLevel)})
- HTP 점수: ${htp.totalScore}/10점 (${riskText(htp.riskLevel)})

**SCT 분석결과:**
${sct.overallAssessment || 'SCT 분석 결과 없음'}

**HTP 분석결과:**
${htp.overallAssessment || 'HTP 분석 결과 없음'}${supplementary}

다음 3개 섹션으로 나누어 작성해주세요. 위에 추가 관찰(PITR/KFD)이 있다면 핵심인사이트와 교실전략에서도 함께 참고해주세요.

===핵심인사이트===
검사 결과를 종합했을 때 이 학생의 가장 중요한 특징 3가지를 구체적으로 설명해주세요.
===학생프로필===
이 학생의 심리적 특성을 다음 4개 영역으로 나누어 분석해주세요. 각 영역마다 **[영역명]** 구분자와 점수를 반드시 사용해주세요:
**[인지적특성]**
점수: [1-10점 숫자만]
검사 결과를 바탕으로 이 학생의 학습능력, 사고방식, 문제해결 접근법을 3-4문장으로 구체적으로 분석해주세요.
**[정서적특성]**
점수: [1-10점 숫자만]
검사 결과를 바탕으로 이 학생의 감정표현, 감정조절, 정서적 안정성을 3-4문장으로 구체적으로 분석해주세요.
**[사회적특성]**
점수: [1-10점 숫자만]
검사 결과를 바탕으로 이 학생의 또래관계, 소통방식, 집단 내 역할을 3-4문장으로 구체적으로 분석해주세요.
**[자아개념]**
점수: [1-10점 숫자만]
검사 결과를 바탕으로 이 학생의 자존감, 자기인식, 미래에 대한 태도를 3-4문장으로 구체적으로 분석해주세요.

각 영역마다 **[영역명]** 표시와 점수를 정확히 사용하고, 3-4문장으로 완전히 작성해주세요.

**중요: 점수 계산 과정이나 수식은 절대 포함하지 말고, 순수한 심리적 특성 분석만 작성해주세요.**

===교실전략===
담임교사가 수업시간과 일상에서 이 학생을 효과적으로 지도할 수 있는 구체적인 방법을 정확히 4가지만 제시해주세요.

각 섹션은 === 구분자로 명확히 나누어서 작성해주세요.
`;
}

// PITR/KFD 위험 신호가 있으면 점수를 안전 쪽으로만 깎는다(끌어올리지 않음). RISK_LEVELS
// 등급 구간(comprehensive-score.js — danger:[1,2], attention:[3,4], normal:[5,6]...)에 맞춰
// danger 신호는 반드시 danger 구간(≤2)으로, attention 신호는 최소 attention 구간(≤4)으로
// 떨어지도록 캡을 건다 — "위험 신호가 있는데 종합 등급은 정상으로 뜨는" 모순을 방지.
export function capScoreByRisk(score, riskLevel) {
  if (riskLevel === 'danger') return Math.min(score, 2);
  if (riskLevel === 'attention') return Math.min(score, 4);
  return score;
}

// student/sct/htp는 필수, pitr/kfd는 있으면 프롬프트·testsIncluded·점수 캡에 반영된다(없으면
// 기존 2종 동작과 100% 동일). callGeminiApi는 실제로는 classic의 callGeminiAPI 래퍼를 주입받는다
// (테스트에서는 모킹) — 이 모듈 자체는 AI SDK나 Firestore를 직접 알지 못한다.
export async function generateComprehensiveReportV2({ student, sct, htp, pitr = null, kfd = null, callGeminiApi }) {
  const prompt = buildComprehensivePrompt({ student, sct, htp, pitr, kfd });
  const aiResponse = await callGeminiApi(prompt, 6000);

  if (!aiResponse || aiResponse.trim() === '') {
    throw new Error('AI 응답이 비어있습니다. 잠시 후 다시 시도해주세요.');
  }

  const keyInsights = extractSectionImproved(aiResponse, '핵심인사이트') || '이 학생의 검사 결과를 종합한 주요 특징을 분석하고 있습니다.';
  const studentProfile = extractSectionImproved(aiResponse, '학생프로필') || '학생의 인지적, 정서적, 사회적, 자아개념 측면을 종합적으로 분석하고 있습니다.';
  const classroomStrategy = extractSectionImproved(aiResponse, '교실전략') || '담임교사가 활용할 수 있는 구체적인 지도 전략을 준비하고 있습니다.';

  const domainScores = extractDomainScores(aiResponse);
  const recalculatedScore = calculateComprehensiveScoreFromDomains(domainScores, student.grade);

  let overallScore = recalculatedScore.score;
  overallScore = capScoreByRisk(overallScore, pitr?.riskLevel);
  overallScore = capScoreByRisk(overallScore, kfd?.riskLevel);
  const overallRiskLevel = getRiskLevelFromScore(overallScore);

  const testsIncluded = ['sct', 'htp'];
  if (pitr) testsIncluded.push('pitr');
  if (kfd) testsIncluded.push('kfd');

  return {
    keyInsights,
    studentProfile,
    classroomStrategy,
    overallRiskLevel,
    overallScore,
    fullReport: aiResponse,
    reportDate: new Date().toISOString(),
    sctAnalysis: sct || {},
    htpAnalysis: htp || {},
    pitrAnalysis: pitr || null,
    kfdAnalysis: kfd || null,
    testsIncluded,
    scoreExplanation: recalculatedScore.explanation,
    scoreBreakdown: recalculatedScore.breakdown,
    domainScores,
  };
}
