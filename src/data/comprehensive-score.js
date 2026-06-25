// teacher/t-overview.js(검사결과 탭)의 "아동심리상담가 관점 종합 점수" 계산 + 5단계 위험도
// 체계. SCT/HTP 검사를 학년별 가중치·일관성 가중치·위험신호 안전장치로 종합해 1~10점을
// 산출하는, 교사가 학생 위험도를 판단하는 데 직접 쓰는 핵심 로직이라 그대로 옮기고 테스트로
// 고정했다(진행 상태 console.log만 제거).

export const QUARTER_INFO = {
  1: { name: '1분기 (3-5월)', months: [3, 4, 5] },
  2: { name: '2분기 (6-8월)', months: [6, 7, 8] },
  3: { name: '3분기 (9-11월)', months: [9, 10, 11] },
  4: { name: '4분기 (12-2월)', months: [12, 1, 2] },
};

// 5단계 위험도 체계 (높은 점수가 우수)
export const RISK_LEVELS = {
  excellent: { name: '매우 건강함', range: [9, 10], color: '#00BCD4', description: '모든 영역에서 건강한 적응' },
  good: { name: '건강함', range: [7, 8], color: '#8BC34A', description: '대부분 영역에서 적절한 적응' },
  normal: { name: '성장중', range: [5, 6], color: '#F9A825', description: '자연스러운 발달 과정' },
  attention: { name: '관심 필요', range: [3, 4], color: '#F57C00', description: '세심한 관심과 지원이 필요' },
  danger: { name: '집중 지원', range: [1, 2], color: '#F44336', description: '전문적인 집중 지원 필요' },
};

// 초등학생 발달 단계별 기준 (calculateComprehensiveScore가 조회하지만 현재 결과에는
// 반영되지 않는다 — 원본 그대로 보존, riskThreshold는 4개 학년 모두 동일값).
export const DEVELOPMENTAL_STANDARDS = {
  3: {
    vocabulary: '기초적 어휘, 구체적 표현 위주',
    cognitive: '구체적 사고, 단순 인과관계 이해',
    emotional: '기본 감정 표현, 감정 조절 발달 중',
    social: '가족 중심, 또래 관계 시작',
    drawing: '도식적 표현, 기본 형태',
    riskThreshold: { excellent: 9, good: 7, normal: 5, attention: 3, danger: 1 },
  },
  4: {
    vocabulary: '어휘 확장, 감정 표현 다양화',
    cognitive: '논리적 사고 발달, 규칙 이해',
    emotional: '복합 감정 인식, 공감 능력 발달',
    social: '친구 관계 중요, 집단 의식 형성',
    drawing: '세부 표현 증가, 비례 감각 발달',
    riskThreshold: { excellent: 9, good: 7, normal: 5, attention: 3, danger: 1 },
  },
  5: {
    vocabulary: '추상적 개념 이해, 비유 표현',
    cognitive: '분석적 사고, 다양한 관점 고려',
    emotional: '감정 조절 능력 향상, 내성적 성찰',
    social: '또래 집단 소속감, 경쟁 의식',
    drawing: '입체감 표현, 개성 있는 스타일',
    riskThreshold: { excellent: 9, good: 7, normal: 5, attention: 3, danger: 1 },
  },
  6: {
    vocabulary: '성숙한 어휘, 심리적 표현 가능',
    cognitive: '추상적 사고, 미래 계획',
    emotional: '복잡한 감정 처리, 자아 정체성 형성',
    social: '성인과의 관계, 사회적 역할 인식',
    drawing: '사실적 표현 시도, 창의적 구성',
    riskThreshold: { excellent: 9, good: 7, normal: 5, attention: 3, danger: 1 },
  },
};

export function getCurrentQuarter(now = new Date()) {
  const month = now.getMonth() + 1;
  if (month >= 3 && month <= 5) return 1;
  if (month >= 6 && month <= 8) return 2;
  if (month >= 9 && month <= 11) return 3;
  return 4;
}

export function filterDataByQuarter(data, quarter) {
  if (quarter === 'all') return data;
  const quarterMonths = QUARTER_INFO[quarter].months;
  return data.filter((item) => {
    const itemDate = new Date(item.date || item.completedAt);
    const itemMonth = itemDate.getMonth() + 1;
    return quarterMonths.includes(itemMonth);
  });
}

export function getRiskLevelText(level) {
  return RISK_LEVELS[level]?.name || '알 수 없음';
}

export function getRiskLevelFromScore(score) {
  for (const [level, info] of Object.entries(RISK_LEVELS)) {
    if (score >= info.range[0] && score <= info.range[1]) {
      return level;
    }
  }
  return 'normal';
}

export function getScoreLevel(score) {
  return getRiskLevelFromScore(score);
}

export function getRiskLevelColor(level) {
  return RISK_LEVELS[level]?.color || '#FFC107';
}

export function getRiskLevelDescription(level) {
  return RISK_LEVELS[level]?.description || '';
}

export function getScoreColor(score) {
  if (score >= 9) return '#8BC34A';
  if (score >= 7) return '#AED581';
  if (score >= 5) return '#FFC107';
  if (score >= 3) return '#FF9800';
  return '#F44336';
}

// 아동심리상담가 관점의 종합 점수(1~10) — SCT/HTP를 학년별 가중치, 일관성 가중치, 위험신호
// 안전장치(상한 캡)로 종합.
export function calculateComprehensiveScore(student, sctAnalysis, htpAnalysis) {
  const grade = parseInt(student.grade);

  const sctScore = sctAnalysis?.totalScore || 5;
  const htpScore = htpAnalysis?.totalScore || 5;

  let baseScore = (sctScore + htpScore) / 2;

  const scoreDifference = Math.abs(sctScore - htpScore);
  let consistencyWeight = 1.0;

  if (scoreDifference <= 1) {
    consistencyWeight = 1.1;
  } else if (scoreDifference >= 4) {
    consistencyWeight = 0.9;
  }

  if (grade <= 4) {
    baseScore = htpScore * 0.6 + sctScore * 0.4;
  } else {
    baseScore = sctScore * 0.6 + htpScore * 0.4;
  }

  const sctRiskLevel = sctAnalysis?.riskLevel || 'normal';
  const htpRiskLevel = htpAnalysis?.riskLevel || 'normal';

  if (sctRiskLevel === 'danger' || htpRiskLevel === 'danger') {
    baseScore = Math.min(baseScore, 3);
  } else if (sctRiskLevel === 'attention' || htpRiskLevel === 'attention') {
    baseScore = Math.min(baseScore, 5);
  }

  let finalScore = baseScore * consistencyWeight;
  finalScore = Math.max(1, Math.min(10, Math.round(finalScore)));

  const scoreExplanation = generateScoreExplanation(
    grade, sctScore, htpScore, scoreDifference,
    sctRiskLevel, htpRiskLevel, consistencyWeight, finalScore,
  );

  return {
    score: finalScore,
    explanation: scoreExplanation,
    breakdown: {
      sctScore,
      htpScore,
      baseScore: Math.round(baseScore * 10) / 10,
      consistencyWeight,
      finalScore,
      grade,
      evaluationMethod: grade <= 4 ? 'HTP 중심 평가' : 'SCT 중심 평가',
    },
  };
}

export function generateScoreExplanation(grade, sctScore, htpScore, scoreDifference, sctRisk, htpRisk, consistencyWeight, finalScore) {
  let explanation = '📊 **아동심리상담가 관점의 종합 평가**\n\n';

  explanation += '**🔍 개별 검사 결과:**\n';
  explanation += `• SCT(문장완성검사): ${sctScore}점 (${getRiskLevelText(sctRisk)})\n`;
  explanation += `• HTP(그림검사): ${htpScore}점 (${getRiskLevelText(htpRisk)})\n\n`;

  explanation += `**📚 ${grade}학년 발달 특성 반영:**\n`;
  if (grade <= 4) {
    explanation += '• 저학년 특성: 언어 표현보다 그림 표현이 더 자연스러운 시기\n';
    explanation += '• 평가 비중: HTP 60% + SCT 40%\n';
  } else {
    explanation += '• 고학년 특성: 언어 표현 능력이 발달하여 내면 표현이 풍부한 시기\n';
    explanation += '• 평가 비중: SCT 60% + HTP 40%\n';
  }
  explanation += '\n';

  explanation += '**🔗 검사 간 일관성:**\n';
  if (scoreDifference <= 1) {
    explanation += `• 두 검사 결과가 매우 일관됨 (차이: ${scoreDifference}점)\n`;
    explanation += '• 평가 신뢰도가 높아 점수에 긍정적 가산점 적용\n';
  } else if (scoreDifference >= 4) {
    explanation += `• 두 검사 결과에 큰 차이 있음 (차이: ${scoreDifference}점)\n`;
    explanation += '• 상황별 적응 차이 또는 검사 당일 컨디션 고려 필요\n';
  } else {
    explanation += `• 두 검사 결과가 전반적으로 일치함 (차이: ${scoreDifference}점)\n`;
  }
  explanation += '\n';

  if (sctRisk === 'danger' || htpRisk === 'danger') {
    explanation += '**🚨 중요 알림:**\n';
    explanation += '• 심리적 위험 신호가 감지되어 전문적 관심이 필요합니다\n';
    explanation += '• 담임교사와 학부모, 전문 상담사의 협력적 지원이 권장됩니다\n\n';
  } else if (sctRisk === 'attention' || htpRisk === 'attention') {
    explanation += '**⚠️ 주의사항:**\n';
    explanation += '• 일부 영역에서 관심과 지원이 필요한 상태입니다\n';
    explanation += '• 지속적인 관찰과 적절한 개입이 도움이 될 것입니다\n\n';
  }

  const riskLevel = getRiskLevelFromScore(finalScore);
  explanation += `**🎯 최종 종합 점수: ${finalScore}점 (${getRiskLevelText(riskLevel)})**\n`;
  explanation += `${getRiskLevelDescription(riskLevel)}`;

  return explanation;
}

// 영역별 점수(인지/정서/사회/자아개념)를 기반으로 종합점수 계산 (calculateComprehensiveScore와
// 같은 5단계 알고리즘을 영역별 점수에 적용한 버전).
export function calculateComprehensiveScoreFromDomains(domainScores, grade) {
  const cognitive = domainScores?.cognitive?.score || 5;
  const emotional = domainScores?.emotional?.score || 5;
  const social = domainScores?.social?.score || 5;
  const selfConcept = domainScores?.selfConcept?.score || 5;

  let baseScore = (cognitive + emotional + social + selfConcept) / 4;

  const parsedGrade = parseInt(grade);
  if (parsedGrade <= 4) {
    baseScore = emotional * 0.3 + social * 0.3 + cognitive * 0.2 + selfConcept * 0.2;
  } else {
    baseScore = cognitive * 0.3 + selfConcept * 0.3 + emotional * 0.2 + social * 0.2;
  }

  const scores = [cognitive, emotional, social, selfConcept];
  const maxScore = Math.max(...scores);
  const minScore = Math.min(...scores);
  const scoreDifference = maxScore - minScore;

  let consistencyWeight = 1.0;
  if (scoreDifference <= 1) {
    consistencyWeight = 1.1;
  } else if (scoreDifference >= 4) {
    consistencyWeight = 0.9;
  }

  const lowScoreCount = scores.filter((score) => score <= 3).length;
  if (lowScoreCount >= 2) {
    baseScore = Math.min(baseScore, 4);
  } else if (lowScoreCount >= 1) {
    baseScore = Math.min(baseScore, 6);
  }

  let finalScore = baseScore * consistencyWeight;
  finalScore = Math.max(1, Math.min(10, Math.round(finalScore)));

  const explanation = `영역별 점수를 바탕으로 계산: 인지적 ${cognitive}점, 정서적 ${emotional}점, 사회적 ${social}점, 자아개념 ${selfConcept}점. ${parsedGrade <= 4 ? '저학년 특성을 고려한' : '고학년 특성을 고려한'} 가중치 적용 후 최종 ${finalScore}점.`;

  return {
    score: finalScore,
    explanation,
    breakdown: {
      cognitive,
      emotional,
      social,
      selfConcept,
      baseScore: Math.round(baseScore * 10) / 10,
      consistencyWeight,
      finalScore,
      grade: parsedGrade,
      evaluationMethod: parsedGrade <= 4 ? '정서적·사회적 중심 평가' : '인지적·자아개념 중심 평가',
    },
  };
}

const DEFAULT_DOMAIN_SCORES = {
  cognitive: { score: 5, content: '인지적 특성을 분석하고 있습니다.' },
  emotional: { score: 5, content: '정서적 특성을 분석하고 있습니다.' },
  social: { score: 5, content: '사회적 특성을 분석하고 있습니다.' },
  selfConcept: { score: 5, content: '자아개념을 분석하고 있습니다.' },
};

// AI 종합 리포트 텍스트(===학생프로필=== 섹션)에서 4개 영역 점수/내용을 정규식으로 추출.
export function extractDomainScores(comprehensiveReport) {
  const defaultScores = DEFAULT_DOMAIN_SCORES;

  try {
    const profileMatch = comprehensiveReport.match(/===학생프로필===([\s\S]*?)(?====|$)/i);
    if (!profileMatch) {
      return defaultScores;
    }

    const profileContent = profileMatch[1];

    const domains = [
      { key: 'cognitive', pattern: /\*\*\[인지적특성\]\*\*[\s\S]*?점수:\s*(\d+)[\s\S]*?(?=\*\*\[|$)/i },
      { key: 'emotional', pattern: /\*\*\[정서적특성\]\*\*[\s\S]*?점수:\s*(\d+)[\s\S]*?(?=\*\*\[|$)/i },
      { key: 'social', pattern: /\*\*\[사회적특성\]\*\*[\s\S]*?점수:\s*(\d+)[\s\S]*?(?=\*\*\[|$)/i },
      { key: 'selfConcept', pattern: /\*\*\[자아개념\]\*\*[\s\S]*?점수:\s*(\d+)[\s\S]*?(?=\*\*\[|$)/i },
    ];

    const extractedScores = { ...defaultScores };

    domains.forEach((domain) => {
      const match = profileContent.match(domain.pattern);
      if (match) {
        const score = parseInt(match[1]);
        const content = match[0]
          .replace(/\*\*\[.*?\]\*\*/, '')
          .replace(/점수:\s*\d+/g, '')
          .replace(/^\s*점수.*?\d+.*?\n?/gm, '')
          .replace(/\n\s*\n/g, '\n')
          .trim();

        if (score >= 1 && score <= 10) {
          extractedScores[domain.key] = {
            score,
            content: content || defaultScores[domain.key].content,
          };
        }
      }
    });

    return extractedScores;
  } catch (error) {
    return defaultScores;
  }
}
