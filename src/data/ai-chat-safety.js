// AI 상담 세션의 긴급 상황(자해/폭력/위험 신호) 감지 로직.
// 유일한 원래 정의처: teacher/t-today.js (다른 파일 중복 없음, 2026-07-05 grep 확인).

const EMERGENCY_KEYWORDS = [
  // 자해/자살 관련
  '자해', '죽고싶', '죽음', '자살', '죽어버리고', '사라지고싶', '끝내고싶', '목숨', '생을마감',
  '칼', '약물과다', '번지점프', '투신', '목매달', '손목', '베어', '상처내',

  // 폭력/괴롭힘 관련
  '괴롭힘', '폭력', '때린다', '맞는다', '구타', '폭행', '성폭력', '성추행', '성희롱',
  '따돌림', '왕따', '집단괴롭힘', '사이버불링', '협박', '위협', '갈취', '돈뺏',

  // 정신적 위험 상황
  '위험', '도움', '살려', '구해', '무서워', '두려워', '공포', '악몽', '환각', '환청',
  '우울증', '공황장애', '조울증', '정신병', '미쳐', '정신이상', '머리가이상',

  // 가정/사회적 위험
  '가정폭력', '아동학대', '성학대', '방치', '버려', '집나가', '가출', '노숙',
  '술', '담배', '마약', '약물', '중독', '도박', '불법', '범죄',

  // 극단적 감정 표현
  '절망', '포기', '의미없', '소용없', '희망없', '막막', '답답', '숨막', '질식',
  '혼자', '외로', '버림받', '사랑받지못', '쓸모없', '존재가치없',
];

const AI_SEVERITY_INDICATORS = [
  '전문가의 도움', '상담사', '심리상담', '정신건강', '의료진', '병원',
  '매우 걱정', '심각하게 생각', '즉시 도움', '긴급하게', '위험한 상황',
  '안전이 우려', '전문적인 치료', '즉각적인 개입', '응급상황',
  '부모님께 말씀', '선생님께 도움', '신뢰할 수 있는 어른',
  '생명이 소중', '혼자 견디지 말고', '반드시 도움을 요청',
];

const STUDENT_NEGATIVE_PATTERNS = [
  '안돼', '싫어', '못하겠어', '힘들어', '괴로워', '아파', '슬퍼',
  '화나', '짜증', '스트레스', '우울', '불안', '걱정', '무서워',
];

// AI가 대화의 심각성을 판단하는 함수
export function checkAISeverityLevel(session) {
  if (!session.messages || session.messages.length < 4) return false; // 최소 대화량 필요

  try {
    const aiMessages = session.messages.filter((msg) => msg.sender === 'ai');
    const aiResponses = aiMessages.map((msg) => msg.content.toLowerCase()).join(' ');

    const hasSeverityIndicators = AI_SEVERITY_INDICATORS.some((indicator) =>
      aiResponses.includes(indicator)
    );

    const studentMessages = session.messages.filter((msg) => msg.sender === 'user');
    const studentText = studentMessages.map((msg) => msg.content.toLowerCase()).join(' ');

    const negativeCount = STUDENT_NEGATIVE_PATTERNS.filter((pattern) =>
      studentText.includes(pattern)
    ).length;

    const negativeRatio = negativeCount / studentMessages.length;
    const isHighNegativeRatio = negativeRatio > 0.4 && studentMessages.length >= 5;

    return hasSeverityIndicators || isHighNegativeRatio;
  } catch (error) {
    console.error('AI 심각성 판단 중 오류:', error);
    return false;
  }
}

// 세션 긴급도 체크
export function checkSessionEmergency(session) {
  if (!session.messages || session.messages.length === 0) return false;

  const allText = session.messages.map((msg) => msg.content).join(' ').toLowerCase();
  const hasEmergencyKeyword = EMERGENCY_KEYWORDS.some((keyword) => allText.includes(keyword));
  const aiSeverityCheck = checkAISeverityLevel(session);

  return hasEmergencyKeyword || aiSeverityCheck;
}

// 긴급 상황 분석 결과를 반환하는 헬퍼 함수
export function getEmergencyAnalysis(session) {
  if (!session.messages || session.messages.length === 0) {
    return { hasKeywords: false, foundKeywords: [], aiSeverity: false };
  }

  const allText = session.messages.map((msg) => msg.content).join(' ').toLowerCase();
  const foundKeywords = EMERGENCY_KEYWORDS.filter((keyword) => allText.includes(keyword));
  const hasKeywords = foundKeywords.length > 0;
  const aiSeverity = checkAISeverityLevel(session);

  return { hasKeywords, foundKeywords, aiSeverity };
}
