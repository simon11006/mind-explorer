// KFD(동적가족화) 화면 전환·답변 수집·AI 호출 오케스트레이션 로직.
// A) 순수 함수(callGemini 의존성 주입 — 단위 테스트 대상)와
// B) 실제 Gemini API 호출 함수(window/fetch 접근, 단위 테스트 대상 아님)를 분리해서 둔다.
// HTP htp-module-classic.js의 generateGeminiQuestions(1658행)와 같은 패턴을 새 코드로 복제.

import {
  KFD_FALLBACK_AI_QUESTIONS,
  buildKfdQuestionPrompt,
  buildKfdStudentAnalysisPrompt,
} from '../../data/kfd-prompts.js';
import { parseKfdJson, normalizeStudentAnalysis } from '../../data/kfd-result-helpers.js';
import { AppState } from '../../app/app-classic.js';
import { resolveActiveApiKey } from '../../data/active-api-key.js';

// ---- A) 순수 오케스트레이션 함수 (callGemini 주입) ----

/**
 * 고정 3문항에 학생이 답한 뒤, 그림 + 그 답변을 함께 본 AI가 정확히 5개의 맞춤 문항을
 * 만든다(2단계 흐름 — 기본 문항 먼저 답변 완료 후에만 호출됨). PITR의
 * generatePitrAiQuestions와 동일한 패턴.
 * callGemini(prompt, imageDataUrl) => Promise<string|null> (AI 원문 텍스트, 실패/키없음 시 null)
 */
export async function generateKfdAiQuestions(drawingDataUrl, qa, callGemini) {
  let aiQuestions = KFD_FALLBACK_AI_QUESTIONS.slice(0, 5);
  try {
    const raw = await callGemini(buildKfdQuestionPrompt(qa), drawingDataUrl);
    const parsed = raw ? parseKfdJson(raw) : null;
    if (parsed && Array.isArray(parsed.questions) && parsed.questions.length >= 5) {
      aiQuestions = parsed.questions.slice(0, 5);
    }
  } catch {
    // AI 실패는 조용히 폴백 — HTP와 동일하게 검사 진행을 막지 않는다.
  }
  return aiQuestions.map((text, i) => ({ id: `ai-${i + 1}`, text }));
}

/** 질문 목록과 id별 답변 맵을 짝지어, 빈 답변(공백만 포함)은 제외한다. */
export function buildAnswerList(questions, answersById) {
  return questions
    .map((q) => ({ id: q.id, question: q.text, answer: (answersById[q.id] || '').trim() }))
    .filter((a) => a.answer.length > 0);
}

/**
 * 학생용 KFD 분석을 실행한다. 파싱 실패/AI 실패 시 null을 반환하며,
 * 호출측은 DEFAULT_STUDENT_ANALYSIS 같은 기본 결과로 대체해야 한다.
 */
export async function runKfdAnalysis({ drawing, qa }, callGemini) {
  try {
    const raw = await callGemini(buildKfdStudentAnalysisPrompt(qa), drawing);
    if (!raw) return null;
    const parsed = parseKfdJson(raw);
    return normalizeStudentAnalysis(parsed);
  } catch {
    return null;
  }
}

/** AI 분석 실패 시 사용할 안전하고 중립적인 기본 학생 결과 (가족 형태를 전제하지 않음). */
export const DEFAULT_STUDENT_ANALYSIS = {
  greeting: '가족 그림 탐험을 완료했어요! 정말 멋진 그림이에요.',
  familyStrengths: ['그림 속에서 가족이 함께 있는 모습이 보여요.', '너의 마음을 그림으로 잘 표현했어요.'],
  heartMessage: '가족을 그리면서 느꼈던 마음을 소중히 간직해줘.',
  familyActivity: '오늘 가족과 함께 재미있는 시간을 보내보는 건 어때?',
  cheerMessage: '탐험을 완료한 너, 정말 멋져!',
};

// ---- B) 실제 Gemini API 호출 함수 ----
// window/fetch에 접근하는 유일한 지점. 순수 함수들과 분리해 단위 테스트는 항상 가짜 callGemini를 주입한다.
// HTP htp-module-classic.js:1658 generateGeminiQuestions와 동일한 엔드포인트/요청 바디/응답 파싱 경로를 사용.

const GEMINI_API_URL = 'https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent';

export async function callKfdGemini(prompt, imageDataUrl) {
  const apiKey = await resolveActiveApiKey(AppState);
  if (!apiKey) return null;
  try {
    const base64 = imageDataUrl.includes(',') ? imageDataUrl.split(',')[1] : imageDataUrl;
    const response = await fetch(`${GEMINI_API_URL}?key=${apiKey}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }, { inline_data: { mime_type: 'image/png', data: base64 } }] }],
        // HTP htp-module-classic.js:1845-1848(질문 생성, temp 0.2/1024토큰)과
        // 4152-4155(전체 분석, temp 0.2/4000토큰) 패턴을 따름.
        // callKfdGemini는 짧은 질문 생성과 향후 추가될 긴 교사용 분석 JSON 응답을
        // 둘 다 처리하므로, 분석 응답이 잘리지 않도록 maxOutputTokens는 넉넉하게 설정.
        generationConfig: {
          temperature: 0.2,
          maxOutputTokens: 4000,
          thinkingConfig: { thinkingBudget: 0 },
        },
      }),
    });
    if (!response.ok) return null;
    const data = await response.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text ?? null;
  } catch {
    return null;
  }
}
