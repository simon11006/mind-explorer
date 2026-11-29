/*
 * 체험 모드 AI 응답.
 *
 * 체험에서는 실제 Gemini를 부르지 않는다(키도 비용도 없음). 대신 요청을 가로채 예시 응답을
 * 돌려준다. 앱의 AI 기능은 대부분 프롬프트 끝에 "이런 JSON으로 답하라"는 틀을 붙이므로,
 * 그 틀을 읽어 형식(키·배열 길이·선택지 값)은 그대로 맞추고 내용만 체험용 문장으로 채운다.
 * 형식이 맞아야 화면이 깨지지 않고, 내용이 예시임이 드러나야 체험자가 오해하지 않는다.
 */

import { demoDrawingTestText } from './demo-drawing-ai.js';
import { demoGroupFormationText } from './demo-group-ai.js';
import { demoStudentResultText } from './demo-student-ai.js';

export const DEMO_AI_NOTICE = '체험 모드에서는 AI가 실제로 분석하지 않고 예시 문장을 보여드려요. 실제 사용 시에는 학생의 기록을 바탕으로 이 자리에 맞춤 분석이 작성됩니다.';

const SAMPLE_SENTENCES = [
  '최근 기록을 보면 긍정적인 감정이 꾸준히 이어지고 있어요.',
  '친구들과 함께하는 활동에서 특히 밝은 모습을 보여요.',
  '어려운 순간에도 자신의 마음을 솔직하게 표현하는 힘이 있어요.',
  '작은 목표를 정해 하나씩 해내는 경험을 쌓아 보면 좋아요.',
  '서로의 이야기를 들어 주는 짝 활동을 추천해요.',
];

// "excellent|good|needs_attention" 같은 선택지면 첫 번째 값을 쓴다.
function fillString(template, index) {
  const s = String(template).trim();
  if (/^[a-z_]+(\|[a-z_]+)+$/i.test(s)) return s.split('|')[0];
  if (/^[a-z_]+$/.test(s) && s.length <= 30) return s; // 영문 키워드(스타일 이름 등)는 그대로
  if (/^\d+$/.test(s)) return s;
  return `(예시) ${SAMPLE_SENTENCES[index % SAMPLE_SENTENCES.length]}`;
}

let counter = 0;
function fillTemplate(value) {
  if (Array.isArray(value)) return value.map(fillTemplate);
  if (value && typeof value === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(value)) out[k] = fillTemplate(v);
    return out;
  }
  if (typeof value === 'string') { counter += 1; return fillString(value, counter); }
  return value;
}

// 프롬프트에서 JSON 틀 후보를 뒤에서부터 찾는다(응답 형식은 보통 끝부분에 있다).
function extractJsonTemplate(prompt) {
  const text = String(prompt || '');
  const candidates = [];
  for (let end = text.lastIndexOf('}'); end > 0 && candidates.length < 6; end = text.lastIndexOf('}', end - 1)) {
    let depth = 0;
    for (let i = end; i >= 0; i--) {
      if (text[i] === '}') depth += 1;
      else if (text[i] === '{') {
        depth -= 1;
        if (depth === 0) { candidates.push(text.slice(i, end + 1)); break; }
      }
    }
  }
  for (const raw of candidates) {
    const cleaned = raw
      .replace(/\/\/[^\n]*/g, '') // 주석
      .replace(/,\s*([}\]])/g, '$1'); // 끝 쉼표
    try {
      const parsed = JSON.parse(cleaned);
      if (parsed && typeof parsed === 'object' && Object.keys(parsed).length) return parsed;
    } catch (_) { /* 다음 후보 */ }
  }
  return null;
}

// 학생이 직접 읽는 짧은 AI 문장(감정 기록 뒤 메시지, 마음돌봄이 대화)은 딱딱한 안내 대신
// 따뜻한 예시 문장으로 답한다. 예시라는 표시는 끝에 작게 남긴다.
function studentFacingText(prompt) {
  const text = String(prompt || '');
  if (text.includes('마음돌봄이')) {
    return '이야기해 줘서 고마워. 그런 마음이 드는 건 자연스러운 일이야. 조금 더 이야기해 줄 수 있을까? 🌱 (체험 모드 예시 답변)';
  }
  const emotion = text.match(/"([^"\n]{1,12})"\s*감정/);
  if (emotion && text.includes('초등학생')) {
    return `오늘 '${emotion[1]}' 마음을 솔직하게 기록해 줘서 고마워! 😊 내 마음을 들여다보는 건 정말 멋진 일이야. 어떤 기분이든 모두 소중한 너의 마음이란다. 오늘 하루도 응원할게! 🌈 (체험 모드 예시 메시지)`;
  }
  return null;
}

// 학생 '내 기록'의 "AI 감정 분석(최근 1개월)". 이 프롬프트에는 감정 분포가 JSON으로 들어 있는데
// (예: {"행복해":2,"걱정돼":1}) 응답 틀이 아니라 자료다. 틀 채우기에 맡기면 그 숫자 JSON이 그대로
// 화면에 찍힌다. 글로만 답하라는 프롬프트이므로 예시 글로 답한다.
function monthlyEmotionInsightText(prompt) {
  const text = String(prompt || '');
  if (!/텍스트만 반환|Return text only|ส่งคืนเฉพาะข้อความ/.test(text)) return null;
  if (!text.includes('재미있는 발견')) return DEMO_AI_NOTICE; // 다른 언어 화면
  let opening = '안녕! 최근 한 달 동안 마음을 꾸준히 기록했구나 😊';
  try {
    const counts = JSON.parse(text.match(/감정 분포:\s*(\{[^\n]*\})/)[1]);
    const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
    const total = entries.reduce((sum, [, count]) => sum + count, 0);
    if (entries.length) opening = `안녕! 최근 한 달 동안 마음을 ${total}번이나 기록했구나. 그중에서 '${entries[0][0]}' 마음이 가장 자주 보였어 😊`;
  } catch (_) { /* 분포를 못 읽으면 기본 인사말 */ }
  return [
    opening,
    '🔍 재미있는 발견: 좋은 마음만이 아니라 걱정되거나 속상한 마음도 솔직하게 적었어. 여러 가지 마음을 잘 알아차리고 있다는 뜻이야.',
    '💪 너의 감정 슈퍼파워: 내 마음을 꾸준히 들여다보고, 왜 그런 마음이 들었는지까지 적는 힘이 있어.',
    '🌱 다음에 시도해볼 활동: 마음이 무거운 날에는 믿을 수 있는 사람에게 한 문장으로 이야기해 보자. 기분 좋은 날에는 그 이유를 친구와 나눠 보는 것도 좋아.',
    '앞으로도 네 마음을 응원할게! (체험 모드 예시 분석 — 실제로는 AI가 내 기록을 읽고 써 줘요)',
  ].join('\n\n');
}

export function demoAiText(prompt) {
  const insight = monthlyEmotionInsightText(prompt);
  if (insight) return insight;
  const template = extractJsonTemplate(prompt);
  const drawingTest = demoDrawingTestText(prompt, template);
  if (drawingTest) return drawingTest;
  const groupFormation = demoGroupFormationText(prompt, template);
  if (groupFormation) return groupFormation;
  const studentResult = demoStudentResultText(prompt, template);
  if (studentResult) return studentResult;
  if (template) return JSON.stringify(fillTemplate(template));
  return studentFacingText(prompt) || DEMO_AI_NOTICE;
}

// Gemini REST 응답 모양으로 감싼다.
export function demoGeminiResponseBody(prompt) {
  return {
    candidates: [{ content: { role: 'model', parts: [{ text: demoAiText(prompt) }] }, finishReason: 'STOP', index: 0 }],
    usageMetadata: { promptTokenCount: 0, candidatesTokenCount: 0, totalTokenCount: 0 },
  };
}

function promptFromRequestBody(body) {
  try {
    const parsed = typeof body === 'string' ? JSON.parse(body) : body;
    // Gemini는 contents[].parts, OpenAI는 input[].content에 글이 있다.
    return [...(parsed?.contents || []), ...(parsed?.input || [])]
      .flatMap((c) => c.parts || c.content || [])
      .map((p) => p.text || '')
      .join('\n');
  } catch (_) {
    return '';
  }
}

export function installDemoAiFetch(win = window) {
  const originalFetch = win.fetch?.bind(win);
  if (!originalFetch || win.fetch.__mteDemo) return;
  const demoFetch = async (input, init = {}) => {
    const url = typeof input === 'string' ? input : input?.url || '';
    if (url.includes('generativelanguage.googleapis.com')) {
      const prompt = promptFromRequestBody(init.body);
      await new Promise((resolve) => setTimeout(resolve, 600)); // AI가 생각하는 느낌만
      return new Response(JSON.stringify(demoGeminiResponseBody(prompt)), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      });
    }
    if (url.startsWith('https://api.openai.com/')) {
      const text = demoAiText(promptFromRequestBody(init.body));
      return new Response(JSON.stringify({
        status: 'completed',
        output: [{ type: 'message', role: 'assistant', content: [{ type: 'output_text', text }] }],
      }), { status: 200, headers: { 'Content-Type': 'application/json' } });
    }
    return originalFetch(input, init);
  };
  demoFetch.__mteDemo = true;
  win.fetch = demoFetch;
}
