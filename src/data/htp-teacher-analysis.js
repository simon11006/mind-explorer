// teacher/t-htp.js(교사용 HTP 재분석)의 순수 텍스트 분석 함수들. 그대로 옮긴 것이다.
// `window.getRiskLevelFromScore`(teacher/t-overview.js에서 노출, src/data/comprehensive-score.js
// 의 getRiskLevelFromScore와 동일) 호출은 매개변수로 주입받는다.

const NEGATIVE_INDICATORS = {
  severe: { indicators: ['심각한 우울', '자해', '폭력적', '해리'], weight: -3 },
  high: { indicators: ['우울', '불안', '위축', '공격적', '고립'], weight: -2 },
  medium: { indicators: ['스트레스', '긴장', '예민', '소극적', '위축적'], weight: -1 },
  mild: { indicators: ['조심스러운', '내성적', '수줍은'], weight: -0.5 },
};

const POSITIVE_INDICATORS = {
  excellent: { indicators: ['창의적', '안정적', '균형잡힌', '건강한'], weight: 1.5 },
  good: { indicators: ['적절한', '발달적', '정상적'], weight: 1 },
};

const DRAWING_CONCERNS = ['비례 부족', '세부 생략', '압박감', '불안정'];
const DRAWING_STRENGTHS = ['세밀한 표현', '창의적', '균형잡힌'];

// HTP AI 분석 텍스트의 키워드를 가중치로 점수화(1~10점) + 5단계 위험도. getRiskLevelFromScore는
// src/data/comprehensive-score.js의 동일 함수를 주입(없으면 'normal').
export function calculateBasicHTPRisk(test, getRiskLevelFromScore) {
  if (!test || !test.analysis) return { level: 'excellent', score: 7, details: '분석 데이터 없음' };

  const analysisText = typeof test.analysis === 'string' ? test.analysis : JSON.stringify(test.analysis);
  const lowerText = analysisText.toLowerCase();

  const baseScore = 6;
  let scoreAdjustment = 0;
  const detectedIndicators = [];

  Object.entries(NEGATIVE_INDICATORS).forEach(([, data]) => {
    data.indicators.forEach((indicator) => {
      if (lowerText.includes(indicator)) {
        scoreAdjustment += data.weight;
        detectedIndicators.push({ indicator, level: 'negative' });
      }
    });
  });

  Object.entries(POSITIVE_INDICATORS).forEach(([, data]) => {
    data.indicators.forEach((indicator) => {
      if (lowerText.includes(indicator)) {
        scoreAdjustment += data.weight;
        detectedIndicators.push({ indicator, level: 'positive' });
      }
    });
  });

  DRAWING_CONCERNS.forEach((concern) => {
    if (lowerText.includes(concern)) scoreAdjustment -= 0.5;
  });

  DRAWING_STRENGTHS.forEach((strength) => {
    if (lowerText.includes(strength)) scoreAdjustment += 0.5;
  });

  const totalScore = Math.max(1, Math.min(10, Math.round(baseScore + scoreAdjustment)));
  const riskLevel = typeof getRiskLevelFromScore === 'function' ? getRiskLevelFromScore(totalScore) : 'normal';

  return {
    level: riskLevel,
    score: totalScore,
    details: detectedIndicators.length > 0
      ? `발견된 특성: ${detectedIndicators.map((i) => i.indicator).join(', ')}`
      : '정상 발달 범위',
    indicatorCount: detectedIndicators.length,
  };
}

// AI 응답에서 프롬프트/계산공식 잔재를 제거. 학생 이름 반복을 자연스러운 표현으로 일부
// 치환(종합 의견 섹션은 원본 유지) — Math.random()으로 4가지 대안 중 선택하므로 비결정적.
export function cleanAIResponse(text) {
  return text
    .replace(/📊\s*\*\*계산\s*공식\*\*:[\s\S]*?(?=\n\n|\*\*|$)/gi, '')
    .replace(/📋\s*\*\*점수\s*조정\s*규칙\*\*:[\s\S]*?(?=\n\n|\*\*|$)/gi, '')
    .replace(/점수\s*기준\s*\(높을수록\s*좋음\):[\s\S]*?(?=\n\n|\*\*|$)/gi, '')
    .replace(/모든\s*섹션\s*제목.*?완성해서\s*작성해주세요\.?/gi, '')
    .replace(/위\s*4개\s*영역의?\s*점수를\s*다음\s*공식에\s*따라[\s\S]*?반올림\)/gi, '')
    .replace(/\[계산된\s*최종\s*점수\s*1개\s*숫자만\]/gi, '')
    .replace(/\[(.*?점.*?)\]/gi, '')
    .replace(/(?!\*\*8\. 종합 의견\*\*[\s\S]*?)(\w+)\s*학생은\s+/g, function (match, name, offset, string) {
      const beforeText = string.substring(0, offset);
      const isInSummarySection = /\*\*8\.\s*종합\s*의견\*\*/.test(beforeText.split(/\*\*\d+\./).pop());

      if (isInSummarySection) {
        return match;
      }

      const alternatives = ['아이는 ', '이 학생은 ', '해당 아동은 ', ''];
      return alternatives[Math.floor(Math.random() * alternatives.length)];
    })
    .replace(/\n\s*\n\s*\n/g, '\n\n')
    .replace(/[^\S\r\n]+/g, ' ')
    .trim();
}
