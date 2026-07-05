// teacher/t-growth-trend.js(성장 추이 분석)의 AI 총평 생성 로직. 그대로 옮긴 것이다.
import { getActiveApiKey } from '../app/legacy-globals.js';

const FALLBACK_KEY = 'AIzaSyB-1GOStpQlaJWjsz6MVOUs_TT-QqropGg';

export async function callGrowthTrendGeminiAPI(prompt) {
  let apiKey;
  try {
    apiKey = await getActiveApiKey();
  } catch (e) {
    apiKey = FALLBACK_KEY;
  }

  const url = `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`;

  if (typeof window !== 'undefined' && window.GeminiAPIQueue && window.GeminiAPIQueue.waitForTurn) {
    await window.GeminiAPIQueue.waitForTurn();
  }

  const response = await fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      contents: [{ parts: [{ text: prompt }] }],
      generationConfig: {
        temperature: 0.7,
        maxOutputTokens: 2000,
        thinkingConfig: { thinkingBudget: 0 },
      },
    }),
  });

  if (!response.ok) {
    throw new Error(`API 오류: ${response.status}`);
  }

  const data = await response.json();
  if (data.candidates && data.candidates[0] && data.candidates[0].content) {
    return data.candidates[0].content.parts[0].text;
  }
  throw new Error('AI 응답을 파싱할 수 없습니다.');
}

export function buildSchoolStatsText({ studentData, emotionData, worryData, sctTests, htpTests, relationshipData, months, formatMonth, getMonthFromDate, classifyEmotion }) {
  let text = '';
  text += `전체 학생 수: ${studentData.length}명\n`;
  text += `분석 기간: ${months.length}개월\n`;
  text += `총 감정 기록: ${emotionData.length}건\n\n`;

  text += `[월별 긍정 비율 추이]\n`;
  months.forEach((month) => {
    const me = emotionData.filter((e) => getMonthFromDate(e.date) === month);
    const total = me.length || 1;
    const pos = me.filter((e) => classifyEmotion(e.emotion) === 'positive').length;
    text += `${formatMonth(month)}: ${Math.round((pos / total) * 100)}% (${me.length}건)\n`;
  });

  text += `\n[고민 망원경 월별 사용량]\n`;
  months.forEach((month) => {
    const wc = worryData.filter((w) => {
      let d = w.createdAt;
      if (d && d.toDate) d = d.toDate();
      if (d instanceof Date) return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}` === month;
      return false;
    }).length;
    text += `${formatMonth(month)}: ${wc}건\n`;
  });

  text += `\n총 SCT 검사: ${sctTests.length}건, HTP 검사: ${htpTests.length}건\n`;
  text += `교우관계 검사: ${relationshipData.length}건\n`;

  return text;
}

export function buildSchoolSummaryPrompt({ selectedSchool, startMonth, endMonth, formatMonth, statsText }) {
  return `
당신은 초등학교 학생 심리 상담 전문가입니다.
아래는 "${selectedSchool}"의 ${formatMonth(startMonth)}부터 ${formatMonth(endMonth)}까지의 학생 심리 변화 통계입니다.

${statsText}

위 데이터를 바탕으로 다음 내용을 포함한 학교 성장 총평을 작성해주세요:
1. 전체적인 심리 건강 변화 추이 요약
2. 긍정적 변화 포인트
3. 주의가 필요한 부분
4. 교육적 제언 (2-3가지)

한국어로 작성하고, 전문적이면서도 이해하기 쉬운 어조로 써주세요. 800자 이내로 작성해주세요.
`;
}

export function buildGradeStatsText({ grade, studentData, gradeEmotions, months, formatMonth, getMonthFromDate, classifyEmotion }) {
  let text = `${grade}학년 분석 데이터:\n`;
  text += `학생 수: ${studentData.filter((s) => parseInt(s.grade) === grade).length}명\n\n`;

  text += `[월별 긍정 비율]\n`;
  months.forEach((month) => {
    const me = gradeEmotions.filter((e) => getMonthFromDate(e.date) === month);
    const t = me.length || 1;
    const p = me.filter((e) => classifyEmotion(e.emotion) === 'positive').length;
    text += `${formatMonth(month)}: ${Math.round((p / t) * 100)}% (${me.length}건)\n`;
  });

  return text;
}

export function buildGradeSummaryPrompt({ grade, startMonth, endMonth, formatMonth, statsText }) {
  return `
당신은 초등학교 학생 심리 상담 전문가입니다.
아래는 ${grade}학년 학생들의 ${formatMonth(startMonth)}~${formatMonth(endMonth)} 기간 심리 변화 데이터입니다.

${statsText}

위 데이터를 바탕으로 ${grade}학년 성장 총평을 작성해주세요:
1. 해당 학년의 발달 특성을 고려한 전체 변화 추이
2. 긍정적 변화와 주의 필요 사항
3. ${grade}학년에 맞는 교육적 제언 (2-3가지)

한국어로 작성하고, 600자 이내로 작성해주세요.
`;
}
